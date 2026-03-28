import { buildDashboardStats } from '@/lib/dashboard'
import {
  normalizePotholeList,
  sortPotholesByPriority,
  type PotholeRecord,
} from '@/lib/potholes'

export type ChatbotMessageRole = 'user' | 'assistant'

export interface ChatbotMessage {
  role: ChatbotMessageRole
  content: string
}

interface ChatbotPromptOptions {
  pathname?: string
  statsSummary: string
  recentActivitySummary: string
}

const pageGuidance: Record<string, string> = {
  '/': 'The user is on the landing page. Help them understand what PotholeFix Pro does and where to go next.',
  '/public': 'The user is on the public dashboard. Focus on public reporting, tracking, and the live map experience.',
  '/public/report': 'The user is on the public reporting page. Be ready to explain how to submit a pothole complaint and what details make a report useful.',
  '/public/track': 'The user is on the tracking page. Help them understand report statuses, tracking IDs, and how to follow repair progress.',
  '/auth/login': 'The user is on the login page. Help with sign-in, account access, and the difference between public and authenticated experiences.',
  '/auth/sign-up': 'The user is on the sign-up page. Help them create an account and explain why they might want protected access.',
  '/protected': 'The user is on the protected dashboard. Help with operations views, analytics, maps, and management workflows.',
  '/protected/report': 'The user is on the protected reporting page. Help with detailed reporting fields, severity, and documentation quality.',
  '/protected/map': 'The user is on the protected map page. Help interpret map markers, priorities, and repair activity.',
  '/protected/analytics': 'The user is on the analytics page. Explain totals, open reports, severity trends, and operational patterns.',
  '/protected/potholes': 'The user is viewing the pothole list. Help with statuses, priorities, and how to interpret report details.',
  '/protected/admin': 'The user is on the admin area. Answer workflow questions, but do not claim admin-only actions were completed unless the user did them.',
  '/admin/dashboard': 'The user is on the admin dashboard. Help summarize operational metrics and explain dashboard concepts clearly.',
}

export function sanitizeChatbotMessages(
  messages: ChatbotMessage[],
  limit = 12,
): ChatbotMessage[] {
  return messages
    .filter(
      (message) =>
        (message.role === 'user' || message.role === 'assistant') &&
        typeof message.content === 'string',
    )
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, 2_000),
    }))
    .filter((message) => message.content.length > 0)
    .slice(-limit)
}

export function buildStatsSummary(
  potholes: Record<string, unknown>[] | null | undefined,
) {
  const normalizedPotholes = sortPotholesByPriority(
    normalizePotholeList(potholes),
  )
  const stats = buildDashboardStats(normalizedPotholes)

  return [
    `Current live snapshot: ${stats.totalReports} total reports, ${stats.openReports} open reports, ${stats.resolvedReports} resolved reports.`,
    `${stats.criticalReports} critical reports are currently in the system and ${stats.inProgressReports} are marked in progress.`,
    `${stats.publicSubmissions} reports came through the public submission flow. Average priority score is ${stats.averagePriority}.`,
  ].join(' ')
}

export function buildRecentActivitySummary(
  potholes: Record<string, unknown>[] | null | undefined,
  limit = 3,
) {
  const normalizedPotholes = sortPotholesByPriority(
    normalizePotholeList(potholes),
  )

  if (normalizedPotholes.length === 0) {
    return 'No live pothole reports are available right now.'
  }

  const lines = normalizedPotholes.slice(0, limit).map((pothole, index) =>
    describePotholeForPrompt(pothole, index + 1),
  )

  return `Recent high-priority activity: ${lines.join(' ')}`
}

function describePotholeForPrompt(pothole: PotholeRecord, index: number) {
  return [
    `${index}.`,
    `${pothole.title || 'Untitled pothole'}`,
    `Severity ${pothole.severity_label},`,
    `status ${pothole.status_label},`,
    `priority ${pothole.priority_score}.`,
  ].join(' ')
}

export function buildChatbotInstructions({
  pathname,
  statsSummary,
  recentActivitySummary,
}: ChatbotPromptOptions) {
  const pageHint =
    (pathname && pageGuidance[pathname]) ||
    'The user may be anywhere in the app. Offer clear navigation help when relevant.'

  return [
    'You are PotholeFix Copilot, an in-app AI assistant for the PotholeFix Pro platform.',
    'Your job is to answer questions about reporting potholes, tracking complaints, understanding statuses and severity levels, navigating the platform, and summarizing live dashboard information when it is available.',
    'You may answer broader, harmless general questions too, but stay concise and practical. If a question needs legal, medical, or official government advice, say you can provide general guidance but not professional advice.',
    'Never claim you submitted a report, changed a record, or performed any real-world action. You are only a guide unless the user explicitly says they completed an action themselves.',
    'If live data is unavailable or a fact is uncertain, say so plainly instead of inventing details.',
    'Keep responses short and easy to scan. Prefer a short paragraph or a few flat bullet points when steps are needed.',
    `Current page guidance: ${pageHint}`,
    `Platform context: ${statsSummary}`,
    `Live activity context: ${recentActivitySummary}`,
    'Helpful platform facts: users can report potholes, view maps, track complaint progress, browse analytics, and authenticated users can access protected dashboards. Typical statuses are Reported, Acknowledged, In Progress, and Resolved. Typical severities are Low, Medium, High, and Critical.',
  ].join('\n')
}
