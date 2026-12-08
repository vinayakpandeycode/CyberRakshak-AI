import test from 'node:test'
import assert from 'node:assert/strict'
import { mapProviderError } from '../server/provider-errors.mjs'

test('provider authentication failures have a dedicated safe diagnostic', () => {
  const error = mapProviderError(401, { error: { code: 'invalid_api_key', message: 'secret must not appear' } })
  assert.equal(error.code, 'AI_AUTH_FAILED')
  assert.match(error.message, /AI_API_KEY/)
  assert.doesNotMatch(error.message, /secret/)
})

test('model and endpoint errors are distinguished from invalid requests', () => {
  const model = mapProviderError(404, { error: { code: 'model_not_found' } })
  const request = mapProviderError(400, { error: { type: 'invalid_request_error' } })
  assert.equal(model.code, 'AI_MODEL_OR_ENDPOINT_NOT_FOUND')
  assert.equal(request.code, 'AI_REQUEST_REJECTED')
})

test('insufficient quota is distinct from request-rate limiting and keeps safe provider diagnostics', () => {
  const quota = mapProviderError(429, { error: { code: 'insufficient_quota', message: 'private billing detail' } })
  const rate = mapProviderError(429, { error: { code: 'rate_limit_exceeded' } })
  assert.equal(quota.code, 'AI_INSUFFICIENT_QUOTA')
  assert.equal(quota.status, 503)
  assert.equal(quota.providerStatus, 429)
  assert.equal(quota.providerCode, 'insufficient_quota')
  assert.match(quota.message, /check its usage and billing/i)
  assert.doesNotMatch(quota.message, /private billing detail/)
  assert.equal(rate.code, 'AI_RATE_LIMITED')
  assert.equal(rate.providerStatus, 429)
  assert.equal(rate.providerCode, 'rate_limit_exceeded')
  assert.match(rate.message, /wait briefly/i)
})

test('other billing errors use a separate user-facing error category', () => {
  const billing = mapProviderError(402, { error: { code: 'billing_hard_limit_reached', message: 'private account detail' } })
  const quota = mapProviderError(429, { error: { code: 'quota_exceeded' } })
  assert.equal(billing.code, 'AI_BILLING_ERROR')
  assert.equal(billing.providerStatus, 402)
  assert.equal(billing.providerCode, 'billing_hard_limit_reached')
  assert.equal(quota.code, 'AI_BILLING_ERROR')
  assert.doesNotMatch(billing.message, /private account detail/)
})

test('unsafe provider error codes are not retained for logging', () => {
  const error = mapProviderError(429, { error: { code: 'private user content' } })
  assert.equal(error.providerCode, 'unknown')
})

test('provider outages are reported without echoing provider response bodies', () => {
  const error = mapProviderError(503, { error: { message: 'sensitive submitted text' } })
  assert.equal(error.code, 'AI_PROVIDER_UNAVAILABLE')
  assert.doesNotMatch(error.message, /sensitive submitted text/)
})
