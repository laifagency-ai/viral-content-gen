// src/app/api/generate-shotplan/route.ts
import { anthropic, MODEL, extractText, safeJSON, errorResponse } from '@/lib/anthropic'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const ip = getClientIP(request)
  const { ok } = checkRateLimit(ip)
  if (!ok) return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const { formatName, hook, niche, scriptData, duration } = await request.json()
  if (!hook) return errorResponse('hook is required', 400)

  const scriptText = scriptData
    ? `Hook: ${scriptData.hook?.text}\nBody: ${scriptData.body?.text}\nCTA: ${scriptData.cta?.text}`
    : `Hook: ${hook}`

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1000,
      system: `Du planerar shot-by-shot för short-form video. Svara ENBART med JSON. Inga backticks.
{
  "shots": [
    {
      "type": "HERO|B-ROLL|CTA",
      "number": 1,
      "duration": "3 sekunder",
      "description": "Vad som händer i bilden, specifikt",
      "camera": "medium close-up|wide shot|extreme close-up|over shoulder",
      "audio": "on-camera|voice-over|musik",
      "screenText": "Text som visas på skärmen (tom sträng om ingen)",
      "notes": "Praktiskt filmtips för detta shot"
    }
  ],
  "filmingTips": ["tips 1", "tips 2", "tips 3"]
}
Alla texter på svenska. Skapa 4-6 shots. Var specifik.`,
      messages: [
        {
          role: 'user',
          content: `Format: ${formatName}. Nisch: ${niche}.\nManus:\n${scriptText}\nMållängd: ${duration || 45} sekunder.`,
        },
      ],
    })

    const text = extractText(response.content)
    const data = safeJSON(text)

    if (!data) return errorResponse('Failed to parse shot plan')
    return Response.json(data)
  } catch (err) {
    console.error('[generate-shotplan]', err)
    return errorResponse('Shot plan generation failed')
  }
}
