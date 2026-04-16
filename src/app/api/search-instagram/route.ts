// src/app/api/search-instagram/route.ts
import { anthropic, MODEL, WEB_SEARCH_TOOL, extractText, safeJSON, errorResponse } from '@/lib/anthropic'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const ip = getClientIP(request)
  const { ok, retryAfter } = checkRateLimit(ip)
  if (!ok) return Response.json({ error: 'Rate limit exceeded' }, { status: 429, headers: { 'Retry-After': String(retryAfter) } })

  const { handle } = await request.json()
  if (!handle) return errorResponse('handle is required', 400)

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 400,
      tools: [WEB_SEARCH_TOOL],
      system: `Du söker Instagram-konton. Svara ENBART med JSON. Inga backticks.
{"accounts":[{"handle":"@kontonamn","displayName":"Visningsnamn","bio":"Bio max 55 tecken","emoji":"🎯"}]}
Returnera 1-3 matchande konton. Inget hittat: {"accounts":[]}`,
      messages: [{ role: 'user', content: `Sök Instagram-kontot @${handle} och returnera 1-3 matchande konton.` }],
    })

    const text = extractText(response.content)
    const data = safeJSON<{ accounts: object[] }>(text)

    if (!data) return errorResponse('Failed to parse response')
    return Response.json(data)
  } catch (err) {
    console.error('[search-instagram]', err)
    return errorResponse('Search failed')
  }
}
