// src/lib/rateLimit.ts
// Simple in-memory rate limiter per IP

const requests = new Map<string, { count: number; reset: number }>()
const RPM = parseInt(process.env.RATE_LIMIT_RPM || '20', 10)

export function checkRateLimit(ip: string): { ok: boolean; retryAfter?: number } {
  const now = Date.now()
  const windowMs = 60_000 // 1 minute

  const entry = requests.get(ip)

  if (!entry || now > entry.reset) {
    requests.set(ip, { count: 1, reset: now + windowMs })
    return { ok: true }
  }

  if (entry.count >= RPM) {
    return { ok: false, retryAfter: Math.ceil((entry.reset - now) / 1000) }
  }

  entry.count++
  return { ok: true }
}

export function getClientIP(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1'
  )
}
