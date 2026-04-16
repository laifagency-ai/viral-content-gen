// src/app/api/search-website/route.ts
import { anthropic, MODEL, WEB_SEARCH_TOOL, extractText, safeJSON, errorResponse } from '@/lib/anthropic'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const ip = getClientIP(request)
  const { ok } = checkRateLimit(ip)
  if (!ok) return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const { url } = await request.json()
  if (!url) return errorResponse('url is required', 400)

  const cleanUrl = url.replace(/^https?:\/\//, '').replace(/^www\./, '')

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 200,
      tools: [WEB_SEARCH_TOOL],
      system: `Sök en hemsida. Svara ENBART med JSON. Inga backticks.
{"found":true,"title":"Sidtitel","description":"Max 70 tecken","emoji":"🌐"}
Hittades ej: {"found":false}`,
      messages: [{ role: 'user', content: `Sök hemsidan ${cleanUrl} — hitta titel och beskrivning.` }],
    })

    const text = extractText(response.content)
    const data = safeJSON<{ found: boolean; title?: string; description?: string; emoji?: string }>(text)

    if (!data) return errorResponse('Failed to parse response')
    return Response.json(data)
  } catch (err) {
    console.error('[search-website]', err)
    return errorResponse('Search failed')
  }
}
