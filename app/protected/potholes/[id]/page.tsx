'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'

interface Pothole {
  id: string
  latitude: number
  longitude: number
  severity: string
  severity_label?: string
  description: string
  status: string
  status_label?: string
  created_at: string
  image_url?: string
  priority_score: number
}

interface Update {
  id: string
  status: string
  update_text: string
  created_at: string
}

export default function PotholeDetail() {
  const params = useParams()
  const router = useRouter()
  const potholeId = params.id as string

  const [pothole, setPothole] = useState<Pothole | null>(null)
  const [updates, setUpdates] = useState<Update[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [newStatus, setNewStatus] = useState('')
  const [updateText, setUpdateText] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [potholeRes, updatesRes] = await Promise.all([
          fetch(`/api/potholes/${potholeId}`),
          fetch(`/api/potholes/${potholeId}/updates`),
        ])

        if (!potholeRes.ok) throw new Error('Failed to fetch pothole')

        const potholeData = await potholeRes.json()
        setPothole(potholeData)
        setNewStatus(potholeData.status)

        if (updatesRes.ok) {
          const updatesData = await updatesRes.json()
          setUpdates(updatesData || [])
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load pothole'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [potholeId])

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setUpdating(true)
    setError('')

    try {
      const response = await fetch(
        `/api/potholes/${potholeId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: newStatus,
            updateText,
          }),
        }
      )

      if (!response.ok) throw new Error('Failed to update status')

      const update = await response.json()
      setUpdates((prev) => [update, ...prev])
      setUpdateText('')

      // Refresh pothole data
      const potholeRes = await fetch(`/api/potholes/${potholeId}`)
      const newPothole = await potholeRes.json()
      setPothole(newPothole)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to update status'
      )
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Spinner />
      </div>
    )
  }

  if (!pothole) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground mb-4">
          Pothole not found
        </p>
        <Button onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    )
  }

  const severityColor =
    pothole.severity === 'critical'
      ? 'bg-red-100 text-red-800'
      : pothole.severity === 'high'
        ? 'bg-orange-100 text-orange-800'
        : pothole.severity === 'medium'
          ? 'bg-yellow-100 text-yellow-800'
          : 'bg-blue-100 text-blue-800'

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <h1 className="text-3xl font-bold">Pothole Details</h1>
        <Button
          variant="outline"
          onClick={() => router.back()}
        >
          Back
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <Card className="lg:col-span-2 p-6">
          <div className="space-y-4">
            <div className="flex justify-between items-start gap-4">
              <div>
                <h2 className="text-2xl font-bold mb-2">
                  {pothole.description}
                </h2>
                <div className="flex gap-2 flex-wrap">
                  <Badge className={severityColor}>
                    {pothole.severity_label || pothole.severity}
                  </Badge>
                  <Badge variant="outline">
                    {pothole.status_label || pothole.status}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-y">
              <div>
                <p className="text-sm text-muted-foreground">
                  Priority Score
                </p>
                <p className="text-xl font-semibold">
                  {pothole.priority_score}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Status
                </p>
                <p className="text-xl font-semibold capitalize">
                  {pothole.status_label || pothole.status}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Latitude
                </p>
                <p className="text-lg font-mono">
                  {pothole.latitude.toFixed(4)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Longitude
                </p>
                <p className="text-lg font-mono">
                  {pothole.longitude.toFixed(4)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Reported
              </p>
              <p>
                {new Date(pothole.created_at).toLocaleString()}
              </p>
            </div>

            {pothole.image_url && (
              <div className="pt-4">
                <p className="text-sm text-muted-foreground mb-2">
                  Image
                </p>
                <img
                  src={pothole.image_url}
                  alt="Pothole"
                  className="rounded-lg max-h-96 w-full object-cover"
                />
              </div>
            )}
          </div>
        </Card>

        {/* Status Update */}
        <Card className="p-6 h-fit">
          <h3 className="text-lg font-bold mb-4">Update Status</h3>
          <form onSubmit={handleStatusUpdate} className="space-y-4">
            <FieldGroup>
              <FieldLabel>New Status</FieldLabel>
              <Select
                value={newStatus}
                onValueChange={setNewStatus}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reported">
                    Reported
                  </SelectItem>
                  <SelectItem value="acknowledged">
                    Acknowledged
                  </SelectItem>
                  <SelectItem value="in_progress">
                    In Progress
                  </SelectItem>
                  <SelectItem value="resolved">
                    Resolved
                  </SelectItem>
                </SelectContent>
              </Select>
            </FieldGroup>

            <FieldGroup>
              <FieldLabel>Update Note</FieldLabel>
              <Textarea
                value={updateText}
                onChange={(e) => setUpdateText(e.target.value)}
                placeholder="Add a note about this status update..."
                className="min-h-24"
                required
              />
            </FieldGroup>

            <Button
              type="submit"
              className="w-full"
              disabled={updating}
            >
              {updating ? 'Updating...' : 'Update Status'}
            </Button>
          </form>
        </Card>
      </div>

      {/* Updates History */}
      <Card className="p-6">
        <h3 className="text-lg font-bold mb-4">Update History</h3>
        {updates.length > 0 ? (
          <div className="space-y-4">
            {updates.map((update) => (
              <div
                key={update.id}
                className="border-l-4 border-blue-500 pl-4 py-2"
              >
                <div className="flex justify-between items-start mb-1">
                  <Badge variant="secondary">
                    {update.status}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {new Date(
                      update.created_at
                    ).toLocaleString()}
                  </span>
                </div>
                <p>{update.update_text}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            No updates yet
          </p>
        )}
      </Card>
    </div>
  )
}
