import test from 'node:test'
import assert from 'node:assert/strict'
import { AGENTS, chooseAgents } from '../server/agents.mjs'
import { validateAnalysisRequest } from '../server/orchestrator.mjs'
import { redactSensitiveText, sanitizeUrlForAnalysis } from '../server/privacy.mjs'

test('all seven specialist agents are registered and routed for relevant requests', () => {
  assert.equal(Object.keys(AGENTS).length, 7)
  assert.ok(chooseAgents('message').includes('messageAnalysis'))
  assert.ok(chooseAgents('url').includes('urlAnalysis'))
  assert.ok(chooseAgents('call').includes('digitalArrestCallAnalysis'))
  assert.ok(chooseAgents('report').includes('evidenceOrganization'))
  assert.ok(chooseAgents('chat').includes('safetyResponse'))
  assert.ok(chooseAgents('url').includes('officialResourceVerification'))
})

test('input validation rejects empty, oversized and unsupported analysis requests', () => {
  assert.throws(() => validateAnalysisRequest({ mode: 'message', input: ' ', language: 'en' }), /Enter text/)
  assert.throws(() => validateAnalysisRequest({ mode: 'chat', input: 'x'.repeat(6001), language: 'en' }), /6000/)
  assert.throws(() => validateAnalysisRequest({ mode: 'exploit', input: 'text', language: 'en' }), /supported/)
  assert.throws(() => validateAnalysisRequest({ mode: 'chat', input: 'text', language: 'fr' }), /English or Hindi/)
})

test('server-side redaction removes common identifiers before analysis', () => {
  const sanitized = redactSensitiveText('Email person@example.com, phone 9876543210, Aadhaar 1234 5678 9012, OTP 123456')
  assert.doesNotMatch(sanitized, /person@example\.com|9876543210|1234 5678 9012|OTP 123456/)
  assert.match(sanitized, /\[EMAIL REDACTED\]/)
  assert.match(sanitized, /\[PHONE REDACTED\]/)
})

test('URL input strips credentials, query and fragment without opening the URL', () => {
  const sanitizedUrl = sanitizeUrlForAnalysis('https://person:secret@example.com/login?token=private#section')
  assert.equal(sanitizedUrl, 'https://example.com/login')
  const request = validateAnalysisRequest({ mode: 'url', input: 'https://example.com/path?token=private', language: 'en' })
  assert.equal(request.input, 'https://example.com/path')
})
