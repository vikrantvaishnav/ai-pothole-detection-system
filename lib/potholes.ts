export const potholeStatuses = [
  'reported',
  'acknowledged',
  'in_progress',
  'resolved',
] as const

export const potholeSeverities = [
  'low',
  'medium',
  'high',
  'critical',
] as const

export type PotholeStatus = (typeof potholeStatuses)[number]
export type PotholeSeverity = (typeof potholeSeverities)[number]

export interface PotholeUpdateRecord {
  id: string
  pothole_id?: string
  status: PotholeStatus
  description: string
  notes: string
  update_text: string
  assigned_to?: string | null
  created_at: string
}

export interface PotholeRecord {
  id: string
  user_id?: string | null
  title: string
  description: string
  latitude: number
  longitude: number
  severity: PotholeSeverity
  severity_label: string
  status: PotholeStatus
  status_label: string
  image_url?: string | null
  image_before_repair_url?: string | null
  image_after_repair_url?: string | null
  after_repair_photo_url?: string | null
  photo_url?: string | null
  priority_score: number
  size: string
  road_type: string
  depth: string
  confidence: string
  estimated_cost: number | null
  cost_estimate: number | null
  complaint_text: string
  complaint_id?: string | null
  ticket_id?: string | null
  complaint_status?: string | null
  ghmc_notified: boolean
  is_public_submission: boolean
  repair_verified: boolean
  fixed_at?: string | null
  created_at: string
  updated_at?: string | null
  reporter_name?: string | null
  reporter_email?: string | null
  reporter_phone?: string | null
  updates?: PotholeUpdateRecord[]
}

const potholeStatusAliases: Record<PotholeStatus, string[]> = {
  reported: ['reported', 'active', 'submitted'],
  acknowledged: ['acknowledged', 'assigned'],
  in_progress: ['in_progress', 'in-progress'],
  resolved: ['resolved', 'fixed'],
}

const potholeSeverityAliases: Record<PotholeSeverity, string[]> = {
  low: ['low'],
  medium: ['medium'],
  high: ['high'],
  critical: ['critical'],
}

export const openPotholeStatusAliases = [
  ...potholeStatusAliases.reported,
  ...potholeStatusAliases.acknowledged,
  ...potholeStatusAliases.in_progress,
]

export const resolvedPotholeStatusAliases = [
  ...potholeStatusAliases.resolved,
]

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }

  return null
}

function formatNumericLabel(value: unknown, suffix: string) {
  const numericValue = toNumber(value)
  if (numericValue === null) {
    return null
  }

  return `${numericValue}${suffix}`
}

function normalizeConfidence(value: unknown) {
  if (isNonEmptyString(value)) {
    return value.trim()
  }

  const numericValue = toNumber(value)
  if (numericValue === null) {
    return 'unknown'
  }

  if (numericValue <= 1) {
    return `${Math.round(numericValue * 100)}%`
  }

  return `${Math.round(numericValue)}%`
}

function toTime(value: string | null | undefined) {
  if (!value) {
    return 0
  }

  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? timestamp : 0
}

export function formatPotholeStatus(status: PotholeStatus): string {
  switch (status) {
    case 'reported':
      return 'Reported'
    case 'acknowledged':
      return 'Acknowledged'
    case 'in_progress':
      return 'In Progress'
    case 'resolved':
      return 'Resolved'
  }
}

export function formatPotholeSeverity(severity: PotholeSeverity): string {
  return severity.toUpperCase()
}

export function normalizePotholeStatus(status: unknown): PotholeStatus {
  if (!isNonEmptyString(status)) {
    return 'reported'
  }

  const normalized = status
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')

  switch (normalized) {
    case 'active':
    case 'submitted':
    case 'reported':
      return 'reported'
    case 'assigned':
    case 'acknowledged':
      return 'acknowledged'
    case 'in_progress':
      return 'in_progress'
    case 'fixed':
    case 'resolved':
      return 'resolved'
    default:
      return 'reported'
  }
}

export function normalizePotholeSeverity(
  severity: unknown,
): PotholeSeverity {
  if (!isNonEmptyString(severity)) {
    return 'medium'
  }

  const normalized = severity.trim().toLowerCase()

  switch (normalized) {
    case 'low':
      return 'low'
    case 'medium':
      return 'medium'
    case 'high':
      return 'high'
    case 'critical':
      return 'critical'
    default:
      return 'medium'
  }
}

export function getPotholeStatusAliases(status?: string | null): string[] {
  if (!status) {
    return []
  }

  return potholeStatusAliases[normalizePotholeStatus(status)]
}

export function getPotholeSeverityAliases(
  severity?: string | null,
): string[] {
  if (!severity) {
    return []
  }

  return potholeSeverityAliases[normalizePotholeSeverity(severity)]
}

export function parseEstimatedCost(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (!isNonEmptyString(value)) {
    return null
  }

  const matches = value.match(/\d[\d,]*/g)
  if (!matches?.length) {
    return null
  }

  const amounts = matches
    .map((amount) => Number.parseInt(amount.replace(/,/g, ''), 10))
    .filter((amount) => Number.isFinite(amount))

  if (!amounts.length) {
    return null
  }

  return Math.round(
    amounts.reduce((total, amount) => total + amount, 0) / amounts.length,
  )
}

export function getPriorityScore(
  severity: PotholeSeverity,
  providedPriority?: unknown,
): number {
  const explicitPriority = toNumber(providedPriority)
  if (explicitPriority !== null) {
    return explicitPriority
  }

  switch (severity) {
    case 'critical':
      return 150
    case 'high':
      return 100
    case 'medium':
      return 60
    case 'low':
      return 25
  }
}

export function buildTrackingId(prefix = 'PHC') {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const randomPart = Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, 'X')
    .padEnd(6, '0')

  return `${prefix}-${datePart}-${randomPart}`
}

export function buildPotholeTitle(input: {
  title?: unknown
  severity?: unknown
  road_type?: unknown
  roadType?: unknown
}) {
  if (isNonEmptyString(input.title)) {
    return input.title.trim()
  }

  const severityLabel = formatPotholeSeverity(
    normalizePotholeSeverity(input.severity),
  )
  const roadType =
    (isNonEmptyString(input.road_type) && input.road_type.trim()) ||
    (isNonEmptyString(input.roadType) && input.roadType.trim()) ||
    'road'

  return `${severityLabel} pothole on ${roadType}`
}

export function buildPotholeDescription(input: {
  description?: unknown
  severity?: unknown
  size?: unknown
  pothole_size?: unknown
  road_type?: unknown
  roadType?: unknown
  complaint_text?: unknown
}) {
  if (isNonEmptyString(input.description)) {
    return input.description.trim()
  }

  const severityLabel = formatPotholeSeverity(
    normalizePotholeSeverity(input.severity),
  )
  const size =
    (isNonEmptyString(input.pothole_size) && input.pothole_size.trim()) ||
    (isNonEmptyString(input.size) && input.size.trim()) ||
    'unspecified size'
  const roadType =
    (isNonEmptyString(input.road_type) && input.road_type.trim()) ||
    (isNonEmptyString(input.roadType) && input.roadType.trim()) ||
    'road'

  if (isNonEmptyString(input.complaint_text)) {
    return (
      input.complaint_text
        .split('\n')
        .find((line) => line.trim().length > 0)
        ?.trim() || `${severityLabel} pothole on ${roadType}`
    )
  }

  return `${severityLabel} pothole on ${roadType} (${size})`
}

export function normalizePotholeUpdate(
  update: Record<string, unknown>,
): PotholeUpdateRecord {
  const status = normalizePotholeStatus(update.status)
  const description =
    (isNonEmptyString(update.notes) && update.notes.trim()) ||
    (isNonEmptyString(update.update_text) && update.update_text.trim()) ||
    (isNonEmptyString(update.description) && update.description.trim()) ||
    `Status updated to ${formatPotholeStatus(status)}`

  return {
    id: String(update.id ?? ''),
    pothole_id: isNonEmptyString(update.pothole_id)
      ? update.pothole_id
      : undefined,
    status,
    description,
    notes: description,
    update_text: description,
    assigned_to: isNonEmptyString(update.assigned_to)
      ? update.assigned_to
      : null,
    created_at: isNonEmptyString(update.created_at)
      ? update.created_at
      : new Date().toISOString(),
  }
}

export function normalizePotholeRecord(
  pothole: Record<string, unknown>,
): PotholeRecord {
  const severity = normalizePotholeSeverity(pothole.severity)
  const status = normalizePotholeStatus(pothole.status)
  const imageUrl =
    (isNonEmptyString(pothole.image_url) && pothole.image_url.trim()) ||
    (isNonEmptyString(pothole.photo_url) && pothole.photo_url.trim()) ||
    (isNonEmptyString(pothole.image_before_repair_url) &&
      pothole.image_before_repair_url.trim()) ||
    (isNonEmptyString(pothole.after_repair_photo_url) &&
      pothole.after_repair_photo_url.trim()) ||
    null

  const estimatedCost =
    parseEstimatedCost(pothole.estimated_cost) ??
    parseEstimatedCost(pothole.cost_estimate) ??
    parseEstimatedCost(pothole.estimatedCost) ??
    parseEstimatedCost(pothole.estimatedRepairCost)

  const updates = Array.isArray(pothole.updates)
    ? pothole.updates.map((update) =>
        normalizePotholeUpdate(update as Record<string, unknown>),
      )
    : undefined

  return {
    id: String(pothole.id ?? ''),
    user_id: isNonEmptyString(pothole.user_id) ? pothole.user_id : null,
    title: buildPotholeTitle(pothole),
    description: buildPotholeDescription(pothole),
    latitude: toNumber(pothole.latitude) ?? 0,
    longitude: toNumber(pothole.longitude) ?? 0,
    severity,
    severity_label: formatPotholeSeverity(severity),
    status,
    status_label: formatPotholeStatus(status),
    image_url: imageUrl,
    image_before_repair_url: isNonEmptyString(pothole.image_before_repair_url)
      ? pothole.image_before_repair_url
      : imageUrl,
    image_after_repair_url: isNonEmptyString(pothole.image_after_repair_url)
      ? pothole.image_after_repair_url
      : null,
    after_repair_photo_url: isNonEmptyString(pothole.after_repair_photo_url)
      ? pothole.after_repair_photo_url
      : null,
    photo_url: imageUrl,
    priority_score: getPriorityScore(severity, pothole.priority_score),
    size:
      (isNonEmptyString(pothole.pothole_size) &&
        pothole.pothole_size.trim()) ||
      (isNonEmptyString(pothole.size) && pothole.size.trim()) ||
      'unspecified size',
    road_type:
      (isNonEmptyString(pothole.road_type) && pothole.road_type.trim()) ||
      (isNonEmptyString(pothole.roadType) && pothole.roadType.trim()) ||
      (isNonEmptyString(pothole.ai_road_type) &&
        pothole.ai_road_type.trim()) ||
      'road',
    depth:
      (isNonEmptyString(pothole.depth_estimate) &&
        pothole.depth_estimate.trim()) ||
      (isNonEmptyString(pothole.depth) && pothole.depth.trim()) ||
      (isNonEmptyString(pothole.depthEstimate) &&
        pothole.depthEstimate.trim()) ||
      formatNumericLabel(pothole.ai_depth, ' cm') ||
      'not provided',
    confidence:
      (isNonEmptyString(pothole.confidence_level) &&
        pothole.confidence_level.trim()) ||
      (isNonEmptyString(pothole.confidence) &&
        pothole.confidence.trim()) ||
      normalizeConfidence(pothole.ai_confidence),
    estimated_cost: estimatedCost,
    cost_estimate:
      parseEstimatedCost(pothole.cost_estimate) ?? estimatedCost,
    complaint_text:
      (isNonEmptyString(pothole.complaint_text) &&
        pothole.complaint_text.trim()) ||
      (isNonEmptyString(pothole.complaintText) &&
        pothole.complaintText.trim()) ||
      '',
    complaint_id: isNonEmptyString(pothole.complaint_id)
      ? pothole.complaint_id
      : null,
    ticket_id: isNonEmptyString(pothole.ticket_id)
      ? pothole.ticket_id
      : null,
    complaint_status: isNonEmptyString(pothole.complaint_status)
      ? pothole.complaint_status
      : null,
    ghmc_notified: Boolean(pothole.ghmc_notified),
    is_public_submission: Boolean(pothole.is_public_submission),
    repair_verified: Boolean(pothole.repair_verified),
    fixed_at: isNonEmptyString(pothole.fixed_at) ? pothole.fixed_at : null,
    created_at: isNonEmptyString(pothole.created_at)
      ? pothole.created_at
      : new Date().toISOString(),
    updated_at: isNonEmptyString(pothole.updated_at)
      ? pothole.updated_at
      : null,
    reporter_name: isNonEmptyString(pothole.reporter_name)
      ? pothole.reporter_name
      : null,
    reporter_email: isNonEmptyString(pothole.reporter_email)
      ? pothole.reporter_email
      : null,
    reporter_phone: isNonEmptyString(pothole.reporter_phone)
      ? pothole.reporter_phone
      : null,
    updates,
  }
}

export function normalizePotholeList(
  potholes: Record<string, unknown>[] | null | undefined,
): PotholeRecord[] {
  return (potholes ?? []).map((pothole) =>
    normalizePotholeRecord(pothole),
  )
}

export function sortPotholesByPriority(potholes: PotholeRecord[]) {
  return [...potholes].sort((left, right) => {
    if (right.priority_score !== left.priority_score) {
      return right.priority_score - left.priority_score
    }

    return toTime(right.created_at) - toTime(left.created_at)
  })
}
