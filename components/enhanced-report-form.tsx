'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  Sparkles,
  Upload,
} from 'lucide-react'

type Severity = 'low' | 'medium' | 'high' | 'critical'
type SizeOption =
  | 'small (5-30cm)'
  | 'medium (30-100cm)'
  | 'large (100cm+)'
type RoadTypeOption =
  | 'main road'
  | 'residential road'
  | 'service road'
  | 'highway'
type ConfidenceOption = 'low' | 'medium' | 'high'

interface PhotoAnalysisResult {
  hasPothole: boolean
  severity: Severity
  size: SizeOption
  roadType: RoadTypeOption
  confidence: ConfidenceOption
  depthEstimate: string
  estimatedCost: number
  summary: string
  evidence: string
  model: string
}

const priorityBySeverity: Record<Severity, number> = {
  low: 25,
  medium: 60,
  high: 100,
  critical: 150,
}

const suggestedCostBySeverity: Record<Severity, string> = {
  low: '1200',
  medium: '2500',
  high: '4200',
  critical: '6500',
}

const defaultPhotoDetails = {
  severity: 'medium' as Severity,
  size: 'medium (30-100cm)' as SizeOption,
  roadType: 'main road' as RoadTypeOption,
  confidence: 'high' as ConfidenceOption,
  depth: '8cm',
  estimatedCost: suggestedCostBySeverity.medium,
}

const severityBadgeClass: Record<Severity, string> = {
  low: 'bg-blue-100 text-blue-800 border-blue-200',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  critical: 'bg-red-100 text-red-800 border-red-200',
}

function formatSeverityLabel(severity: Severity) {
  return severity.toUpperCase()
}

function buildComplaintText(data: {
  severity: Severity
  size: string
  depth: string
  roadType: string
  latitude: string
  longitude: string
  estimatedCost: string
}) {
  return `Dear Road Maintenance Team,

I would like to report a ${data.severity} severity pothole that needs attention.

Location:
- Latitude: ${data.latitude}
- Longitude: ${data.longitude}
- Road type: ${data.roadType}

Reported issue:
- Estimated size: ${data.size}
- Estimated depth: ${data.depth}
- Suggested repair cost: Rs. ${data.estimatedCost}

This pothole creates a safety risk for vehicles and pedestrians. Please inspect and schedule repairs as soon as possible.

Thank you.`
}

function getAnalysisCardStyles(hasPothole: boolean) {
  return hasPothole
    ? {
        card: 'border-green-200 bg-green-50',
        title: 'text-green-950',
        body: 'text-green-800',
        icon: 'text-green-700',
      }
    : {
        card: 'border-amber-200 bg-amber-50',
        title: 'text-amber-950',
        body: 'text-amber-800',
        icon: 'text-amber-700',
      }
}

export function EnhancedReportForm() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const analysisRequestRef = useRef(0)

  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [analysis, setAnalysis] = useState<PhotoAnalysisResult | null>(null)
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false)
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [reporterName, setReporterName] = useState('')
  const [reporterEmail, setReporterEmail] = useState('')
  const [severity, setSeverity] = useState<Severity>(
    defaultPhotoDetails.severity,
  )
  const [size, setSize] = useState<SizeOption>(defaultPhotoDetails.size)
  const [roadType, setRoadType] = useState<RoadTypeOption>(
    defaultPhotoDetails.roadType,
  )
  const [depth, setDepth] = useState(defaultPhotoDetails.depth)
  const [confidence, setConfidence] = useState<ConfidenceOption>(
    defaultPhotoDetails.confidence,
  )
  const [estimatedCost, setEstimatedCost] = useState(
    defaultPhotoDetails.estimatedCost,
  )
  const [complaintText, setComplaintText] = useState('')
  const [trackingId, setTrackingId] = useState('')
  const [notificationEmail, setNotificationEmail] = useState('')
  const [notificationsEnabled, setNotificationsEnabled] = useState<
    boolean | null
  >(null)
  const [submitting, setSubmitting] = useState(false)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview)
      }
    }
  }, [photoPreview])

  const priorityScore = priorityBySeverity[severity]
  const analysisStyles = analysis
    ? getAnalysisCardStyles(analysis.hasPothole)
    : null

  const applyAnalysisToForm = (nextAnalysis: PhotoAnalysisResult) => {
    setSeverity(nextAnalysis.severity)
    setSize(nextAnalysis.size)
    setRoadType(nextAnalysis.roadType)
    setConfidence(nextAnalysis.confidence)
    setDepth(nextAnalysis.depthEstimate)
    setEstimatedCost(String(nextAnalysis.estimatedCost))
  }

  const resetPhotoDerivedFields = () => {
    setSeverity(defaultPhotoDetails.severity)
    setSize(defaultPhotoDetails.size)
    setRoadType(defaultPhotoDetails.roadType)
    setConfidence(defaultPhotoDetails.confidence)
    setDepth(defaultPhotoDetails.depth)
    setEstimatedCost(defaultPhotoDetails.estimatedCost)
  }

  const analyzePhoto = async (nextPhoto: File) => {
    const requestId = analysisRequestRef.current + 1
    analysisRequestRef.current = requestId
    setAnalyzingPhoto(true)
    setAnalysis(null)
    setAnalysisError('')
    setError('')

    const analysisFormData = new FormData()
    analysisFormData.append('photo', nextPhoto)

    try {
      const response = await fetch('/api/public/analyze-pothole', {
        method: 'POST',
        cache: 'no-store',
        body: analysisFormData,
      })

      const payload = (await response
        .json()
        .catch(() => null)) as
        | {
            analysis?: PhotoAnalysisResult
            error?: string
          }
        | null

      if (!response.ok) {
        throw new Error(
          payload?.error || 'Failed to analyze the uploaded road photo.',
        )
      }

      if (!payload?.analysis) {
        throw new Error(
          'The pothole detector returned incomplete details for this photo.',
        )
      }

      if (requestId !== analysisRequestRef.current) {
        return
      }

      setAnalysis(payload.analysis)
      setAnalysisError('')
      applyAnalysisToForm(payload.analysis)
    } catch (analysisError) {
      if (requestId !== analysisRequestRef.current) {
        return
      }

      const message =
        analysisError instanceof Error
          ? analysisError.message
          : 'Failed to analyze the uploaded road photo.'

      setAnalysisError(message)
      setError(message)
    } finally {
      if (requestId === analysisRequestRef.current) {
        setAnalyzingPhoto(false)
      }
    }
  }

  const handlePhotoChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const nextPhoto = event.target.files?.[0]
    if (!nextPhoto) {
      return
    }

    if (!nextPhoto.type.startsWith('image/')) {
      setError('Please upload a valid image file.')
      return
    }

    setPhoto(nextPhoto)
    setPhotoPreview(URL.createObjectURL(nextPhoto))
    setAnalysis(null)
    setAnalysisError('')
    resetPhotoDerivedFields()
    setComplaintText('')
    setError('')
    void analyzePhoto(nextPhoto)
  }

  const handleSeverityChange = (nextSeverity: Severity) => {
    setSeverity(nextSeverity)
    if (!estimatedCost.trim()) {
      setEstimatedCost(suggestedCostBySeverity[nextSeverity])
    }
  }

  const handleGetGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser.')
      return
    }

    setGpsLoading(true)
    setError('')

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6))
        setLongitude(position.coords.longitude.toFixed(6))
        setGpsLoading(false)
      },
      (gpsError) => {
        setError(`Unable to get GPS location: ${gpsError.message}`)
        setGpsLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      },
    )
  }

  const handleGenerateComplaint = () => {
    if (!latitude || !longitude) {
      setError('Add the pothole location before generating the complaint.')
      return
    }

    setComplaintText(
      buildComplaintText({
        severity,
        size,
        depth,
        roadType,
        latitude,
        longitude,
        estimatedCost,
      }),
    )
    setError('')
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!photo) {
      setError('Upload a pothole photo before submitting.')
      return
    }

    if (!latitude || !longitude) {
      setError('Capture the pothole location before submitting.')
      return
    }

    if (!reporterEmail.trim()) {
      setError('Enter an email address so we can send report updates.')
      return
    }

    if (!complaintText.trim()) {
      setError('Generate or write the complaint text before submitting.')
      return
    }

    setSubmitting(true)
    setError('')

    const submitFormData = new FormData()
    submitFormData.append('photo', photo)
    submitFormData.append('latitude', latitude)
    submitFormData.append('longitude', longitude)
    submitFormData.append('reporterName', reporterName.trim())
    submitFormData.append('reporterEmail', reporterEmail.trim())
    submitFormData.append('severity', severity)
    submitFormData.append('size', size)
    submitFormData.append('roadType', roadType)
    submitFormData.append('depth', depth)
    submitFormData.append('confidence', confidence)
    submitFormData.append('complaintText', complaintText)
    submitFormData.append('estimatedCost', estimatedCost)

    if (analysis) {
      submitFormData.append('hasPothole', String(analysis.hasPothole))
      submitFormData.append('analysisSummary', analysis.summary)
      submitFormData.append('analysisEvidence', analysis.evidence)
      submitFormData.append('analysisModel', analysis.model)
    }

    try {
      const response = await fetch('/api/public/submit-pothole', {
        method: 'POST',
        body: submitFormData,
      })

      const payload = await response.json()

      if (!response.ok) {
        throw new Error(payload.error || 'Failed to submit pothole report.')
      }

      setNotificationEmail(
        payload.notificationEmail || reporterEmail.trim(),
      )
      setNotificationsEnabled(payload.notificationsEnabled !== false)
      setTrackingId(payload.id)
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Failed to submit pothole report.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (trackingId) {
    return (
      <div className="mx-auto max-w-3xl px-6">
        <Card className="border-green-200 bg-green-50 p-8">
          <div className="mb-6 flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-green-700" />
            <div>
              <h1 className="text-2xl font-bold text-green-950">
                Report submitted
              </h1>
              <p className="text-sm text-green-800">
                Your pothole report has been saved successfully.
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-xl border border-green-200 bg-white p-5">
            <p className="text-sm font-semibold text-green-700">
              Tracking ID
            </p>
            <p className="mt-2 break-all font-mono text-xl font-bold text-slate-900">
              {trackingId}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Save this ID to track progress and future updates.
            </p>
            {notificationEmail && notificationsEnabled !== false ? (
              <p className="mt-2 text-sm text-slate-600">
                Email updates will be sent to{' '}
                <span className="font-medium text-slate-900">
                  {notificationEmail}
                </span>
                .
              </p>
            ) : notificationEmail ? (
              <p className="mt-2 text-sm text-slate-600">
                This report is saved for tracking, but email delivery is not
                configured on the server yet.
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-white/70 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500">
                Severity
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {formatSeverityLabel(severity)}
              </p>
            </div>
            <div className="rounded-xl border border-white/70 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500">
                Priority Score
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {priorityScore}
              </p>
            </div>
            <div className="rounded-xl border border-white/70 bg-white p-4">
              <p className="text-xs font-semibold text-slate-500">
                Suggested Repair Cost
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                Rs. {estimatedCost}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() =>
                router.push(
                  `/public/track?trackingId=${encodeURIComponent(trackingId)}`,
                )
              }
            >
              Track this report
            </Button>
            <Button variant="outline" onClick={() => router.push('/public')}>
              Back to dashboard
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-6 lg:grid-cols-[1.35fr_0.85fr]">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-950">
            Report a pothole
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Upload a photo, capture the location, review the AI-assisted
            details, and submit a report with a trackable ID.
          </p>
        </div>

        {error && (
          <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                Step 1
              </span>
              <h2 className="text-lg font-semibold text-slate-900">
                Upload pothole photo
              </h2>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="group flex w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-slate-400 hover:bg-slate-100"
            >
              {photoPreview ? (
                <div className="relative h-80 w-full">
                  <Image
                    src={photoPreview}
                    alt="Uploaded pothole"
                    fill
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex min-h-80 flex-col items-center justify-center px-6 text-center">
                  <Camera className="mb-3 h-12 w-12 text-slate-400" />
                  <p className="font-semibold text-slate-900">
                    Click to upload a clear road photo
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    JPG, PNG, or HEIC photos work best.
                  </p>
                </div>
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                {photo ? 'Replace photo' : 'Choose photo'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => photo && void analyzePhoto(photo)}
                disabled={!photo || analyzingPhoto}
              >
                {analyzingPhoto ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing photo
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Reanalyze with AI
                  </>
                )}
              </Button>
            </div>

            {analyzingPhoto && (
              <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <div className="flex items-start gap-3">
                  <Loader2 className="mt-0.5 h-5 w-5 animate-spin text-blue-700" />
                  <div>
                    <p className="font-semibold text-blue-950">
                      AI pothole detection is running
                    </p>
                    <p className="text-sm text-blue-800">
                      We are checking whether the photo shows a pothole and
                      filling the details for Step 3.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {analysis && analysisStyles && (
              <div
                className={`mt-4 rounded-xl border p-4 ${analysisStyles.card}`}
              >
                <div className="flex items-start gap-3">
                  {analysis.hasPothole ? (
                    <CheckCircle2
                      className={`mt-0.5 h-5 w-5 ${analysisStyles.icon}`}
                    />
                  ) : (
                    <AlertTriangle
                      className={`mt-0.5 h-5 w-5 ${analysisStyles.icon}`}
                    />
                  )}
                  <div>
                    <p className={`font-semibold ${analysisStyles.title}`}>
                      {analysis.hasPothole
                        ? 'Pothole detected in the uploaded photo'
                        : 'No clear pothole detected in the uploaded photo'}
                    </p>
                    <p className={`mt-1 text-sm ${analysisStyles.body}`}>
                      {analysis.summary}
                    </p>
                    <p className={`mt-2 text-xs ${analysisStyles.body}`}>
                      {analysis.evidence}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                Step 2
              </span>
              <h2 className="text-lg font-semibold text-slate-900">
                Capture location and contact info
              </h2>
            </div>

            <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-blue-700" />
                  <div>
                    <p className="font-semibold text-blue-950">
                      GPS tagging
                    </p>
                    <p className="text-sm text-blue-800">
                      Capture the exact road position or enter coordinates
                      manually.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGetGPS}
                  disabled={gpsLoading}
                >
                  {gpsLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Getting GPS
                    </>
                  ) : (
                    'Use current location'
                  )}
                </Button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Latitude
                </label>
                <Input
                  type="number"
                  step="0.000001"
                  value={latitude}
                  onChange={(event) => setLatitude(event.target.value)}
                  placeholder="e.g. 17.385044"
                  required
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Longitude
                </label>
                <Input
                  type="number"
                  step="0.000001"
                  value={longitude}
                  onChange={(event) => setLongitude(event.target.value)}
                  placeholder="e.g. 78.486671"
                  required
                />
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-6">
              <div className="mb-4">
                <p className="text-sm font-semibold text-slate-900">
                  Email updates
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  We will send a confirmation when the report is created and
                  another update when it is resolved.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Your name
                  </label>
                  <Input
                    value={reporterName}
                    onChange={(event) => setReporterName(event.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Email for updates
                  </label>
                  <Input
                    type="email"
                    value={reporterEmail}
                    onChange={(event) => setReporterEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                Step 3
              </span>
              <h2 className="text-lg font-semibold text-slate-900">
                Review pothole details
              </h2>
            </div>

            {analysis && analysisStyles ? (
              <div
                className={`mb-4 rounded-xl border p-4 ${analysisStyles.card}`}
              >
                <p className={`text-sm font-semibold ${analysisStyles.title}`}>
                  AI has filled these details from the uploaded photo.
                </p>
                <p className={`mt-1 text-sm ${analysisStyles.body}`}>
                  Review the values below and adjust them if needed before
                  submitting.
                </p>
              </div>
            ) : analysisError ? (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-medium text-amber-900">
                  AI could not fill these details for the latest photo.
                </p>
                <p className="mt-1 text-sm text-amber-800">
                  Review the fields manually or try reanalyzing the image after
                  uploading a clearer road photo.
                </p>
              </div>
            ) : (
              <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-800">
                  Upload a road photo to auto-fill these details with AI.
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  You can still edit the fields manually at any time.
                </p>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Severity
                </label>
                <select
                  value={severity}
                  onChange={(event) =>
                    handleSeverityChange(event.target.value as Severity)
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Size
                </label>
                <select
                  value={size}
                  onChange={(event) =>
                    setSize(event.target.value as SizeOption)
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="small (5-30cm)">small (5-30cm)</option>
                  <option value="medium (30-100cm)">medium (30-100cm)</option>
                  <option value="large (100cm+)">large (100cm+)</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Road type
                </label>
                <select
                  value={roadType}
                  onChange={(event) =>
                    setRoadType(event.target.value as RoadTypeOption)
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="main road">main road</option>
                  <option value="residential road">residential road</option>
                  <option value="service road">service road</option>
                  <option value="highway">highway</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Confidence
                </label>
                <select
                  value={confidence}
                  onChange={(event) =>
                    setConfidence(event.target.value as ConfidenceOption)
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="high">high</option>
                  <option value="medium">medium</option>
                  <option value="low">low</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Depth estimate
                </label>
                <Input
                  value={depth}
                  onChange={(event) => setDepth(event.target.value)}
                  placeholder="e.g. 8cm"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Suggested repair cost (Rs.)
                </label>
                <Input
                  type="number"
                  value={estimatedCost}
                  onChange={(event) => setEstimatedCost(event.target.value)}
                  placeholder="2500"
                />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                  Step 4
                </span>
                <h2 className="text-lg font-semibold text-slate-900">
                  Generate and review complaint text
                </h2>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleGenerateComplaint}
                disabled={analyzingPhoto}
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Generate text
              </Button>
            </div>

            <Textarea
              value={complaintText}
              onChange={(event) => setComplaintText(event.target.value)}
              placeholder="Generate a complaint draft, then edit it if needed."
              className="min-h-48"
            />
          </Card>

          <Button
            type="submit"
            className="h-12 bg-blue-600 text-base font-semibold hover:bg-blue-700"
            disabled={submitting || analyzingPhoto}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting report
              </>
            ) : analyzingPhoto ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Finishing AI analysis
              </>
            ) : (
              'Submit pothole report'
            )}
          </Button>
        </form>
      </div>

      <div className="space-y-6">
        <Card className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Live Summary
          </p>
          <div className="mt-4 space-y-4">
            <div
              className={`inline-flex rounded-full border px-3 py-1 text-sm font-semibold ${severityBadgeClass[severity]}`}
            >
              {formatSeverityLabel(severity)}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Priority score
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {priorityScore}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Suggested repair cost
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  Rs. {estimatedCost || suggestedCostBySeverity[severity]}
                </p>
              </div>
            </div>
            {analysis && analysisStyles && (
              <div className={`rounded-xl border p-4 ${analysisStyles.card}`}>
                <p className={`text-xs font-semibold ${analysisStyles.body}`}>
                  AI verdict
                </p>
                <p className={`mt-1 font-semibold ${analysisStyles.title}`}>
                  {analysis.hasPothole
                    ? 'Pothole detected'
                    : 'No clear pothole found'}
                </p>
                <p className={`mt-2 text-sm ${analysisStyles.body}`}>
                  {analysis.summary}
                </p>
              </div>
            )}
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">
                Location preview
              </p>
              <p className="mt-1 font-medium text-slate-900">
                {latitude && longitude
                  ? `${latitude}, ${longitude}`
                  : 'Waiting for GPS coordinates'}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-slate-900">Tips for better reports</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li>Capture the full pothole and some nearby road surface.</li>
            <li>Use GPS for more reliable routing to repair teams.</li>
            <li>Replace the photo if AI says no clear pothole is visible.</li>
            <li>Review the auto-filled details before submitting.</li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
