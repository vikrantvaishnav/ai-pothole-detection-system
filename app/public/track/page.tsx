'use client'

import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import { PublicNavbar } from '@/components/public-navbar'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MapPin,
  TrendingUp,
} from 'lucide-react'
import { formatPotholeStatus, type PotholeStatus } from '@/lib/potholes'

interface TrackedPotholeUpdate {
  status: PotholeStatus
  description: string
  created_at: string
}

interface TrackedPothole {
  id: string
  severity: string
  severity_label?: string
  size: string
  status: PotholeStatus
  status_label?: string
  created_at: string
  latitude: number
  longitude: number
  road_type: string
  estimated_cost: number | null
  updates?: TrackedPotholeUpdate[]
}

const statusSteps: PotholeStatus[] = [
  'reported',
  'acknowledged',
  'in_progress',
  'resolved',
]

const statusColors: Record<PotholeStatus, string> = {
  reported: 'bg-red-100 text-red-800',
  acknowledged: 'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
}

const statusIcons: Record<PotholeStatus, ReactNode> = {
  reported: <AlertCircle className="h-5 w-5" />,
  acknowledged: <Clock className="h-5 w-5" />,
  in_progress: <TrendingUp className="h-5 w-5" />,
  resolved: <CheckCircle2 className="h-5 w-5" />,
}

function TrackingPageContent() {
  const searchParams = useSearchParams()
  const initialTrackingId = searchParams.get('trackingId') ?? ''
  const [trackingId, setTrackingId] = useState(initialTrackingId)
  const [pothole, setPothole] = useState<TrackedPothole | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const trackReport = async (id: string) => {
    if (!id.trim()) {
      setError('Please enter a tracking ID.')
      setPothole(null)
      return
    }

    setLoading(true)
    setError('')
    setPothole(null)

    try {
      const response = await fetch(`/api/potholes/${id}`)

      if (!response.ok) {
        if (response.status === 404) {
          setError('Tracking ID not found. Please check it and try again.')
        } else {
          setError('Error retrieving pothole information.')
        }
        return
      }

      const data = await response.json()
      setPothole(data)
    } catch (trackingError) {
      console.error('Tracking error:', trackingError)
      setError('Failed to track pothole. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (initialTrackingId) {
      setTrackingId(initialTrackingId)
      trackReport(initialTrackingId)
    }
  }, [initialTrackingId])

  const handleTrack = async (event: React.FormEvent) => {
    event.preventDefault()
    await trackReport(trackingId)
  }

  const getCurrentStatusIndex = (status: PotholeStatus) => {
    return statusSteps.indexOf(status)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <PublicNavbar currentPage="track" />
      <div className="mx-auto max-w-2xl px-4 py-8">
        <Card className="bg-white p-8">
          <h1 className="mb-2 text-3xl font-bold">Track Your Report</h1>
          <p className="mb-6 text-gray-600">
            Enter your tracking ID to monitor the status of your pothole
            report.
          </p>

          <form onSubmit={handleTrack} className="mb-8 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Tracking ID
              </label>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Enter your tracking ID"
                  value={trackingId}
                  onChange={(event) => {
                    setTrackingId(event.target.value)
                    setError('')
                  }}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {loading ? 'Searching...' : 'Track'}
                </Button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-semibold text-red-800">Error</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}
          </form>

          {pothole && (
            <div className="space-y-6">
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-6">
                <h2 className="mb-4 text-lg font-semibold">Report Status</h2>

                <div className="space-y-4">
                  <div className="flex justify-between gap-2">
                    {statusSteps.map((status, index) => {
                      const isCompleted =
                        getCurrentStatusIndex(pothole.status) >= index
                      const isCurrent = pothole.status === status

                      return (
                        <div
                          key={status}
                          className="flex flex-1 flex-col items-center"
                        >
                          <div
                            className={`mb-2 flex h-12 w-12 items-center justify-center rounded-full border-2 ${
                              isCompleted
                                ? 'border-green-600 bg-green-100 text-green-600'
                                : isCurrent
                                  ? 'border-blue-600 bg-blue-100 text-blue-600'
                                  : 'border-gray-300 bg-gray-100 text-gray-500'
                            }`}
                          >
                            {statusIcons[status]}
                          </div>
                          <span className="text-center text-xs font-semibold text-gray-700">
                            {formatPotholeStatus(status)}
                          </span>
                        </div>
                      )
                    })}
                  </div>

                  <div
                    className={`rounded-lg p-3 text-center ${statusColors[pothole.status]}`}
                  >
                    <p className="font-semibold">
                      {pothole.status_label ||
                        formatPotholeStatus(pothole.status)}
                    </p>
                    <p className="text-sm">
                      Reported on{' '}
                      {new Date(pothole.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              <Card className="border-gray-200 p-6">
                <h3 className="mb-4 text-lg font-semibold">Report Details</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Severity</p>
                    <p className="font-semibold text-gray-900">
                      {pothole.severity_label || pothole.severity}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Size</p>
                    <p className="font-semibold text-gray-900">
                      {pothole.size}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Road Type</p>
                    <p className="font-semibold capitalize text-gray-900">
                      {pothole.road_type}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Est. Repair Cost</p>
                    <p className="font-semibold text-gray-900">
                      {pothole.estimated_cost
                        ? `Rs. ${pothole.estimated_cost}`
                        : 'Pending assessment'}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600">Location</p>
                    <p className="font-semibold text-gray-900">
                      {pothole.latitude.toFixed(4)},{' '}
                      {pothole.longitude.toFixed(4)}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="border-gray-200 p-6">
                <h3 className="mb-4 text-lg font-semibold">Status Updates</h3>

                {pothole.updates && pothole.updates.length > 0 ? (
                  <div className="space-y-4">
                    {pothole.updates.map((update, index) => (
                      <div
                        key={`${update.created_at}-${index}`}
                        className="border-l-4 border-blue-500 pl-4 pb-4"
                      >
                        <div className="mb-1 flex items-center gap-2">
                          <span
                            className={`rounded px-2 py-1 text-xs font-semibold ${statusColors[update.status]}`}
                          >
                            {formatPotholeStatus(update.status)}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(update.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700">
                          {update.description}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">
                    No updates yet. Your report is in the queue.
                  </p>
                )}
              </Card>

              <Card className="border-green-200 bg-green-50 p-6">
                <h3 className="mb-3 text-lg font-semibold">What&apos;s Next?</h3>

                <ul className="space-y-2 text-sm text-green-900">
                  {pothole.status === 'reported' && (
                    <>
                      <li className="flex gap-2">
                        <span className="font-bold">1.</span>
                        <span>Your report has been submitted for review.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-bold">2.</span>
                        <span>Our team will validate the location and severity.</span>
                      </li>
                    </>
                  )}
                  {pothole.status === 'acknowledged' && (
                    <>
                      <li className="flex gap-2">
                        <span className="font-bold">1.</span>
                        <span>The issue has been acknowledged by the team.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-bold">2.</span>
                        <span>Scheduling and field assignment are underway.</span>
                      </li>
                    </>
                  )}
                  {pothole.status === 'in_progress' && (
                    <>
                      <li className="flex gap-2">
                        <span className="font-bold">1.</span>
                        <span>Repair work is currently in progress.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-bold">2.</span>
                        <span>Check back soon for completion updates.</span>
                      </li>
                    </>
                  )}
                  {pothole.status === 'resolved' && (
                    <>
                      <li className="flex gap-2">
                        <span className="font-bold">1.</span>
                        <span>This pothole has been repaired successfully.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="font-bold">2.</span>
                        <span>Thank you for helping improve road safety.</span>
                      </li>
                    </>
                  )}
                </ul>
              </Card>
            </div>
          )}

          {!pothole && !error && trackingId === '' && (
            <div className="py-12 text-center">
              <MapPin className="mx-auto mb-4 h-16 w-16 text-gray-300" />
              <p className="text-lg text-gray-500">
                Enter your tracking ID to see updates.
              </p>
            </div>
          )}
        </Card>
      </div>
    </main>
  )
}

export default function TrackingPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
          <PublicNavbar currentPage="track" />
          <div className="mx-auto max-w-2xl px-4 py-8">
            <Card className="bg-white p-8">
              <p className="text-sm text-slate-500">Loading tracking page...</p>
            </Card>
          </div>
        </main>
      }
    >
      <TrackingPageContent />
    </Suspense>
  )
}
