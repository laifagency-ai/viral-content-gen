# Format Finder — Backend

Next.js API backend för Format Finder. Hanterar alla anrop till Anthropic Claude säkert i servern — API-nyckeln exponeras aldrig för klienten.

---

## Arkitektur

```
Frontend (HTML/JS)
      │
      │  HTTP POST /api/...
      ▼
Format Finder Backend (Next.js)
      │
      │  Anthropic SDK (server-side)
      ▼
Claude claude-sonnet-4-20250514
```

---

## API-endpoints

| Endpoint | Beskrivning |
|---|---|
| `POST /api/search-instagram` | Söker Instagram-konton via web search |
| `POST /api/search-tiktok` | Söker TikTok-konton via web search |
| `POST /api/search-website` | Verifierar hemsida och hämtar metadata |
| `POST /api/scan-website` | Skannar hemsida → verksamhetsbeskrivning |
| `POST /api/generate-formats` | Research + genererar 3 skräddarsydda format |
| `POST /api/generate-script` | Genererar Hook/Body/CTA-manus |
| `POST /api/regen-block` | Regenererar ett enskilt manus-block |
| `POST /api/generate-shotplan` | Genererar shot-by-shot plan med filmtips |
| `POST /api/trending` | Hämtar trending videos i en nisch |
| `GET  /api/health` | Health check |

---

## Lokal installation

### 1. Klona och installera

```bash
git clone https://github.com/ditt-org/format-finder-backend
cd format-finder-backend
npm install
```

### 2. Miljövariabler

```bash
cp .env.example .env.local
```

Öppna `.env.local` och fyll i:

```env
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxx
FRONTEND_URL=http://localhost:3000
```

Hämta din API-nyckel på: https://console.anthropic.com

### 3. Starta dev-server

```bash
npm run dev
```

Backend körs på `http://localhost:3001`

### 4. Testa att det fungerar

```bash
curl http://localhost:3001/api/health
# {"status":"ok","model":"claude-sonnet-4-20250514","timestamp":"..."}
```

---

## Deployment på Vercel (rekommenderat)

Vercel är det enklaste sättet att deploya Next.js.

### Steg 1 — Pusha till GitHub

```bash
git init
git add .
git commit -m "Initial backend"
git remote add origin https://github.com/ditt-org/format-finder-backend
git push -u origin main
```

### Steg 2 — Importera i Vercel

1. Gå till [vercel.com](https://vercel.com) → New Project
2. Importera ditt GitHub-repo
3. Framework: **Next.js** (väljs automatiskt)
4. Klicka **Deploy**

### Steg 3 — Lägg till miljövariabler i Vercel

I Vercel-dashboarden: **Settings → Environment Variables**

| Variable | Value |
|---|---|
| `ANTHROPIC_API_KEY` | Din Anthropic API-nyckel |
| `FRONTEND_URL` | URL till din frontend (t.ex. `https://formatfinder.se`) |

Klicka **Redeploy** efter att du lagt till variablerna.

### Steg 4 — Koppla frontend

Din backend-URL från Vercel ser ut ungefär så här:
```
https://format-finder-backend.vercel.app
```

Öppna `format-finder.html` och byt ut alla anrop från:
```javascript
// Gammalt — anropar Anthropic direkt (bara OK i dev)
await fetch('https://api.anthropic.com/v1/messages', { ... })
```

till:
```javascript
// Nytt — anropar er backend säkert
await fetch('https://format-finder-backend.vercel.app/api/generate-formats', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ biz, formatType })
})
```

---

## Exempel på frontend-anrop

### Generera format
```javascript
const res = await fetch(`${BACKEND_URL}/api/generate-formats`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    biz: {
      ig: '@laifagency',
      igLabel: 'Laif Agency',
      tt: '@laifagency',
      website: 'laifagency.se',
      websiteLabel: 'Laif Agency',
      niche: 'Content Agency',
      desc: 'Vi är en content- och marknadsföringsbyrå...'
    },
    formatType: 'alla'
  })
})
const { formats } = await res.json()
```

### Söka Instagram
```javascript
const res = await fetch(`${BACKEND_URL}/api/search-instagram`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ handle: 'laifagency' })
})
const { accounts } = await res.json()
```

### Generera manus
```javascript
const res = await fetch(`${BACKEND_URL}/api/generate-script`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    formatName: 'Klientresultatet ingen trodde på',
    hook: 'Vår klient hade noll engagemang. Vi ändrade en sak.',
    niche: 'Content Agency',
    desc: 'Vi är en content-byrå...',
    duration: 45
  })
})
const scriptData = await res.json()
// { hook: { text, words, seconds }, body: { ... }, cta: { ... } }
```

---

## Rate limiting

Inbyggd rate limiter: max **20 requests per IP per minut** (konfigurerbart via `RATE_LIMIT_RPM`).

Vid överskridning returneras:
```json
HTTP 429
{ "error": "Rate limit exceeded" }
```

---

## Projektstruktur

```
format-finder-backend/
├── src/
│   ├── lib/
│   │   ├── anthropic.ts      # Delad Claude-klient + helpers
│   │   └── rateLimit.ts      # Rate limiter
│   └── app/
│       └── api/
│           ├── health/
│           ├── search-instagram/
│           ├── search-tiktok/
│           ├── search-website/
│           ├── scan-website/
│           ├── generate-formats/
│           ├── generate-script/
│           ├── regen-block/
│           ├── generate-shotplan/
│           └── trending/
├── .env.example
├── .gitignore
├── next.config.js
├── package.json
└── tsconfig.json
```

---

## Nästa steg

- [ ] Autentisering (t.ex. API-nyckel per användare eller Clerk/NextAuth)
- [ ] Databas för sparade format (t.ex. Supabase eller PlanetScale)
- [ ] Användarkonton och historik
- [ ] Webhook för asynkrona jobb (för längre research-körningar)
- [ ] Koppla Gemini / GPT-4o parallellt för att jämföra output
