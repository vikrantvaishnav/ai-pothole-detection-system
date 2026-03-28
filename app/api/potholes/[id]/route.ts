import { NextRequest, NextResponse } from 'next/server'
import { getAuthorizedAdmin } from '@/lib/admin-auth'
import {
  createPotholeUpdate,
  createTimestamp,
  deleteComplaintsByPotholeId,
  deletePotholeDocumentById,
  deletePotholeUpdatesByPotholeId,
  findComplaintByComplaintId,
  findLatestComplaintByPotholeId,
  findPotholeDocumentByField,
  findPotholeDocumentById,
  listPotholeUpdates,
  updateComplaintsByPotholeId,
  updatePotholeDocumentById,
} from '@/lib/atlas/database'
import {
  formatPotholeStatus,
  normalizePotholeRecord,
  normalizePotholeStatus,
  normalizePotholeUpdate,
} from '@/lib/potholes'
import {
  resolveReportNotificationRecipient,
  sendReportResolvedNotification,
} from '@/lib/report-notifications'

async function findPotholeByLookupId(lookupId: string) {
  let potholeData = await findPotholeDocumentById(lookupId)
  let complaintData: Record<string, unknown> | null = null

  if (!potholeData) {
    potholeData = await findPotholeDocumentByField('ticket_id', lookupId)
  }

  if (!potholeData) {
    potholeData = await findPotholeDocumentByField('complaint_id', lookupId)
  }

  if (!potholeData) {
    complaintData = await findComplaintByComplaintId(lookupId)

    if (typeof complaintData?.pothole_id === 'string') {
      potholeData = await findPotholeDocumentById(complaintData.pothole_id)
    }
  }

  if (!potholeData) {
    return null
  }

  if (!complaintData) {
    complaintData = await findLatestComplaintByPotholeId(String(potholeData.id))
  }

  const updates = await listPotholeUpdates(String(potholeData.id))

  return {
    complaintData,
    potholeData,
    updates,
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: lookupId } = await params
  const result = await findPotholeByLookupId(lookupId)

  if (!result?.potholeData) {
    return NextResponse.json({ error: 'Pothole not found' }, { status: 404 })
  }

  const potholeData = result.potholeData as Record<string, unknown> & {
    complaint_id?: unknown
    complaint_status?: unknown
    ghmc_notified?: unknown
    id: string
  }

  return NextResponse.json(
    normalizePotholeRecord({
      ...potholeData,
      complaint_id:
        potholeData.complaint_id ??
        result.complaintData?.complaint_id ??
        lookupId,
      complaint_status:
        potholeData.complaint_status ??
        result.complaintData?.status ??
        null,
      ghmc_notified:
        potholeData.ghmc_notified ??
        result.complaintData?.ghmc_notified ??
        false,
      updates: result.updates as Record<string, unknown>[],
    }),
  )
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authorizedAdmin = await getAuthorizedAdmin(request)

  if (!authorizedAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const existingPothole = await findPotholeDocumentById(id)

  if (!existingPothole) {
    return NextResponse.json({ error: 'Pothole not found' }, { status: 404 })
  }

  const storedPothole = existingPothole as Record<string, unknown> & {
    id: string
    reporter_email?: unknown
    reporter_name?: unknown
    status?: unknown
    user_id?: unknown
  }

  const body = await request.json()
  const previousStatus = normalizePotholeStatus(storedPothole.status)
  const normalizedStatus = normalizePotholeStatus(body.status)
  const updateText =
    typeof body.updateText === 'string' && body.updateText.trim()
      ? body.updateText.trim()
      : typeof body.description === 'string' && body.description.trim()
        ? body.description.trim()
        : typeof body.notes === 'string' && body.notes.trim()
        ? body.notes.trim()
          : `Status updated to ${formatPotholeStatus(normalizedStatus)}`
  const timestamp = createTimestamp()

  await updatePotholeDocumentById(id, {
    status: normalizedStatus,
    complaint_status: normalizedStatus,
    fixed_at: normalizedStatus === 'resolved' ? timestamp : null,
    updated_at: timestamp,
  })

  const data = await createPotholeUpdate({
    pothole_id: id,
    status: normalizedStatus,
    notes: updateText,
  })

  await updateComplaintsByPotholeId(id, {
    status: normalizedStatus,
    updated_at: timestamp,
  })

  if (
    previousStatus !== 'resolved' &&
    normalizedStatus === 'resolved'
  ) {
    const notificationRecipient =
      await resolveReportNotificationRecipient(storedPothole)

    if (notificationRecipient) {
      const normalizedPothole = normalizePotholeRecord(
        storedPothole,
      )
      const trackingId =
        normalizedPothole.ticket_id ||
        normalizedPothole.complaint_id ||
        normalizedPothole.id

      const notificationResult = await Promise.allSettled([
        sendReportResolvedNotification({
          recipient: notificationRecipient,
          details: {
            appBaseUrl: request.nextUrl.origin,
            severity: normalizedPothole.severity,
            title: normalizedPothole.title,
            trackingId,
            updateText,
          },
        }),
      ])

      for (const result of notificationResult) {
        if (result.status === 'rejected') {
          console.error(
            'Report resolution notification failed:',
            result.reason,
          )
        }
      }
    }
  }

  return NextResponse.json(
    normalizePotholeUpdate(data as Record<string, unknown>),
  )
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authorizedAdmin = await getAuthorizedAdmin(request)

  if (!authorizedAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const existingPothole = await findPotholeDocumentById(id)

  if (!existingPothole) {
    return NextResponse.json({ error: 'Pothole not found' }, { status: 404 })
  }

  await deleteComplaintsByPotholeId(id)
  await deletePotholeUpdatesByPotholeId(id)
  await deletePotholeDocumentById(id)

  return NextResponse.json({ success: true })
}
