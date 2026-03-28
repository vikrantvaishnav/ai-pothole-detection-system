'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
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
import { Card } from '@/components/ui/card'

interface ReportPotholeFormProps {
  onSuccess?: () => void
}

export function ReportPotholeForm({ onSuccess }: ReportPotholeFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [useCurrentLocation, setUseCurrentLocation] = useState(false)

  const [formData, setFormData] = useState({
    latitude: '',
    longitude: '',
    severity: 'medium' as 'low' | 'medium' | 'high',
    description: '',
    imageUrl: '',
  })

  const handleGetLocation = () => {
    if ('geolocation' in navigator) {
      setLoading(true)
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData((prev) => ({
            ...prev,
            latitude: position.coords.latitude.toString(),
            longitude: position.coords.longitude.toString(),
          }))
          setUseCurrentLocation(true)
          setLoading(false)
        },
        (err) => {
          setError('Failed to get location: ' + err.message)
          setLoading(false)
        }
      )
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const latitude = Number.parseFloat(formData.latitude)
    const longitude = Number.parseFloat(formData.longitude)

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setError('Please enter valid latitude and longitude values.')
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/potholes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          latitude,
          longitude,
          severity: formData.severity,
          description: formData.description,
          imageUrl: formData.imageUrl || undefined,
        }),
      })

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => ({ error: null }))
        throw new Error(
          data?.error || 'Failed to report pothole. Please try again.',
        )
      }

      onSuccess?.()
      router.push('/protected')
      router.refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'An error occurred'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold mb-4">Report a Pothole</h2>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}
        </div>

        <FieldGroup>
          <div className="flex gap-4">
            <div className="flex-1">
              <FieldLabel>Latitude</FieldLabel>
              <Input
                type="number"
                step="0.0001"
                value={formData.latitude}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    latitude: e.target.value,
                  }))
                }
                required
                disabled={loading}
              />
            </div>
            <div className="flex-1">
              <FieldLabel>Longitude</FieldLabel>
              <Input
                type="number"
                step="0.0001"
                value={formData.longitude}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    longitude: e.target.value,
                  }))
                }
                required
                disabled={loading}
              />
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleGetLocation}
            disabled={loading}
            className="mt-2"
          >
            📍 Use Current Location
          </Button>
        </FieldGroup>

        <FieldGroup>
          <FieldLabel>Severity</FieldLabel>
          <Select
            value={formData.severity}
            onValueChange={(value) =>
              setFormData((prev) => ({
                ...prev,
                severity: value as 'low' | 'medium' | 'high',
              }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low - Minor damage</SelectItem>
              <SelectItem value="medium">
                Medium - Moderate damage
              </SelectItem>
              <SelectItem value="high">High - Severe damage</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>

        <FieldGroup>
          <FieldLabel>Description</FieldLabel>
          <Textarea
            value={formData.description}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                description: e.target.value,
              }))
            }
            placeholder="Describe the pothole and any damage observed..."
            required
            disabled={loading}
            className="min-h-32"
          />
        </FieldGroup>

        <FieldGroup>
          <FieldLabel>Image URL (optional)</FieldLabel>
          <Input
            type="url"
            value={formData.imageUrl}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                imageUrl: e.target.value,
              }))
            }
            placeholder="https://example.com/image.jpg"
            disabled={loading}
          />
        </FieldGroup>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Report'}
        </Button>
      </form>
    </Card>
  )
}
