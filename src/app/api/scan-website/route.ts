// src/app/api/scan-website/route.ts
import { anthropic, MODEL, WEB_SEARCH_TOOL, extractText, safeJSON, errorResponse } from '@/lib/anthropic'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const ip = getClientIP(request)
  const { ok } = checkRateLimit(ip)
  if (!ok) return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const { url } = await request.json()
  if (!url) return errorResponse('url is required', 400)

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 400,
      tools: [WEB_SEARCH_TOOL],
      system: `Du skannar en hemsida och skriver en kort, naturlig verksamhetsbeskrivning på svenska.
Svara ENBART med JSON. Inga backticks.
{"description":"beskrivning på 2-4 meningar, 40-80 ord"}
Beskrivningen ska förklara vad företaget gör, nämna målgruppen och vad som gör dem unika. Naturlig ton, inte säljigt. Tredje person.`,
      messages: [{ role: 'user', content: `Skanna hemsidan ${url} och skriv en kort verksamhetsbeskrivning.` }],
    })

    const text = extractText(response.content)
    const data = safeJSON<{ description: string }>(text)

    if (!data) return errorResponse('Failed to parse response')
    return Response.json(data)
  } catch (err) {
    console.error('[scan-website]', err)
    return errorResponse('Scan failed')
  }
}
