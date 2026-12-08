export type AnalysisMode = 'chat' | 'message' | 'url' | 'call' | 'report'
export type RiskLevel = 'low' | 'moderate' | 'high' | 'urgent'

export type Assessment = {
  agent: string
  riskLevel: RiskLevel
  summary: string
  aiAssessment: string
}

export type AnalysisResult = {
  mode: AnalysisMode
  reply?: string
  riskLevel?: RiskLevel
  summary?: string
  signals?: string[]
  recommendations?: string[]
  sanitizedReport?: string
  assessments?: Assessment[]
  urlObservations?: string[]
  partial?: boolean
  sources?: { name: string; url: string; note: string }[]
}

export type User = { id: string; email: string }
export type SavedReport = { id: string; createdAt: string; report: { text: string } }

type ApiErrorPayload = { error?: { code?: string; message?: string } }

export class ApiError extends Error {
  constructor(message: string, public readonly code: string, public readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError('Cannot reach the CyberRakshak server. Start it with npm run dev:all.', 'SERVER_UNAVAILABLE', 0)
  }
  let payload: ApiErrorPayload
  try {
    payload = await response.json() as ApiErrorPayload
  } catch {
    if (!response.ok && response.status >= 500) {
      throw new ApiError('The CyberRakshak API server is not responding correctly. Start it with npm run dev, and check its startup logs.', 'SERVER_UNAVAILABLE', response.status)
    }
    throw new ApiError(`The server returned an invalid response (HTTP ${response.status}). Please try again.`, 'INVALID_SERVER_RESPONSE', response.status)
  }
  if (!response.ok) {
    throw new ApiError(payload.error?.message ?? `The request failed with HTTP ${response.status}. Please try again.`, payload.error?.code ?? 'REQUEST_FAILED', response.status)
  }
  return payload as T
}

export function analyze(mode: AnalysisMode, input: string, language: 'en' | 'hi') {
  const path = mode === 'chat' ? '/api/chat' : '/api/analyze'
  return request<AnalysisResult>(path, { method: 'POST', body: JSON.stringify({ mode, input, language }) })
}

export function getHealth() {
  return request<{
    status: string
    aiConfigured: boolean
    aiKeyPresent: boolean
    aiBaseUrlPresent: boolean
    aiModelPresent: boolean
    aiModel: string
    agents: string[]
  }>('/api/health')
}

export function getCurrentUser() {
  return request<{ user: User | null }>('/api/auth/me')
}

export function authenticate(action: 'register' | 'login', email: string, password: string) {
  return request<{ user: User }>(`/api/auth/${action}`, { method: 'POST', body: JSON.stringify({ email, password }) })
}

export function signOut() {
  return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST', body: '{}' })
}

export function listSavedReports() {
  return request<{ reports: SavedReport[] }>('/api/reports')
}

export function saveAccountReport(report: string, consent: boolean) {
  return request<{ id: string }>('/api/reports', { method: 'POST', body: JSON.stringify({ report, consent }) })
}

export function deleteAccountReport(id: string) {
  return request<{ ok: boolean }>(`/api/reports?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
}
