import { parseEstimatedCost } from '@/lib/potholes'

const GEMINI_API_BASE_URL =
  'https://generativelanguage.googleapis.com/v1beta/models'
const DEFAULT_POTHOLE_MODEL =
  process.env.GEMINI_VISION_MODEL?.trim() ||
  process.env.GEMINI_MODEL?.trim() ||
  'gemini-2.5-flash'
const POTHOLE_RESPONSE_MAX_OUTPUT_TOKENS = 700
const POTHOLE_THINKING_BUDGET = 0

const POTHOLE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    hasPothole: {
      type: 'BOOLEAN',
      description:
        'True only when a pothole or clear road-surface cavity is visible.',
    },
    severity: {
      type: 'STRING',
      enum: ['low', 'medium', 'high', 'critical'],
    },
    size: {
      type: 'STRING',
      enum: ['small', 'medium', 'large'],
    },
    roadType: {
      type: 'STRING',
      enum: ['main road', 'residential road', 'service road', 'highway'],
    },
    confidence: {
      type: 'STRING',
      enum: ['low', 'medium', 'high'],
    },
    depthEstimateCm: {
      type: 'NUMBER',
      nullable: true,
    },
    estimatedRepairCostRs: {
      type: 'NUMBER',
      nullable: true,
    },
    summary: {
      type: 'STRING',
    },
    evidence: {
      type: 'STRING',
    },
  },
  required: [
    'hasPothole',
    'severity',
    'size',
    'roadType',
    'confidence',
    'depthEstimateCm',
    'estimatedRepairCostRs',
    'summary',
    'evidence',
  ],
} as const

const suggestedCostBySeverity = {
  low: 1200,
  medium: 2500,
  high: 4200,
  critical: 6500,
} as const

export type PotholeAnalysisSeverity =
  | 'low'
  | 'medium'
  | 'high'
  | 'critical'

export type PotholeAnalysisSize =
  | 'small (5-30cm)'
  | 'medium (30-100cm)'
  | 'large (100cm+)'

export type PotholeAnalysisRoadType =
  | 'main road'
  | 'residential road'
  | 'service road'
  | 'highway'

export type PotholeAnalysisConfidence = 'low' | 'medium' | 'high'

export interface PotholeAnalysisResult {
  hasPothole: boolean
  severity: PotholeAnalysisSeverity
  size: PotholeAnalysisSize
  roadType: PotholeAnalysisRoadType
  confidence: PotholeAnalysisConfidence
  depthEstimate: string
  estimatedCost: number
  summary: string
  evidence: string
  model: string
}

interface GeminiCandidate {
  finishReason?: string
  content?: {
    parts?: Array<{
      text?: string
    }>
  }
}

interface GeminiPromptFeedback {
  blockReason?: string
}

interface PotholeAnalysisPayload {
  hasPothole?: unknown
  severity?: unknown
  size?: unknown
  roadType?: unknown
  confidence?: unknown
  depthEstimate?: unknown
  depthEstimateCm?: unknown
  estimatedCost?: unknown
  estimatedCostRs?: unknown
  estimatedRepairCostRs?: unknown
  summary?: unknown
  evidence?: unknown
}

const potholeAnalysisPayloadKeys = [
  'hasPothole',
  'severity',
  'size',
  'roadType',
  'confidence',
  'depthEstimate',
  'depthEstimateCm',
  'estimatedCost',
  'estimatedCostRs',
  'estimatedRepairCostRs',
  'summary',
  'evidence',
] as const

export class PotholeAnalysisError extends Error {
  status: number

  constructor(message: string, status = 500) {
    super(message)
    this.name = 'PotholeAnalysisError'
    this.status = status
  }
}

function buildGeminiUrl(model: string) {
  return `${GEMINI_API_BASE_URL}/${model}:generateContent`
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

function extractFinishReason(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const candidates = Reflect.get(payload, 'candidates')
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null
  }

  const finishReason = (candidates[0] as GeminiCandidate).finishReason
  return typeof finishReason === 'string' ? finishReason : null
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

function parseBoolean(value: unknown) {
  if (typeof value === 'boolean') {
    return value
  }

  if (typeof value !== 'string') {
    return null
  }

  const normalized = value.trim().toLowerCase()
  if (normalized === 'true') {
    return true
  }

  if (normalized === 'false') {
    return false
  }

  if (
    normalized === 'yes' ||
    normalized === 'y' ||
    normalized === 'detected'
  ) {
    return true
  }

  if (normalized === 'no' || normalized === 'n' || normalized === 'not detected') {
    return false
  }

  return null
}

function toNumber(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value === 'string') {
    const match = value.match(/[\d.]+/)
    if (!match) {
      return null
    }

    const parsed = Number.parseFloat(match[0])
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }

  return null
}

function normalizeSeverity(value: unknown): PotholeAnalysisSeverity {
  if (typeof value !== 'string') {
    return 'medium'
  }

  const normalized = value.trim().toLowerCase()

  if (normalized.includes('critical')) {
    return 'critical'
  }

  if (normalized.includes('high') || normalized.includes('severe')) {
    return 'high'
  }

  if (normalized.includes('low') || normalized.includes('minor')) {
    return 'low'
  }

  return 'medium'
}

function normalizeSize(value: unknown): PotholeAnalysisSize {
  if (typeof value !== 'string') {
    return 'medium (30-100cm)'
  }

  const normalized = value.trim().toLowerCase()
  const numericValue = toNumber(value)

  if (
    normalized.includes('small') ||
    (numericValue !== null && numericValue < 30)
  ) {
    return 'small (5-30cm)'
  }

  if (
    normalized.includes('large') ||
    normalized.includes('100') ||
    (numericValue !== null && numericValue >= 100)
  ) {
    return 'large (100cm+)'
  }

  return 'medium (30-100cm)'
}

function normalizeRoadType(value: unknown): PotholeAnalysisRoadType {
  if (typeof value !== 'string') {
    return 'main road'
  }

  const normalized = value.trim().toLowerCase()

  if (normalized.includes('residential')) {
    return 'residential road'
  }

  if (normalized.includes('service')) {
    return 'service road'
  }

  if (normalized.includes('highway')) {
    return 'highway'
  }

  return 'main road'
}

function normalizeConfidence(
  value: unknown,
  hasPothole: boolean,
): PotholeAnalysisConfidence {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()

    if (
      normalized.includes('high') ||
      normalized.includes('certain') ||
      normalized.includes('clear')
    ) {
      return 'high'
    }

    if (normalized.includes('low') || normalized.includes('uncertain')) {
      return 'low'
    }
  }

  const numericValue = toNumber(value)
  if (numericValue !== null) {
    if (numericValue > 1) {
      if (numericValue >= 80) {
        return 'high'
      }

      if (numericValue <= 45) {
        return 'low'
      }

      return 'medium'
    }

    if (numericValue >= 0.8) {
      return 'high'
    }

    if (numericValue <= 0.45) {
      return 'low'
    }
  }

  return hasPothole ? 'medium' : 'low'
}

function normalizeDepthEstimate(value: unknown, hasPothole: boolean) {
  if (!hasPothole) {
    return 'Not clearly visible'
  }

  const numericValue = toNumber(value)
  if (numericValue !== null && numericValue > 0) {
    return `${Math.max(1, Math.round(numericValue))}cm`
  }

  if (typeof value === 'string' && value.trim()) {
    return value.trim().slice(0, 40)
  }

  return '8cm'
}

function normalizeEstimatedCost(
  value: unknown,
  severity: PotholeAnalysisSeverity,
  hasPothole: boolean,
) {
  if (!hasPothole) {
    return 0
  }

  const parsedCost = parseEstimatedCost(value)
  if (typeof parsedCost === 'number' && Number.isFinite(parsedCost)) {
    return parsedCost
  }

  return suggestedCostBySeverity[severity]
}

function normalizeShortText(value: unknown, fallback: string) {
  if (typeof value !== 'string') {
    return fallback
  }

  const trimmed = value.trim().replace(/\s+/g, ' ')
  return trimmed ? trimmed.slice(0, 220) : fallback
}

function isPotholeAnalysisPayload(
  value: unknown,
): value is PotholeAnalysisPayload {
  if (!value || typeof value !== 'object') {
    return false
  }

  return potholeAnalysisPayloadKeys.some((key) =>
    Reflect.has(value as object, key),
  )
}

function findPotholeAnalysisPayload(
  value: unknown,
): PotholeAnalysisPayload | null {
  if (!value || typeof value !== 'object') {
    return null
  }

  if (isPotholeAnalysisPayload(value)) {
    return value
  }

  for (const nestedKey of ['analysis', 'result', 'data']) {
    const nestedValue = Reflect.get(value, nestedKey)
    if (isPotholeAnalysisPayload(nestedValue)) {
      return nestedValue
    }
  }

  return null
}

function extractJsonObject(text: string) {
  const trimmed = text.trim()

  try {
    return findPotholeAnalysisPayload(JSON.parse(trimmed))
  } catch {
    // Continue to fenced/unwrapped parsing.
  }

  const withoutFence = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  try {
    return findPotholeAnalysisPayload(JSON.parse(withoutFence))
  } catch {
    // Continue to object extraction.
  }

  const objectMatch = withoutFence.match(/\{[\s\S]*\}/)
  if (!objectMatch) {
    return null
  }

  try {
    return findPotholeAnalysisPayload(JSON.parse(objectMatch[0]))
  } catch {
    return null
  }
}

function normalizeAnalysisResult(
  payload: PotholeAnalysisPayload,
  model: string,
): PotholeAnalysisResult {
  const detectedPothole = parseBoolean(payload.hasPothole) ?? false
  const severity = detectedPothole
    ? normalizeSeverity(payload.severity)
    : 'low'
  const size = detectedPothole ? normalizeSize(payload.size) : 'small (5-30cm)'

  return {
    hasPothole: detectedPothole,
    severity,
    size,
    roadType: normalizeRoadType(payload.roadType),
    confidence: normalizeConfidence(payload.confidence, detectedPothole),
    depthEstimate: normalizeDepthEstimate(
      payload.depthEstimateCm ?? payload.depthEstimate,
      detectedPothole,
    ),
    estimatedCost: normalizeEstimatedCost(
      payload.estimatedRepairCostRs ??
        payload.estimatedCostRs ??
        payload.estimatedCost,
      severity,
      detectedPothole,
    ),
    summary: normalizeShortText(
      payload.summary,
      detectedPothole
        ? 'Visible pothole detected in the uploaded road photo.'
        : 'No clear pothole is visible in the uploaded road photo.',
    ),
    evidence: normalizeShortText(
      payload.evidence,
      detectedPothole
        ? 'Broken road surface and a clear depression are visible.'
        : 'The image does not clearly show a pothole or repair-worthy cavity.',
    ),
    model,
  }
}

export async function analyzePotholePhoto(
  photo: File,
): Promise<PotholeAnalysisResult> {
  if (!process.env.GEMINI_API_KEY) {
    throw new PotholeAnalysisError(
      'AI pothole detection is not configured yet. Add GEMINI_API_KEY to enable it.',
      500,
    )
  }

  const prompt = [
    'Analyze this road image for pothole reporting.',
    'Return JSON only with these keys: hasPothole, severity, size, roadType, confidence, depthEstimateCm, estimatedRepairCostRs, summary, evidence.',
    'Rules:',
    '- Set hasPothole to true only when a pothole or clear road-surface cavity is visible.',
    '- If the image is blurry, blocked, or does not clearly show a pothole, set hasPothole to false.',
    '- severity must be one of: low, medium, high, critical.',
    '- size must be one of: small, medium, large.',
    '- roadType must be one of: main road, residential road, service road, highway.',
    '- confidence must be one of: low, medium, high.',
    '- depthEstimateCm and estimatedRepairCostRs should be numbers when visible, otherwise null.',
    '- Keep summary and evidence concise and based only on visible clues.',
  ].join('\n')

  let geminiResponse: Response

  try {
    geminiResponse = await fetch(buildGeminiUrl(DEFAULT_POTHOLE_MODEL), {
      method: 'POST',
      headers: {
        'x-goog-api-key': process.env.GEMINI_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: prompt,
              },
              {
                inline_data: {
                  mime_type: photo.type || 'image/jpeg',
                  data: Buffer.from(await photo.arrayBuffer()).toString(
                    'base64',
                  ),
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          // Disable thinking so short structured JSON replies are not truncated.
          thinkingConfig: {
            thinkingBudget: POTHOLE_THINKING_BUDGET,
          },
          maxOutputTokens: POTHOLE_RESPONSE_MAX_OUTPUT_TOKENS,
          responseMimeType: 'application/json',
          responseSchema: POTHOLE_RESPONSE_SCHEMA,
        },
      }),
    })
  } catch {
    throw new PotholeAnalysisError(
      'The pothole detector could not reach Gemini right now. Please try again in a moment.',
      502,
    )
  }

  const payload = (await geminiResponse.json().catch(() => null)) as unknown

  if (!geminiResponse.ok) {
    throw new PotholeAnalysisError(
      extractErrorMessage(payload) ||
        'Gemini returned an unexpected error for pothole analysis.',
      geminiResponse.status,
    )
  }

  const reply = extractReply(payload)
  if (!reply) {
    const blockReason = extractPromptFeedback(payload)
    throw new PotholeAnalysisError(
      blockReason
        ? `Gemini blocked the pothole analysis request: ${blockReason}.`
        : 'The pothole detector returned an empty response.',
      502,
    )
  }

  const parsedReply = extractJsonObject(reply)
  if (!parsedReply) {
    const finishReason = extractFinishReason(payload)

    console.warn('Unreadable pothole analysis response:', {
      model: DEFAULT_POTHOLE_MODEL,
      finishReason,
      reply: reply.slice(0, 500),
    })

    throw new PotholeAnalysisError(
      finishReason === 'MAX_TOKENS'
        ? 'The pothole detector response was cut off before it finished. Please try again.'
        : 'The pothole detector returned an unreadable response.',
      502,
    )
  }

  return normalizeAnalysisResult(parsedReply, DEFAULT_POTHOLE_MODEL)
}
