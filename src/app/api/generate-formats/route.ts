// src/app/api/generate-formats/route.ts
import { anthropic, MODEL, WEB_SEARCH_TOOL, extractText, safeJSON, errorResponse } from '@/lib/anthropic'
import { checkRateLimit, getClientIP } from '@/lib/rateLimit'

interface BusinessContext {
  ig: string
  igLabel: string
  tt?: string
  ttLabel?: string
  website: string
  websiteLabel: string
  niche: string
  desc: string
}

export async function POST(request: Request) {
  const ip = getClientIP(request)
  const { ok } = checkRateLimit(ip)
  if (!ok) return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const { biz, formatType }: { biz: BusinessContext; formatType: string } = await request.json()
  if (!biz) return errorResponse('biz context is required', 400)

  const typeHint =
    formatType === 'alla'
      ? 'Blanda typerna: viral, edu, hook, trend, berattelse.'
      : `Alla format ska vara av typ: ${formatType}.`

  // ── Step 1: Research ──────────────────────────────────────────
  let researchContext = ''
  try {
    const researchResponse = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 800,
      tools: [WEB_SEARCH_TOOL],
      system: `Du researchar ett företags sociala medier och konkurrenters bäst presterande innehåll.
Svara med en strukturerad textsammanfattning på svenska med:
1. Vad företaget verkar posta för typ av innehåll baserat på deras profil
2. Vilka format som presterar bäst för liknande bolag på Instagram/TikTok just nu
3. Specifika vinklar och teman som fungerar i den här nischen
Var konkret och specifik — inga generiska råd.`,
      messages: [
        {
          role: 'user',
          content: `Researcha följande:
1. Sök på Instagram-kontot ${biz.ig} och hitta vad de publicerar
2. Sök på "${biz.niche} viral video instagram tiktok 2025" och hitta vad som presterar bäst
3. Sök på toppkonton i nischen "${biz.niche}" och identifiera vinnande format

Företaget: ${biz.igLabel || biz.ig}
Hemsida: ${biz.website}
Beskrivning: ${biz.desc}`,
        },
      ],
    })
    researchContext = extractText(researchResponse.content)
  } catch {
    researchContext = 'Research ej tillgänglig.'
  }

  // ── Step 2: Generate formats ──────────────────────────────────
  const fullContext = `
VERKSAMHETSINFORMATION:
Instagram: ${biz.ig} (${biz.igLabel})
TikTok: ${biz.tt || 'ej angivet'}
Hemsida: ${biz.website}
Nisch: ${biz.niche}
Vad de gör: ${biz.desc}

RESEARCH OM DERAS INNEHÅLL OCH TRENDER I NISCHEN:
${researchContext}

INSTRUKTION: ${typeHint}
`.trim()

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1400,
      system: `Du är expert på viral short-form video för content- och marknadsföringsbyråer.

KRITISKT: Formaten MÅSTE vara specifikt anpassade för den faktiska verksamheten baserat på researchen.
Hooks ska spegla deras faktiska nisch och verksamhet — aldrig generiska.

Svara ENBART med ett JSON-objekt. Inga backticks.

{
  "formats": [
    {
      "name": "formatnamn 4-6 ord",
      "type": "viral|edu|hook|trend|berattelse",
      "hookPreview": "smakbit max 12 ord",
      "hooks": ["hook 1 max 15 ord", "hook 2 max 15 ord", "hook 3 max 15 ord"],
      "hookReasons": ["varför hook 1 funkar 1-2 meningar", "varför hook 2", "varför hook 3"],
      "script": "intro ca 15 ord | mitt ca 30 ord | outro ca 12 ord",
      "shots": [
        {"desc": "vad som visas", "duration": "X–Y sek"},
        {"desc": "...", "duration": "..."},
        {"desc": "...", "duration": "..."},
        {"desc": "...", "duration": "..."}
      ]
    }
  ]
}

Alla texter på svenska.`,
      messages: [{ role: 'user', content: fullContext }],
    })

    const text = extractText(response.content)
    const data = safeJSON<{ formats: object[] }>(text)

    if (!data) return errorResponse('Failed to parse formats')
    return Response.json(data)
  } catch (err) {
    console.error('[generate-formats]', err)
    return errorResponse('Generation failed')
  }
}
