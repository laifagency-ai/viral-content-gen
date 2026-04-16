// src/app/api/health/route.ts
export async function GET() {
  return Response.json({
    status: 'ok',
    model: 'claude-sonnet-4-20250514',
    timestamp: new Date().toISOString(),
  })
}
