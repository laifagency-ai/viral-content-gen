// src/lib/anthropic.ts
// Shared Anthropic client — used by all API routes

import Anthropic from '@anthropic-ai/sdk'

if (!process.env.ANTHROPIC_API_KEY) {
  throw new Error('ANTHROPIC_API_KEY is not set in environment variables')
}

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export const MODEL = 'claude-sonnet-4-20250514'

// Web search tool definition — reused across routes
export const WEB_SEARCH_TOOL: Anthropic.Tool = {
  type: 'web_search_20250305' as any,
  name: 'web_search',
} as any

// Extract text content from Claude response blocks
export function extractText(content: Anthropic.ContentBlock[]): string {
  return content
    .filter((b) => b.type === 'text')
    .map((b) => (b as Anthropic.TextBlock).text)
    .join('\n')
    .replace(/```json|```/g, '')
    .trim()
}

// Parse JSON safely — returns null on failure
export function safeJSON<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

// Standard error response
export function errorResponse(message: string, status = 500) {
  return Response.json({ error: message }, { status })
}
