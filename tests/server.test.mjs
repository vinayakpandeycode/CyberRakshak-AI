import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const projectRoot = path.resolve(import.meta.dirname, '..')
const origin = 'http://127.0.0.1:5173'
let dataDirectory
let child
let baseUrl

async function unusedPort() {
  const portServer = net.createServer()
  await new Promise((resolve) => portServer.listen(0, '127.0.0.1', resolve))
  const address = portServer.address()
  await new Promise((resolve) => portServer.close(resolve))
  return address.port
}

async function waitForApi(url, processHandle) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      if ((await fetch(`${url}/api/health`)).ok) return
    } catch {}
    if (processHandle.exitCode !== null) throw new Error('Test server exited during startup.')
    await delay(50)
  }
  throw new Error('Test server did not start.')
}

before(async () => {
  dataDirectory = await mkdtemp(path.join(os.tmpdir(), 'cyberrakshak-test-'))
  const missingKeyPort = await unusedPort()
  baseUrl = `http://127.0.0.1:${missingKeyPort}`
  child = spawn(process.execPath, ['server/index.mjs'], {
    cwd: projectRoot,
    env: { ...process.env, PORT: String(missingKeyPort), DATA_DIR: dataDirectory, APP_ORIGIN: origin, AI_API_KEY: '', AI_BASE_URL: 'https://api.openai.com/v1', AI_MODEL: '' },
    stdio: 'ignore',
  })
  await waitForApi(baseUrl, child)
})

after(async () => {
  if (child && child.exitCode === null) {
    child.kill()
    await new Promise((resolve) => child.once('exit', resolve))
  }
  if (dataDirectory) await rm(dataDirectory, { recursive: true, force: true })
})

test('health reports missing AI configuration without exposing credentials', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  const health = await response.json()
  assert.equal(health.status, 'ok')
  assert.equal(health.aiKeyPresent, false)
  assert.equal(health.aiBaseUrlPresent, true)
  assert.equal(health.aiModelPresent, false)
  assert.equal(health.aiConfigured, false)
  assert.equal(health.agents.length, 7)
  assert.equal(JSON.stringify(health).includes('AI_API_KEY'), false)
})

test('AI endpoints validate input and expose missing-key errors for every mode/language', async () => {
  const invalid = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'message', input: ' ', language: 'en' }),
  })
  assert.equal(invalid.status, 400)

  const requests = [
    { path: '/api/chat', mode: 'chat', language: 'en', input: 'What should I do?' },
    { path: '/api/chat', mode: 'chat', language: 'hi', input: 'मुझे क्या करना चाहिए?' },
    ...['message', 'url', 'call', 'report'].map((mode) => ({
      path: '/api/analyze',
      mode,
      language: 'en',
      input: mode === 'url' ? 'https://example.invalid/path' : 'A safe test description.',
    })),
  ]
  for (const request of requests) {
    const response = await fetch(`${baseUrl}${request.path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
    assert.equal(response.status, 503)
    assert.equal((await response.json()).error.code, 'AI_NOT_CONFIGURED')
  }

  const invalidAuthBody = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: 'null',
  })
  assert.equal(invalidAuthBody.status, 400)
})

test('reports require consent, are sanitized, and can be listed and permanently deleted', async () => {
  const registration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `test-${Date.now()}@example.com`, password: 'a-safe-test-password-2026' }),
  })
  assert.equal(registration.status, 200)
  const { user } = await registration.json()
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: 'a-safe-test-password-2026' }),
  })
  assert.equal(login.status, 200)
  const cookie = login.headers.get('set-cookie').split(';')[0]

  const denied = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ report: 'victim@example.com', consent: false }),
  })
  assert.equal(denied.status, 400)

  const saved = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ report: 'Contact victim@example.com at 9876543210.', consent: true }),
  })
  assert.equal(saved.status, 201)
  const { id } = await saved.json()

  const listing = await fetch(`${baseUrl}/api/reports`, { headers: { Cookie: cookie } })
  assert.equal(listing.status, 200)
  const reports = await listing.json()
  assert.equal(reports.reports.length, 1)
  assert.equal(reports.reports[0].report.text.includes('victim@example.com'), false)
  assert.equal(reports.reports[0].report.text.includes('9876543210'), false)

  const otherRegistration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `other-${Date.now()}@example.com`, password: 'a-safe-test-password-2026' }),
  })
  const otherCookie = otherRegistration.headers.get('set-cookie').split(';')[0]
  const otherListing = await fetch(`${baseUrl}/api/reports`, { headers: { Cookie: otherCookie } })
  assert.equal((await otherListing.json()).reports.length, 0)
  const otherDelete = await fetch(`${baseUrl}/api/reports?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Origin: origin, Cookie: otherCookie },
  })
  assert.equal(otherDelete.status, 404)

  const deleted = await fetch(`${baseUrl}/api/reports?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Origin: origin, Cookie: cookie },
  })
  assert.equal(deleted.status, 200)
  assert.equal((await (await fetch(`${baseUrl}/api/reports`, { headers: { Cookie: cookie } })).json()).reports.length, 0)
  assert.equal(user.email.startsWith('test-'), true)
})

test('report endpoints reject anonymous and cross-origin access', async () => {
  const anonymous = await fetch(`${baseUrl}/api/reports`)
  assert.equal(anonymous.status, 401)
  const denied = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { Origin: 'https://example.invalid', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'blocked@example.com', password: 'a-safe-test-password-2026' }),
  })
  assert.equal(denied.status, 403)
})
