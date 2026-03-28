import { NextRequest, NextResponse } from 'next/server'
import { getAuthorizedAdmin } from '@/lib/admin-auth'
import { createPotholeUpdate, listPotholeUpdates } from '@/lib/atlas/database'
import {
  formatPotholeStatus,
  normalizePotholeStatus,
  normalizePotholeUpdate,
} from '@/lib/potholes'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const data = await listPotholeUpdates(id)

  return NextResponse.json(
    (data ?? []).map((update) =>
      normalizePotholeUpdate(update as Record<string, unknown>),
    ),
  )
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authorizedAdmin = await getAuthorizedAdmin(request)

  if (!authorizedAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json()
  const status = normalizePotholeStatus(body.status)
  const description =
    typeof body.description === 'string' && body.description.trim()
      ? body.description.trim()
      : typeof body.updateText === 'string' && body.updateText.trim()
        ? body.updateText.trim()
        : `Status updated to ${formatPotholeStatus(status)}`

  const data = await createPotholeUpdate({
    pothole_id: id,
    status,
    notes: description,
    assigned_to:
      typeof body.assignedTo === 'string' && body.assignedTo.trim()
        ? body.assignedTo.trim()
        : null,
  })

  return NextResponse.json(
    normalizePotholeUpdate(data as Record<string, unknown>),
    { status: 201 },
  )
}
