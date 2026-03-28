import {
  findUserById,
  normalizeEmail,
} from '@/lib/atlas/database'
import {
  formatPotholeSeverity,
  normalizePotholeSeverity,
} from '@/lib/potholes'

interface NotificationRecipient {
  email: string
  name?: string | null
}

interface ReportNotificationDetails {
  appBaseUrl: string
  description?: string | null
  latitude?: number | null
  longitude?: number | null
  roadType?: string | null
  severity: string
  title: string
  trackingId: string
  updateText?: string | null
}

function readEnv(names: string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim()
    if (value) {
      return value
    }
  }

  return ''
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function normalizeNotificationEmail(value: unknown) {
  if (!isNonEmptyString(value)) {
    return null
  }

  const normalized = normalizeEmail(value)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return null
  }

  return normalized
}

function buildTrackingUrl(appBaseUrl: string, trackingId: string) {
  return new URL(
    `/public/track?trackingId=${encodeURIComponent(trackingId)}`,
    appBaseUrl,
  ).toString()
}

function buildLocationText(
  latitude?: number | null,
  longitude?: number | null,
) {
  if (!isFiniteNumber(latitude) || !isFiniteNumber(longitude)) {
    return null
  }

  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
}

function buildGreeting(recipient: NotificationRecipient) {
  return recipient.name?.trim() ? `Hello ${recipient.name.trim()},` : 'Hello,'
}

export function areReportNotificationsConfigured() {
  const resendApiKey = readEnv(['RESEND_API_KEY'])
  const fromEmail = readEnv([
    'NOTIFICATION_FROM_EMAIL',
    'EMAIL_FROM',
    'RESEND_FROM_EMAIL',
  ])

  return Boolean(resendApiKey && fromEmail)
}

async function sendEmail(input: {
  html: string
  subject: string
  text: string
  to: string
}) {
  const resendApiKey = readEnv(['RESEND_API_KEY'])
  const fromEmail = readEnv([
    'NOTIFICATION_FROM_EMAIL',
    'EMAIL_FROM',
    'RESEND_FROM_EMAIL',
  ])

  if (!resendApiKey || !fromEmail) {
    console.warn(
      'Email notifications skipped because RESEND_API_KEY or NOTIFICATION_FROM_EMAIL is not configured.',
    )
    return false
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      html: input.html,
      subject: input.subject,
      text: input.text,
      to: [input.to],
    }),
  })

  if (!response.ok) {
    const payload = await response.text().catch(() => '')

    throw new Error(
      payload || `Email delivery failed with status ${response.status}.`,
    )
  }

  return true
}

export async function resolveReportNotificationRecipient(input: {
  reporter_email?: unknown
  reporter_name?: unknown
  user_id?: unknown
}) {
  const reporterEmail = normalizeNotificationEmail(input.reporter_email)
  const reporterName = isNonEmptyString(input.reporter_name)
    ? input.reporter_name.trim()
    : null

  if (reporterEmail) {
    return {
      email: reporterEmail,
      name: reporterName,
    } satisfies NotificationRecipient
  }

  if (isNonEmptyString(input.user_id)) {
    const user = await findUserById(input.user_id)

    if (user?.email) {
      return {
        email: user.email,
        name: reporterName ?? user.full_name ?? null,
      } satisfies NotificationRecipient
    }
  }

  return null
}

export async function sendReportCreatedNotification(input: {
  details: ReportNotificationDetails
  recipient: NotificationRecipient
}) {
  const trackingUrl = buildTrackingUrl(
    input.details.appBaseUrl,
    input.details.trackingId,
  )
  const location = buildLocationText(
    input.details.latitude,
    input.details.longitude,
  )
  const severity = formatPotholeSeverity(
    normalizePotholeSeverity(input.details.severity),
  )
  const roadType = input.details.roadType?.trim() || 'Road'
  const greeting = buildGreeting(input.recipient)
  const description =
    input.details.description?.trim() || 'No additional description provided.'

  const text = [
    greeting,
    '',
    `We received your pothole report and created tracking ID ${input.details.trackingId}.`,
    `Title: ${input.details.title}`,
    `Severity: ${severity}`,
    `Road type: ${roadType}`,
    location ? `Location: ${location}` : null,
    `Current status: Reported`,
    `Description: ${description}`,
    '',
    `Track your report: ${trackingUrl}`,
  ]
    .filter(Boolean)
    .join('\n')

  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">
      <p>${escapeHtml(greeting)}</p>
      <p>We received your pothole report and created tracking ID <strong>${escapeHtml(input.details.trackingId)}</strong>.</p>
      <p>
        <strong>Title:</strong> ${escapeHtml(input.details.title)}<br />
        <strong>Severity:</strong> ${escapeHtml(severity)}<br />
        <strong>Road type:</strong> ${escapeHtml(roadType)}<br />
        ${
          location
            ? `<strong>Location:</strong> ${escapeHtml(location)}<br />`
            : ''
        }
        <strong>Current status:</strong> Reported
      </p>
      <p><strong>Description:</strong><br />${escapeHtml(description)}</p>
      <p><a href="${escapeHtml(trackingUrl)}">Track your report online</a></p>
    </div>
  `.trim()

  return sendEmail({
    html,
    subject: `PotholeFix Pro report received: ${input.details.trackingId}`,
    text,
    to: input.recipient.email,
  })
}

export async function sendReportResolvedNotification(input: {
  details: ReportNotificationDetails
  recipient: NotificationRecipient
}) {
  const trackingUrl = buildTrackingUrl(
    input.details.appBaseUrl,
    input.details.trackingId,
  )
  const greeting = buildGreeting(input.recipient)
  const resolutionNote =
    input.details.updateText?.trim() ||
    'The repair team marked your report as resolved.'

  const text = [
    greeting,
    '',
    `Your pothole report ${input.details.trackingId} has been marked as resolved.`,
    `Title: ${input.details.title}`,
    `Latest update: ${resolutionNote}`,
    '',
    `Review the report timeline: ${trackingUrl}`,
  ].join('\n')

  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">
      <p>${escapeHtml(greeting)}</p>
      <p>Your pothole report <strong>${escapeHtml(input.details.trackingId)}</strong> has been marked as <strong>resolved</strong>.</p>
      <p>
        <strong>Title:</strong> ${escapeHtml(input.details.title)}<br />
        <strong>Latest update:</strong> ${escapeHtml(resolutionNote)}
      </p>
      <p><a href="${escapeHtml(trackingUrl)}">Review the report timeline</a></p>
    </div>
  `.trim()

  return sendEmail({
    html,
    subject: `PotholeFix Pro report resolved: ${input.details.trackingId}`,
    text,
    to: input.recipient.email,
  })
}
