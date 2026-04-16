// src/app/api/trending/route.ts
import { anthropic, MODEL, WEB_SEARCH_TOOL, extractText, safeJSON, errorResponse } from '@/lib/anthropic'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const ip = getClientIP(request)
  const { ok } = checkRateLimit(ip)
  if (!ok) return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const { niche, platform } = await request.json()
  if (!niche) return errorResponse('niche is required', 400)

  const platLabel = platform === 'instagram' ? 'Instagram Reels' : 'TikTok'

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1200,
      tools: [WEB_SEARCH_TOOL],
      system: `Du hittar trending videos på sociala medier. Svara ENBART med JSON. Inga backticks.
{
  "platform": "TikTok eller Instagram",
  "videos": [
    {
      "rank": 1,
      "title": "Videotitel eller beskrivning av innehållet",
      "account": "@kontonamn",
      "views": "2.3M",
      "why": "En mening om varför den gick viralt",
      "format": "tutorial|POV|transformation|storytelling|etc"
    }
  ]
}
Lista 7 videos. Alla texter på svenska utom kontonamn och titlar.`,
      messages: [
        {
          role: 'user',
          content: `Sök efter de mest visade ${platLabel}-videorna inom nischen "${niche}" de senaste 30 dagarna.`,
        },
      ],
    })

    const text = extractText(response.content)
    const data = safeJSON(text)

    if (!data) return errorResponse('Failed to parse trending data')
    return Response.json(data)
  } catch (err) {
    console.error('[trending]', err)
    return errorResponse('Trending fetch failed')
  }
}
