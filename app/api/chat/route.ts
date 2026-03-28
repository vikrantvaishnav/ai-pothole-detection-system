import { NextResponse } from 'next/server'
import { listPotholeDocuments } from '@/lib/atlas/database'
import {
  buildChatbotInstructions,
  buildRecentActivitySummary,
  buildStatsSummary,
  sanitizeChatbotMessages,
  type ChatbotMessage,
} from '@/lib/ai/chatbot'

const GEMINI_API_BASE_URL =
  'https://generativelanguage.googleapis.com/v1beta/models'
const DEFAULT_CHAT_MODEL =
  process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash'

interface GeminiCandidate {
  content?: {
    parts?: Array<{
      text?: string
    }>
  }
}

interface GeminiPromptFeedback {
  blockReason?: string
}

function isChatbotMessage(value: unknown): value is ChatbotMessage {
  if (!value || typeof value !== 'object') {
    return false
  }

  const role = Reflect.get(value, 'role')
  const content = Reflect.get(value, 'content')

  return (
    (role === 'user' || role === 'assistant') &&
    typeof content === 'string'
  )
}

function buildGeminiUrl(model: string) {
  return `${GEMINI_API_BASE_URL}/${model}:generateContent`
}

function buildGeminiContents(messages: ChatbotMessage[]) {
  return messages.map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: [
      {
        text: message.content,
      },
    ],
  }))
}

function extractReply(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return ''
  }

  const candidates = Reflect.get(payload, 'candidates')
  if (!Array.isArray(candidates)) {
    return ''
  }

  return candidates
    .flatMap((candidate) => {
      const geminiCandidate = candidate as GeminiCandidate
      const parts = geminiCandidate.content?.parts

      if (!Array.isArray(parts)) {
        return []
      }

      return parts
        .map((part) => part.text?.trim() || '')
        .filter(Boolean)
    })
    .join('\n')
    .trim()
}

function extractPromptFeedback(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const promptFeedback = Reflect.get(payload, 'promptFeedback')
  if (!promptFeedback || typeof promptFeedback !== 'object') {
    return null
  }

  const blockReason = (promptFeedback as GeminiPromptFeedback).blockReason
  return typeof blockReason === 'string' ? blockReason : null
}

function extractErrorMessage(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const error = Reflect.get(payload, 'error')
  if (!error || typeof error !== 'object') {
    return null
  }

  const message = Reflect.get(error, 'message')
  return typeof message === 'string' ? message : null
}

async function loadChatbotContext() {
  try {
    const rows = await listPotholeDocuments({ limit: 25 })

    return {
      statsSummary: buildStatsSummary(rows),
      recentActivitySummary: buildRecentActivitySummary(rows),
    }
  } catch {
    return {
      statsSummary:
        'Live dashboard data is currently unavailable from the database.',
      recentActivitySummary:
        'Recent pothole activity could not be loaded from the database.',
    }
  }
}

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      {
        error:
          'AI chat is not configured yet. Add GEMINI_API_KEY to your environment to enable the assistant.',
      },
      { status: 500 },
    )
  }

  let body: { messages?: unknown; pathname?: unknown }

  try {
    body = (await request.json()) as { messages?: unknown; pathname?: unknown }
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400 },
    )
  }

  const incomingMessages = Array.isArray(body.messages)
    ? body.messages.filter(isChatbotMessage)
    : []
  const messages = sanitizeChatbotMessages(incomingMessages)

  if (messages.length === 0) {
    return NextResponse.json(
      { error: 'Please send at least one message.' },
      { status: 400 },
    )
  }

  const pathname =
    typeof body.pathname === 'string' ? body.pathname.trim() : undefined
  const { statsSummary, recentActivitySummary } = await loadChatbotContext()
  const instructions = buildChatbotInstructions({
    pathname,
    statsSummary,
    recentActivitySummary,
  })

  let geminiResponse: Response

  try {
    geminiResponse = await fetch(buildGeminiUrl(DEFAULT_CHAT_MODEL), {
      method: 'POST',
      headers: {
        'x-goog-api-key': process.env.GEMINI_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text: instructions,
            },
          ],
        },
        contents: buildGeminiContents(messages),
        generationConfig: {
          maxOutputTokens: 400,
        },
      }),
    })
  } catch {
    return NextResponse.json(
      {
        error:
          'The assistant could not reach Gemini right now. Please try again in a moment.',
      },
      { status: 502 },
    )
  }

  const payload = (await geminiResponse.json()) as unknown

  if (!geminiResponse.ok) {
    const errorMessage =
      extractErrorMessage(payload) ||
      'Gemini returned an unexpected error for this chat request.'

    return NextResponse.json(
      { error: errorMessage },
      { status: geminiResponse.status },
    )
  }

  const reply = extractReply(payload)

  if (!reply) {
    const blockReason = extractPromptFeedback(payload)

    return NextResponse.json(
      {
        error: blockReason
          ? `The assistant could not answer because Gemini blocked the prompt: ${blockReason}.`
          : 'The assistant returned an empty response. Please try asking again.',
      },
      { status: 502 },
    )
  }

  return NextResponse.json({
    reply,
    model: DEFAULT_CHAT_MODEL,
  })
}
