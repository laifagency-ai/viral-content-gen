// src/app/api/regen-block/route.ts
import { anthropic, MODEL, extractText, safeJSON, errorResponse } from '@/lib/anthropic'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const ip = getClientIP(request)
  const { ok } = checkRateLimit(ip)
  if (!ok) return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const { blockKey, formatName, hook, niche, duration } = await request.json()
  if (!blockKey || !hook) return errorResponse('blockKey and hook are required', 400)

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 300,
      system: `Skriv om enbart ${blockKey.toUpperCase()}-delen av ett video-manus.
Svara ENBART med JSON: {"text":"...","words":N,"seconds":N}. Inga backticks. På svenska.`,
      messages: [
        {
          role: 'user',
          content: `Format: ${formatName}. Nisch: ${niche}. Hook: ${hook}. Skriv ett nytt ${blockKey} på ca ${duration || 45} sek totalt.`,
        },
      ],
    })

    const text = extractText(response.content)
    const data = safeJSON(text)

    if (!data) return errorResponse('Failed to parse block')
    return Response.json(data)
  } catch (err) {
    console.error('[regen-block]', err)
    return errorResponse('Regen failed')
  }
}
