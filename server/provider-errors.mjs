export function mapProviderError(status, payload = {}) {
  const providerError = payload?.error ?? {}
  const code = String(providerError.code ?? '').toLowerCase()
  const type = String(providerError.type ?? '').toLowerCase()
  const parameter = String(providerError.param ?? '').toLowerCase()
  const message = String(providerError.message ?? '').toLowerCase()
  const identifiers = `${code} ${type} ${parameter}`
  const providerCode = [providerError.code, providerError.type].find((candidate) =>
    typeof candidate === 'string' && /^[a-z\d_.-]{1,80}$/i.test(candidate),
  )?.toLowerCase() ?? 'unknown'
  const providerErrorResult = (errorCode, errorMessage, responseStatus = 503) => Object.assign(new Error(errorMessage), {
    code: errorCode,
    status: responseStatus,
    providerStatus: status,
    providerCode,
  })

  if ([401, 403].includes(status) || /invalid_api_key|authentication_error|unauthorized/.test(identifiers)) {
    return providerErrorResult('AI_AUTH_FAILED', 'AI provider authentication failed. Verify the server-side AI_API_KEY.', 502)
  }
  if (status === 404 || /model_not_found|model_unavailable/.test(identifiers)) {
    return providerErrorResult('AI_MODEL_OR_ENDPOINT_NOT_FOUND', 'The configured AI model or API endpoint was not found. Check AI_MODEL and AI_BASE_URL.', 502)
  }
  if (/insufficient_quota/.test(identifiers) || /insufficient[\s_-]+quota/.test(message)) {
    return providerErrorResult('AI_INSUFFICIENT_QUOTA', 'The AI provider account has insufficient quota or credits. Check its usage and billing; this request was not completed.')
  }
  if (/rate_limit_exceeded|rate_limit/.test(identifiers)) {
    return providerErrorResult('AI_RATE_LIMITED', 'The AI provider is temporarily rate-limiting requests. Wait briefly before trying again.')
  }
  if (status === 402 || /billing|payment|hard_limit|quota_exceeded|insufficient_funds|credit_balance|credits_exhausted/.test(`${identifiers} ${message}`)) {
    return providerErrorResult('AI_BILLING_ERROR', 'The AI provider reported a billing or payment issue. Check its billing settings; this request was not completed.')
  }
  if (status === 429) {
    return providerErrorResult('AI_RATE_LIMITED', 'The AI provider is temporarily rate-limiting requests. Wait briefly before trying again.')
  }
  if (status === 400 || /invalid_request_error|unsupported_value|context_length_exceeded/.test(identifiers)) {
    return providerErrorResult('AI_REQUEST_REJECTED', 'The AI provider rejected this request. Check that the selected model supports Chat Completions and JSON mode.', 502)
  }
  return providerErrorResult(
    status >= 500 ? 'AI_PROVIDER_UNAVAILABLE' : 'AI_PROVIDER_ERROR',
    'The AI provider is unavailable or returned an error. Please try again later.',
    502,
  )
}
