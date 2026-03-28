import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUserFromRequest } from '@/lib/atlas/auth'
import {
  createComplaint,
  createPotholeDocument,
  createPotholeUpdate,
  listPotholeDocuments,
} from '@/lib/atlas/database'
import {
  buildPotholeDescription,
  buildPotholeTitle,
  buildTrackingId,
  getPotholeSeverityAliases,
  getPotholeStatusAliases,
  normalizePotholeList,
  normalizePotholeRecord,
  normalizePotholeSeverity,
  parseEstimatedCost,
  sortPotholesByPriority,
} from '@/lib/potholes'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const status = searchParams.get('status')
  const severity = searchParams.get('severity')

  const statusAliases = getPotholeStatusAliases(status)
  const severityAliases = getPotholeSeverityAliases(severity)
  const data = await listPotholeDocuments({
    severityAliases,
    statusAliases,
  })

  return NextResponse.json(
    sortPotholesByPriority(normalizePotholeList(data)),
  )
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(request)

  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  const body = await request.json()
  const {
    latitude,
    longitude,
    severity,
    description,
    imageUrl,
    roadType,
    size,
    depth,
    confidence,
    estimatedCost,
    title,
  } = body

  const numericLatitude = Number(latitude)
  const numericLongitude = Number(longitude)

  if (
    !Number.isFinite(numericLatitude) ||
    !Number.isFinite(numericLongitude)
  ) {
    return NextResponse.json(
      { error: 'Latitude and longitude are required numeric values.' },
      { status: 400 },
    )
  }

  const normalizedSeverity = normalizePotholeSeverity(severity)
  const trackingId = buildTrackingId()
  const normalizedTitle = buildPotholeTitle({
    title,
    severity: normalizedSeverity,
    roadType,
  })
  const normalizedDescription = buildPotholeDescription({
    description,
    severity: normalizedSeverity,
    pothole_size: size,
    roadType,
  })
  const normalizedEstimatedCost = parseEstimatedCost(estimatedCost)

  const data = await createPotholeDocument({
    title: normalizedTitle,
    description: normalizedDescription,
    latitude: numericLatitude,
    longitude: numericLongitude,
    severity: normalizedSeverity,
    image_url: imageUrl,
    user_id: user.id,
    status: 'reported',
    road_type: roadType || 'road',
    pothole_size: size || 'unspecified size',
    depth_estimate: depth || 'not provided',
    confidence_level: confidence || 'manual review',
    estimated_cost: normalizedEstimatedCost,
    cost_estimate: normalizedEstimatedCost,
    ticket_id: trackingId,
    complaint_id: trackingId,
    complaint_status: 'reported',
  })

  await Promise.allSettled([
    createPotholeUpdate({
      pothole_id: data.id,
      status: 'reported',
      notes: 'Report created by authenticated user.',
    }),
    createComplaint({
      pothole_id: data.id,
      complaint_id: trackingId,
      complaint_text: normalizedDescription,
      ghmc_notified: false,
      status: 'reported',
    }),
  ])

  return NextResponse.json(
    normalizePotholeRecord(data as Record<string, unknown>),
    { status: 201 },
  )
}
