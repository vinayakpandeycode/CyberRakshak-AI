import { randomUUID } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AGENTS } from './agents.mjs'
import { loadEnvironment } from './env.mjs'
import { orchestrate, validateAnalysisRequest, InputError } from './orchestrator.mjs'
import { MAX_REPORT_LENGTH, sanitizeIncidentReport } from './privacy.mjs'
import { mapProviderError } from './provider-errors.mjs'
import { createStore, resolveDataPath } from './store.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
loadEnvironment(root)

const port = Number(process.env.PORT ?? 3001)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port.')
const production = process.env.NODE_ENV === 'production'
const appOrigin = process.env.APP_ORIGIN?.replace(/\/$/, '')
const apiKey = process.env.AI_API_KEY?.trim() ?? ''
const aiBaseUrlPresent = Boolean(process.env.AI_BASE_URL?.trim())
const aiModelPresent = Boolean(process.env.AI_MODEL?.trim())
const aiBaseUrl = (process.env.AI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/+$/, '')
const aiModel = process.env.AI_MODEL?.trim() || 'gpt-4o-mini'
const database = createStore(resolveDataPath(resolve(root, process.env.DATA_DIR ?? './server/data')))
const rateBuckets = new Map()
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
}

function isLocalAiEndpoint() {
  try {
    return ['localhost', '127.0.0.1', '::1'].includes(new URL(aiBaseUrl).hostname)
  } catch {
    return false
  }
}

function aiConfigured() {
  return Boolean(apiKey || isLocalAiEndpoint())
}

function response(res, status, payload, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...headers,
  })
  res.end(JSON.stringify(payload))
}

function cookieToken(req) {
  const cookie = req.headers.cookie ?? ''
  const found = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith('cyberrakshak_session='))
  if (!found) return ''
  try {
    return decodeURIComponent(found.slice('cyberrakshak_session='.length))
  } catch {
    return ''
  }
}

function sessionCookie(token, secure) {
  return `cyberrakshak_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${secure ? '; Secure' : ''}`
}

function originAllowed(req) {
  const origin = req.headers.origin
  if (!origin) return false
  if (appOrigin) return origin === appOrigin
  const allowed = new Set([
    `http://${req.headers.host}`,
    `https://${req.headers.host}`,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ])
  return allowed.has(origin)
}

function rateLimit(req, res, { scope = 'api', maximum = 30, intervalMs = 60_000 } = {}) {
  const key = `${scope}:${req.socket.remoteAddress ?? 'unknown'}`
  const now = Date.now()
  const bucket = rateBuckets.get(key)
  if (!bucket || now >= bucket.expiresAt) {
    rateBuckets.set(key, { count: 1, expiresAt: now + intervalMs })
    return true
  }
  bucket.count += 1
  if (bucket.count <= maximum) return true
  response(res, 429, { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a moment and try again.' } }, { 'Retry-After': String(Math.ceil((bucket.expiresAt - now) / 1000)) })
  return false
}

async function readJson(req) {
  const contentType = req.headers['content-type']?.split(';')[0]
  if (contentType !== 'application/json') throw new InputError('Send a JSON request.')
  const contentLength = Number(req.headers['content-length'] ?? 0)
  if (contentLength > 64_000) throw new InputError('Request is too large.')
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > 64_000) throw new InputError('Request is too large.')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new InputError('Request body must contain valid JSON.')
  }
}

async function getProviderError(upstream) {
  let payload = {}
  try {
    payload = await upstream.json()
  } catch {
    // Provider error bodies are optional; classify from HTTP status when unavailable.
  }
  return mapProviderError(upstream.status, payload)
}

async function completeWithAi({ system, input, maxTokens, json }) {
  if (!aiConfigured()) {
    throw Object.assign(new Error('AI is not configured. Set AI_API_KEY in the server .env file, then restart the app. You can also configure a local OpenAI-compatible endpoint in AI_BASE_URL.'), { code: 'AI_NOT_CONFIGURED', status: 503 })
  }
  let endpoint
  try {
    endpoint = new URL(`${aiBaseUrl}/chat/completions`)
    if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('Unsupported protocol')
    if (endpoint.protocol !== 'https:' && !isLocalAiEndpoint()) throw new Error('Non-local AI endpoints must use HTTPS.')
  } catch {
    throw Object.assign(new Error('AI_BASE_URL must be a valid HTTP or HTTPS OpenAI-compatible API URL.'), { code: 'AI_CONFIGURATION_ERROR', status: 500 })
  }

  let upstream
  try {
    upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [{ role: 'system', content: system }, { role: 'user', content: input }],
        max_tokens: maxTokens,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: AbortSignal.timeout(45_000),
    })
  } catch (error) {
    const timeout = error.name === 'TimeoutError' || error.name === 'AbortError'
    throw Object.assign(new Error(timeout ? 'The AI provider took too long to respond.' : 'The AI provider is unreachable. Check its URL and network availability.'), { code: timeout ? 'AI_TIMEOUT' : 'AI_UNAVAILABLE', status: 503 })
  }
  if (!upstream.ok) throw await getProviderError(upstream)

  let data
  try {
    data = await upstream.json()
  } catch {
    throw Object.assign(new Error('The AI provider returned an invalid response.'), { code: 'AI_INVALID_RESPONSE', status: 502 })
  }
  const content = data?.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) {
    throw Object.assign(new Error('The AI provider returned an empty response.'), { code: 'AI_INVALID_RESPONSE', status: 502 })
  }
  return content.trim()
}

function requireUser(req, res) {
  const user = database.getUserForSession(cookieToken(req))
  if (!user) {
    response(res, 401, { error: { code: 'AUTH_REQUIRED', message: 'Sign in to manage saved reports.' } })
    return null
  }
  return user
}

function requireOrigin(req, res) {
  if (originAllowed(req)) return true
  response(res, 403, { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This request did not come from the CyberRakshak app.' } })
  return false
}

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') {
    response(res, 200, {
      status: 'ok',
      aiKeyPresent: Boolean(apiKey),
      aiBaseUrlPresent,
      aiModelPresent,
      aiConfigured: aiConfigured(),
      aiModel: aiModel,
      chatHistory: 'disabled',
      agents: Object.values(AGENTS).map((agent) => agent.name),
    })
    return
  }

  if (req.method === 'POST' && ['/api/chat', '/api/analyze'].includes(url.pathname)) {
    if (!rateLimit(req, res, { scope: 'ai' })) return
    const body = await readJson(req)
    const analysisRequest = validateAnalysisRequest(body)
    const result = await orchestrate(analysisRequest, completeWithAi)
    response(res, 200, result)
    return
  }

  if (req.method === 'POST' && ['/api/auth/register', '/api/auth/login'].includes(url.pathname)) {
    if (!requireOrigin(req, res) || !rateLimit(req, res, { scope: 'auth', maximum: 8, intervalMs: 15 * 60_000 })) return
    const body = await readJson(req)
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.email !== 'string' || typeof body.password !== 'string' || body.password.length > 128) {
      throw new InputError('Provide a valid email address and password.')
    }
    let user
    if (url.pathname.endsWith('/register')) {
      try {
        user = database.register(body.email, body.password)
      } catch (error) {
        response(res, 400, { error: { code: 'REGISTRATION_FAILED', message: error.message } })
        return
      }
    } else {
      user = database.login(body.email, body.password)
      if (!user) {
        response(res, 401, { error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } })
        return
      }
    }
    const session = database.createSession(user.id)
    const secure = Boolean(production || appOrigin?.startsWith('https://') || req.socket.encrypted)
    response(res, 200, { user }, { 'Set-Cookie': sessionCookie(session.token, secure) })
    return
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    if (!requireOrigin(req, res)) return
    database.deleteSession(cookieToken(req))
    response(res, 200, { ok: true }, { 'Set-Cookie': 'cyberrakshak_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' })
    return
  }

  if (req.method === 'GET' && url.pathname === '/api/auth/me') {
    const user = database.getUserForSession(cookieToken(req))
    response(res, 200, { user })
    return
  }

  if (url.pathname === '/api/reports') {
    if (req.method !== 'GET' && !requireOrigin(req, res)) return
    const user = requireUser(req, res)
    if (!user) return
    if (req.method === 'GET') {
      response(res, 200, { reports: database.listReports(user.id) })
      return
    }
    if (req.method === 'POST') {
      if (!rateLimit(req, res, { scope: 'reports' })) return
      const body = await readJson(req)
      if (!body || typeof body !== 'object' || Array.isArray(body) || body.consent !== true || typeof body.report !== 'string' || body.report.length > MAX_REPORT_LENGTH) {
        throw new InputError('Explicit consent and a sanitized report (within the size limit) are required.')
      }
      const id = randomUUID()
      database.saveReport(user.id, id, body.report)
      response(res, 201, { id })
      return
    }
    if (req.method === 'DELETE') {
      if (!rateLimit(req, res, { scope: 'reports' })) return
      const id = url.searchParams.get('id')
      if (!id || id.length > 80) throw new InputError('Provide a valid report ID.')
      if (!database.deleteReport(user.id, id)) {
        response(res, 404, { error: { code: 'REPORT_NOT_FOUND', message: 'Saved report was not found.' } })
        return
      }
      response(res, 200, { ok: true })
      return
    }
  }

  response(res, 404, { error: { code: 'NOT_FOUND', message: 'API route not found.' } })
}

function serveStatic(req, res, url) {
  const dist = resolve(root, 'dist')
  if (!existsSync(resolve(dist, 'index.html'))) {
    response(res, 404, { error: { code: 'NOT_FOUND', message: 'Production frontend is not built.' } })
    return
  }
  let pathname
  try {
    pathname = decodeURIComponent(url.pathname)
  } catch {
    response(res, 400, { error: { code: 'INVALID_PATH', message: 'Invalid URL path.' } })
    return
  }
  const requested = resolve(dist, `.${pathname}`)
  if (!requested.startsWith(`${dist}${sep}`) && requested !== resolve(dist, 'index.html')) {
    response(res, 400, { error: { code: 'INVALID_PATH', message: 'Invalid URL path.' } })
    return
  }
  const target = existsSync(requested) && extname(requested) ? requested : resolve(dist, 'index.html')
  res.writeHead(200, {
    'Content-Type': mimeTypes[extname(target)] ?? 'application/octet-stream',
    'Cache-Control': target.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'self'; frame-ancestors 'none'",
  })
  createReadStream(target).pipe(res)
}

const server = createServer(async (req, res) => {
  const requestUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`)
  try {
    if (requestUrl.pathname.startsWith('/api/')) {
      await handleApi(req, res, requestUrl)
      return
    }
    if (production && (req.method === 'GET' || req.method === 'HEAD')) {
      serveStatic(req, res, requestUrl)
      return
    }
    response(res, 404, { error: { code: 'NOT_FOUND', message: 'Route not found.' } })
  } catch (error) {
    const status = error instanceof InputError ? 400 : error.status ?? 500
    const code = error instanceof InputError ? 'INVALID_INPUT' : error.code ?? 'INTERNAL_ERROR'
    const logEntry = JSON.stringify({
      event: status >= 500 ? 'request_failed' : 'request_rejected',
      code,
      status,
      providerStatus: error.providerStatus,
      providerCode: error.providerCode,
      path: requestUrl.pathname,
      errorType: error.name ?? 'Error',
    })
    if (status >= 500) console.error(logEntry)
    else console.warn(logEntry)
    if (!res.headersSent) response(res, status, { error: { code, message: error.message || 'An unexpected server error occurred.' } })
  }
})

server.listen(port, process.env.HOST ?? (production ? '0.0.0.0' : '127.0.0.1'), () => {
  console.log(`CyberRakshak API listening on port ${port} (AI ${aiConfigured() ? 'configured' : 'not configured'})`)
})

function shutdown() {
  server.close(() => {
    database.close()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
