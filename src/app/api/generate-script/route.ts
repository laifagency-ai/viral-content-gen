// src/app/api/generate-script/route.ts
import { anthropic, MODEL, extractText, safeJSON, errorResponse } from '@/lib/anthropic'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const ip = getClientIP(request)
  const { ok } = checkRateLimit(ip)
  if (!ok) return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const { formatName, hook, niche, desc, duration } = await request.json()
  if (!hook) return errorResponse('hook is required', 400)

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 800,
      system: `Du skriver manus för short-form video. Svara ENBART med JSON. Inga backticks.
{
  "hook": { "text": "exakt hook-text, ordagrant", "words": 23, "seconds": 9 },
  "body": { "text": "brödtext med naturliga radbrytningar", "words": 73, "seconds": 29 },
  "cta":  { "text": "call-to-action text", "words": 18, "seconds": 7 }
}
Alla texter på svenska. Anpassa längden till ${duration || 45} sekunder totalt. Hook ska vara exakt den givna hooken.`,
      messages: [
        {
          role: 'user',
          content: `Format: ${formatName}
Nisch: ${niche}
Verksamhet: ${desc}
Hook: ${hook}
Mållängd: ${duration || 45} sekunder`,
        },
      ],
    })

    const text = extractText(response.content)
    const data = safeJSON(text)

    if (!data) return errorResponse('Failed to parse script')
    return Response.json(data)
  } catch (err) {
    console.error('[generate-script]', err)
    return errorResponse('Script generation failed')
  }
}
