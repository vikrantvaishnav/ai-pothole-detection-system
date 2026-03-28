import {
  normalizePotholeRecord,
  normalizePotholeUpdate,
  type PotholeRecord,
  type PotholeSeverity,
  type PotholeUpdateRecord,
} from '@/lib/potholes'

export type Pothole = PotholeRecord
export type PotholeUpdate = PotholeUpdateRecord

// Fetch all potholes with filters
export async function getAllPotholes(filters?: {
  status?: string
  severity?: string
  bounds?: {
    minLat: number
    maxLat: number
    minLng: number
    maxLng: number
  }
}) {
  const searchParams = new URLSearchParams()
  if (filters?.status) {
    searchParams.set('status', filters.status)
  }
  if (filters?.severity) {
    searchParams.set('severity', filters.severity)
  }

  const response = await fetch(`/api/potholes?${searchParams.toString()}`, {
    cache: 'no-store',
  })
  const data = (await response.json().catch(() => null)) as
    | PotholeRecord[]
    | { error?: string }
    | null

  if (!response.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error || 'Failed to load potholes.',
    )
  }

  return Array.isArray(data) ? data : []
}

// Create a new pothole report
export async function reportPothole(
  latitude: number,
  longitude: number,
  severity: PotholeSeverity,
  description: string,
  imageUrl?: string
) {
  const response = await fetch('/api/potholes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description,
      imageUrl,
      latitude,
      longitude,
      severity,
    }),
  })
  const data = (await response.json().catch(() => null)) as
    | Record<string, unknown>
    | { error?: string }
    | null

  if (!response.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error || 'Failed to report pothole.',
    )
  }

  return normalizePotholeRecord((data ?? {}) as Record<string, unknown>)
}

// Get pothole by ID
export async function getPotholeById(id: string) {
  const response = await fetch(`/api/potholes/${id}`, {
    cache: 'no-store',
  })
  const data = (await response.json().catch(() => null)) as
    | Record<string, unknown>
    | { error?: string }
    | null

  if (!response.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error || 'Failed to load pothole.',
    )
  }

  return normalizePotholeRecord((data ?? {}) as Record<string, unknown>)
}

// Update pothole status
export async function updatePotholeStatus(
  id: string,
  status: string,
  updateText: string
) {
  const response = await fetch(`/api/potholes/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      status,
      updateText,
    }),
  })
  const data = (await response.json().catch(() => null)) as
    | Record<string, unknown>
    | { error?: string }
    | null

  if (!response.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error || 'Failed to update pothole.',
    )
  }

  return normalizePotholeUpdate((data ?? {}) as Record<string, unknown>)
}

// Get updates for a pothole
export async function getPotholeUpdates(potholeId: string) {
  const response = await fetch(`/api/potholes/${potholeId}/updates`, {
    cache: 'no-store',
  })
  const data = (await response.json().catch(() => null)) as
    | Record<string, unknown>[]
    | { error?: string }
    | null

  if (!response.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error || 'Failed to load updates.',
    )
  }

  return Array.isArray(data)
    ? data.map((update) =>
        normalizePotholeUpdate(update as Record<string, unknown>),
      )
    : []
}

// Get top priority potholes
export async function getTopPriorityPotholes(limit = 10) {
  const response = await fetch(`/api/potholes/top-priority?limit=${limit}`, {
    cache: 'no-store',
  })
  const data = (await response.json().catch(() => null)) as
    | PotholeRecord[]
    | { error?: string }
    | null

  if (!response.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error ||
        'Failed to load top priority potholes.',
    )
  }

  return Array.isArray(data) ? data : []
}
