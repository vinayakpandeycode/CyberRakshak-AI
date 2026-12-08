export const MAX_INPUT_LENGTH = 6000
export const MAX_REPORT_LENGTH = 12000

const patterns = [
  { pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[EMAIL REDACTED]' },
  { pattern: /\b(?:\+?91[\s.-]?)?[6-9]\d{9}\b/g, replacement: '[PHONE REDACTED]' },
  { pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[AADHAAR-LIKE NUMBER REDACTED]' },
  { pattern: /\b(?:\d[ -]*?){13,19}\b/g, replacement: '[CARD-LIKE NUMBER REDACTED]' },
  { pattern: /\b(?:account|a\/c|acct)\s*(?:no\.?|number|#)?\s*[:=-]?\s*\d{8,20}\b/gi, replacement: '[ACCOUNT NUMBER REDACTED]' },
  { pattern: /\b(?:otp|one[- ]time password|pin|password)\s*(?:is|:|=)?\s*[\w-]{4,12}\b/gi, replacement: '[SECRET REDACTED]' },
]

export function redactSensitiveText(value) {
  return patterns.reduce((text, item) => text.replace(item.pattern, item.replacement), value)
}

export function sanitizeIncidentReport(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return redactSensitiveText(text.slice(0, MAX_REPORT_LENGTH))
}

export function sanitizeUrlForAnalysis(value) {
  try {
    const parsed = new URL(value)
    parsed.username = ''
    parsed.password = ''
    parsed.search = ''
    parsed.hash = ''
    return parsed.toString()
  } catch {
    return value.slice(0, MAX_INPUT_LENGTH)
  }
}
