import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUserFromRequest } from '@/lib/atlas/auth'
import {
  createComplaint,
  createPotholeDocument,
  createPotholeUpdate,
} from '@/lib/atlas/database'
import {
  buildPotholeDescription,
  buildPotholeTitle,
  buildTrackingId,
  normalizePotholeRecord,
  normalizePotholeSeverity,
  parseEstimatedCost,
} from '@/lib/potholes'
import {
  areReportNotificationsConfigured,
  resolveReportNotificationRecipient,
  sendReportCreatedNotification,
} from '@/lib/report-notifications'

export const runtime = 'nodejs'

const MAX_STORED_PHOTO_SIZE_BYTES = 10 * 1024 * 1024

function parseDepthValue(value?: string) {
  if (!value) {
    return null
  }

  const match = value.match(/[\d.]+/)
  if (!match) {
    return null
  }

  const parsed = Number.parseFloat(match[0])
  return Number.isFinite(parsed) ? parsed : null
}

function parseConfidenceValue(value?: string) {
  if (!value) {
    return null
  }

  switch (value.trim().toLowerCase()) {
    case 'low':
      return 0.4
    case 'medium':
      return 0.7
    case 'high':
      return 0.9
    default:
      return null
  }
}

function parseBooleanValue(value?: string) {
  if (!value) {
    return null
  }

  const normalized = value.trim().toLowerCase()

  if (normalized === 'true') {
    return true
  }

  if (normalized === 'false') {
    return false
  }

  return null
}

async function fileToDataUrl(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer())
  return `data:${file.type || 'image/jpeg'};base64,${buffer.toString('base64')}`
}

export async function POST(request: NextRequest) {
  try {
    const authenticatedUser = await getAuthenticatedUserFromRequest(request)
    const formData = await request.formData()

    const latitude = formData.get('latitude')?.toString()
    const longitude = formData.get('longitude')?.toString()
    const reporterName = formData.get('reporterName')?.toString()
    const reporterEmail = formData.get('reporterEmail')?.toString()
    const severity = formData.get('severity')?.toString()
    const size = formData.get('size')?.toString()
    const roadType = formData.get('roadType')?.toString()
    const depth =
      formData.get('depth')?.toString() ||
      formData.get('depthEstimate')?.toString()
    const confidence = formData.get('confidence')?.toString()
    const complaintText = formData.get('complaintText')?.toString()
    const estimatedCost =
      formData.get('estimatedCost')?.toString() ||
      formData.get('estimatedRepairCost')?.toString()
    const hasPothole = parseBooleanValue(
      formData.get('hasPothole')?.toString(),
    )
    const analysisSummary = formData.get('analysisSummary')?.toString()
    const analysisEvidence = formData.get('analysisEvidence')?.toString()
    const analysisModel = formData.get('analysisModel')?.toString()
    const photo = formData.get('photo')
    const notificationRecipient =
      await resolveReportNotificationRecipient({
        reporter_email: reporterEmail,
        reporter_name: reporterName || authenticatedUser?.full_name,
        user_id: authenticatedUser?.id,
      })

    if (!latitude || !longitude || !severity || !complaintText) {
      return NextResponse.json(
        { error: 'Missing required fields for the pothole report.' },
        { status: 400 },
      )
    }

    if (!notificationRecipient) {
      return NextResponse.json(
        {
          error:
            'A valid email address is required so we can send report updates.',
        },
        { status: 400 },
      )
    }

    const numericLatitude = Number.parseFloat(latitude)
    const numericLongitude = Number.parseFloat(longitude)

    if (
      !Number.isFinite(numericLatitude) ||
      !Number.isFinite(numericLongitude)
    ) {
      return NextResponse.json(
        { error: 'Latitude and longitude must be valid numbers.' },
        { status: 400 },
      )
    }

    const normalizedSeverity = normalizePotholeSeverity(severity)
    const parsedEstimatedCost = parseEstimatedCost(estimatedCost)
    const trackingId = buildTrackingId()
    const title = buildPotholeTitle({
      severity: normalizedSeverity,
      roadType,
    })
    const description = buildPotholeDescription({
      severity: normalizedSeverity,
      pothole_size: size,
      roadType,
      complaint_text: complaintText,
    })

    let photoUrl: string | null = null
    if (photo instanceof File && photo.size > 0) {
      if (!photo.type.startsWith('image/')) {
        return NextResponse.json(
          { error: 'Only image uploads are supported for pothole reports.' },
          { status: 400 },
        )
      }

      if (photo.size > MAX_STORED_PHOTO_SIZE_BYTES) {
        return NextResponse.json(
          {
            error:
              'The uploaded image is too large to store with this Atlas-backed report. Please use an image under 10 MB.',
          },
          { status: 400 },
        )
      }

      photoUrl = await fileToDataUrl(photo)
    }

    const pothole = await createPotholeDocument({
      title,
      description,
      latitude: numericLatitude,
      longitude: numericLongitude,
      severity: normalizedSeverity,
      image_url: photoUrl,
      image_before_repair_url: photoUrl,
      user_id: authenticatedUser?.id,
      ai_depth: parseDepthValue(depth),
      ai_road_type: roadType,
      ai_confidence: parseConfidenceValue(confidence),
      ai_result_json: {
        hasPothole,
        size,
        roadType,
        depthEstimate: depth,
        confidence,
        estimatedCost: parsedEstimatedCost,
        summary: analysisSummary,
        evidence: analysisEvidence,
        model: analysisModel,
        source: analysisModel ? 'public-report-form-ai' : 'public-report-form',
      },
      complaint_text: complaintText,
      ticket_id: trackingId,
      estimated_cost: parsedEstimatedCost,
      road_type: roadType,
      pothole_size: size,
      depth_estimate: depth,
      confidence_level: confidence,
      cost_estimate: parsedEstimatedCost,
      complaint_status: 'reported',
      complaint_id: trackingId,
      ghmc_notified: false,
      reporter_name:
        reporterName?.trim() || authenticatedUser?.full_name || null,
      reporter_email: notificationRecipient.email,
      status: 'reported',
      is_public_submission: true,
    })
    const storedPothole = pothole as Record<string, unknown> & {
      complaint_id?: string
      id: string
      ticket_id?: string
    }

    const responseTrackingId =
      storedPothole.ticket_id ||
      storedPothole.complaint_id ||
      storedPothole.id ||
      trackingId
    const normalizedPothole = normalizePotholeRecord({
      ...storedPothole,
      complaint_id: storedPothole.complaint_id || trackingId,
      ticket_id: storedPothole.ticket_id || trackingId,
    })

    const sideEffects = await Promise.allSettled([
      createComplaint({
        pothole_id: storedPothole.id,
        complaint_id: trackingId,
        complaint_text: complaintText,
        ghmc_notified: false,
        status: 'reported',
      }),
      createPotholeUpdate({
        pothole_id: storedPothole.id,
        status: 'reported',
        notes: 'Public report submitted successfully.',
      }),
      sendReportCreatedNotification({
        recipient: notificationRecipient,
        details: {
          appBaseUrl: request.nextUrl.origin,
          description: normalizedPothole.description,
          latitude: normalizedPothole.latitude,
          longitude: normalizedPothole.longitude,
          roadType: normalizedPothole.road_type,
          severity: normalizedPothole.severity,
          title: normalizedPothole.title,
          trackingId: responseTrackingId,
        },
      }),
    ])

    for (const result of sideEffects) {
      if (result.status === 'rejected') {
        console.error('Public report side effect failed:', result.reason)
      }
    }

    return NextResponse.json({
      success: true,
      id: responseTrackingId,
      notificationEmail: notificationRecipient.email,
      notificationsEnabled: areReportNotificationsConfigured(),
      potholeId: storedPothole.id,
      message: 'Pothole report submitted successfully',
      pothole: normalizedPothole,
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    )
  }
}
