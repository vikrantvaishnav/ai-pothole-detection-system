'use client'

import { useEffect, useState } from 'react'
import { AdminAnalyticsOverview } from '@/components/admin-analytics-overview'
import { AdminOpsOverview } from '@/components/admin-ops-overview'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  AlertCircle,
  Loader2,
  LogOut,
  MapPin,
  MessageSquare,
  Search,
  Shield,
  Trash2,
} from 'lucide-react'
import {
  formatPotholeStatus,
  type PotholeRecord,
  type PotholeSeverity,
  type PotholeStatus,
  type PotholeUpdateRecord,
} from '@/lib/potholes'

const statusOptions: Array<{ value: PotholeStatus; label: string }> = [
  { value: 'reported', label: 'Reported' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
]

const statusColors: Record<PotholeStatus, string> = {
  reported: 'bg-red-100 text-red-800 border-red-200',
  acknowledged: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  in_progress: 'bg-blue-100 text-blue-800 border-blue-200',
  resolved: 'bg-green-100 text-green-800 border-green-200',
}

const severityColors: Record<PotholeSeverity, string> = {
  low: 'bg-blue-100 text-blue-800 border-blue-200',
  medium: 'bg-amber-100 text-amber-800 border-amber-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  critical: 'bg-red-100 text-red-800 border-red-200',
}

interface AdminDashboardClientProps {
  adminEmail?: string | null
  description?: string
  initialPotholes?: PotholeRecord[]
  onLogout?: () => void
  showSessionHeader?: boolean
  title?: string
}

function buildAdminHeaders() {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('adminToken')
    if (token) {
      headers['x-admin-token'] = token
    }
  }

  return headers
}

function getApiErrorMessage(
  response: Response,
  payload: { error?: string } | null,
  fallback: string,
) {
  if (response.status === 401) {
    return 'Admin session expired or not authorized. Please sign in again.'
  }

  return payload?.error || fallback
}

function formatCurrency(value: number | null | undefined) {
  if (!value) {
    return 'Pending assessment'
  }

  return `Rs. ${value.toLocaleString('en-IN')}`
}

export function AdminDashboardClient({
  adminEmail,
  description = 'Review incoming reports, update repair progress, and keep citizens informed with field notes.',
  initialPotholes = [],
  onLogout,
  showSessionHeader = false,
  title = 'Admin Dashboard',
}: AdminDashboardClientProps) {
  const [potholes, setPotholes] = useState<PotholeRecord[]>(initialPotholes)
  const [selectedPotholeId, setSelectedPotholeId] = useState<string | null>(
    initialPotholes[0]?.id ?? null,
  )
  const [updates, setUpdates] = useState<PotholeUpdateRecord[]>([])
  const [updateText, setUpdateText] = useState('')
  const [newStatus, setNewStatus] = useState<PotholeStatus>(
    initialPotholes[0]?.status ?? 'reported',
  )
  const [filter, setFilter] = useState<'all' | PotholeStatus>('all')
  const [severityFilter, setSeverityFilter] = useState<
    'all' | PotholeSeverity
  >('all')
  const [sourceFilter, setSourceFilter] = useState<
    'all' | 'public' | 'account'
  >('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(initialPotholes.length === 0)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const selectedPothole =
    potholes.find((pothole) => pothole.id === selectedPotholeId) || null

  function jumpToSection(sectionId: string, updateHash = true) {
    const section = document.getElementById(sectionId)
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' })
      if (updateHash && typeof window !== 'undefined') {
        window.history.replaceState(null, '', `#${sectionId}`)
      }
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hash) {
      return
    }

    const sectionId = window.location.hash.replace('#', '')
    const timeoutId = window.setTimeout(() => {
      jumpToSection(sectionId, false)
    }, 150)

    return () => window.clearTimeout(timeoutId)
  }, [])

  async function fetchPotholes(options?: {
    preserveSelectionId?: string | null
    silent?: boolean
  }) {
    const preserveSelectionId =
      options?.preserveSelectionId ?? selectedPotholeId

    if (!options?.silent && potholes.length > 0) {
      setRefreshing(true)
    }

    try {
      const response = await fetch('/api/potholes', {
        cache: 'no-store',
      })
      const data = (await response.json()) as PotholeRecord[] & {
        error?: string
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load potholes.')
      }

      setPotholes(data)

      if (!preserveSelectionId) {
        return
      }

      const refreshedSelection = data.find(
        (pothole) => pothole.id === preserveSelectionId,
      )

      if (!refreshedSelection) {
        setSelectedPotholeId(data[0]?.id ?? null)
        setNewStatus(data[0]?.status ?? 'reported')
        if (!data.length) {
          setUpdates([])
        }
        return
      }

      setSelectedPotholeId(refreshedSelection.id)
      setNewStatus(refreshedSelection.status)
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : 'Failed to load potholes.',
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  async function fetchUpdates(potholeId: string) {
    try {
      const response = await fetch(`/api/potholes/${potholeId}/updates`, {
        cache: 'no-store',
      })
      const data = (await response.json()) as PotholeUpdateRecord[] & {
        error?: string
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load updates.')
      }

      setUpdates(data)
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : 'Failed to load updates.',
      )
    }
  }

  useEffect(() => {
    void fetchPotholes({
      preserveSelectionId: initialPotholes[0]?.id ?? null,
      silent: initialPotholes.length > 0,
    })
  }, [])

  async function handleSelectPothole(pothole: PotholeRecord) {
    setSelectedPotholeId(pothole.id)
    setNewStatus(pothole.status)
    setError('')
    await fetchUpdates(pothole.id)
  }

  async function handleStatusUpdate() {
    if (!selectedPothole) {
      return
    }

    setSaving(true)
    setError('')

    try {
      const response = await fetch(`/api/potholes/${selectedPothole.id}`, {
        method: 'PATCH',
        headers: buildAdminHeaders(),
        body: JSON.stringify({
          status: newStatus,
          updateText:
            updateText.trim() ||
            `Status changed to ${formatPotholeStatus(newStatus)}.`,
        }),
      })
      const data = (await response.json()) as PotholeUpdateRecord & {
        error?: string
      }

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(response, data, 'Failed to update status.'),
        )
      }

      setUpdateText('')
      await fetchPotholes({ preserveSelectionId: selectedPothole.id })
      await fetchUpdates(selectedPothole.id)
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Failed to update status.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleAddUpdate() {
    if (!selectedPothole || !updateText.trim()) {
      return
    }

    setSaving(true)
    setError('')

    try {
      const response = await fetch(
        `/api/potholes/${selectedPothole.id}/updates`,
        {
          method: 'POST',
          headers: buildAdminHeaders(),
          body: JSON.stringify({
            status: newStatus,
            description: updateText.trim(),
          }),
        },
      )
      const data = (await response.json()) as PotholeUpdateRecord & {
        error?: string
      }

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(response, data, 'Failed to add update.'),
        )
      }

      setUpdateText('')
      setUpdates((previousUpdates) => [data, ...previousUpdates])
      await fetchPotholes({ preserveSelectionId: selectedPothole.id })
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Failed to add update.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!selectedPothole) {
      return
    }

    const confirmed = window.confirm(
      'Delete this pothole report and all updates?',
    )
    if (!confirmed) {
      return
    }

    setSaving(true)
    setError('')

    try {
      const response = await fetch(`/api/potholes/${selectedPothole.id}`, {
        method: 'DELETE',
        headers: buildAdminHeaders(),
      })
      const data = (await response.json()) as { error?: string }

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(response, data, 'Failed to delete report.'),
        )
      }

      setSelectedPotholeId(null)
      setUpdates([])
      await fetchPotholes({ preserveSelectionId: null })
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Failed to delete report.',
      )
    } finally {
      setSaving(false)
    }
  }

  function applyQuickFilter(mode: 'critical' | 'public' | 'open') {
    if (mode === 'critical') {
      setFilter('all')
      setSeverityFilter('critical')
      setSourceFilter('all')
      return
    }

    if (mode === 'public') {
      setFilter('all')
      setSeverityFilter('all')
      setSourceFilter('public')
      return
    }

    setFilter('reported')
    setSeverityFilter('all')
    setSourceFilter('all')
  }

  const visiblePotholes = potholes.filter((pothole) => {
    if (filter !== 'all' && pothole.status !== filter) {
      return false
    }

    if (severityFilter !== 'all' && pothole.severity !== severityFilter) {
      return false
    }

    if (sourceFilter === 'public' && !pothole.is_public_submission) {
      return false
    }

    if (sourceFilter === 'account' && pothole.is_public_submission) {
      return false
    }

    if (!searchTerm.trim()) {
      return true
    }

    const normalizedSearch = searchTerm.trim().toLowerCase()
    const trackingId = pothole.ticket_id || pothole.complaint_id || pothole.id
    return (
      pothole.id.toLowerCase().includes(normalizedSearch) ||
      pothole.title.toLowerCase().includes(normalizedSearch) ||
      pothole.description.toLowerCase().includes(normalizedSearch) ||
      pothole.road_type.toLowerCase().includes(normalizedSearch) ||
      trackingId.toLowerCase().includes(normalizedSearch)
    )
  })

  useEffect(() => {
    if (!visiblePotholes.length) {
      if (selectedPotholeId) {
        setSelectedPotholeId(null)
        setUpdates([])
      }
      return
    }

    const selectedStillVisible = visiblePotholes.some(
      (pothole) => pothole.id === selectedPotholeId,
    )

    if (!selectedStillVisible) {
      setSelectedPotholeId(visiblePotholes[0].id)
      setNewStatus(visiblePotholes[0].status)
      void fetchUpdates(visiblePotholes[0].id)
    }
  }, [selectedPotholeId, visiblePotholes])

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-slate-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {showSessionHeader && adminEmail ? (
        <Card className="border-blue-200 bg-blue-50 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Shield className="mt-0.5 h-5 w-5 text-blue-700" />
              <div>
                <p className="text-sm font-semibold text-blue-900">
                  Demo admin session
                </p>
                <p className="text-sm text-blue-800">{adminEmail}</p>
              </div>
            </div>
            {onLogout ? (
              <Button variant="outline" onClick={onLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                Log Out
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-950">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600">
            {description}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            className="border-blue-200 bg-white text-blue-700 hover:bg-blue-50"
            onClick={() => jumpToSection('admin-analytics')}
          >
            Open analytics
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-blue-200 bg-white text-blue-700 hover:bg-blue-50"
            onClick={() => jumpToSection('admin-pothole-queue')}
          >
            Open pothole queue
          </Button>
        </div>
      </div>

      {error ? (
        <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </Card>
      ) : null}

      <AdminOpsOverview
        potholes={potholes}
        visiblePotholes={visiblePotholes}
        selectedPotholeId={selectedPotholeId}
        refreshing={refreshing}
        onRefresh={() =>
          void fetchPotholes({ preserveSelectionId: selectedPotholeId })
        }
        onQuickFilter={applyQuickFilter}
        onSelectPothole={(pothole) => void handleSelectPothole(pothole)}
      />

      <AdminAnalyticsOverview potholes={potholes} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <Card id="admin-pothole-queue" className="p-6">
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
              Command filters
            </p>
            <h2 className="mt-2 text-xl font-bold text-slate-950">
              Active queue
            </h2>
          </div>

          <div className="mb-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  'all',
                  'reported',
                  'acknowledged',
                  'in_progress',
                  'resolved',
                ] as const
              ).map((status) => (
                <Button
                  key={status}
                  size="sm"
                  variant={filter === status ? 'default' : 'outline'}
                  onClick={() => setFilter(status)}
                >
                  {status === 'all' ? 'All' : formatPotholeStatus(status)}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', 'critical', 'high', 'medium', 'low'] as const).map(
                (severity) => (
                  <Button
                    key={severity}
                    size="sm"
                    variant={
                      severityFilter === severity ? 'default' : 'outline'
                    }
                    onClick={() => setSeverityFilter(severity)}
                  >
                    {severity === 'all'
                      ? 'All severities'
                      : severity.toUpperCase()}
                  </Button>
                ),
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', 'All sources'],
                  ['public', 'Public only'],
                  ['account', 'Account only'],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  size="sm"
                  variant={sourceFilter === value ? 'default' : 'outline'}
                  onClick={() => setSourceFilter(value)}
                >
                  {label}
                </Button>
              ))}
            </div>

            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by tracking ID, title, road type, or description"
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-3">
            {visiblePotholes.length > 0 ? (
              visiblePotholes.map((pothole) => (
                <button
                  key={pothole.id}
                  type="button"
                  onClick={() => void handleSelectPothole(pothole)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selectedPotholeId === pothole.id
                      ? 'border-blue-300 bg-blue-50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        {pothole.title}
                      </p>
                      <p className="mt-1 truncate text-sm text-slate-600">
                        {pothole.description}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        <MapPin className="mr-1 inline h-3 w-3" />
                        {pothole.latitude.toFixed(4)}, {pothole.longitude.toFixed(4)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          statusColors[pothole.status]
                        }`}
                      >
                        {pothole.status_label}
                      </span>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          severityColors[pothole.severity]
                        }`}
                      >
                        {pothole.severity_label}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">
                No reports match the current filters.
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          {selectedPothole ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-950">
                  Report Details
                </h2>
                <p className="mt-1 break-all text-sm text-slate-500">
                  {selectedPothole.ticket_id ||
                    selectedPothole.complaint_id ||
                    selectedPothole.id}
                </p>
              </div>

              {selectedPothole.image_url || selectedPothole.photo_url ? (
                <img
                  src={selectedPothole.image_url || selectedPothole.photo_url || ''}
                  alt="Pothole report"
                  className="h-52 w-full rounded-xl object-cover"
                />
              ) : null}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Severity</p>
                  <p className="font-semibold text-slate-900">
                    {selectedPothole.severity_label}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Status</p>
                  <p className="font-semibold text-slate-900">
                    {selectedPothole.status_label}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Road Type</p>
                  <p className="font-semibold capitalize text-slate-900">
                    {selectedPothole.road_type}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Depth</p>
                  <p className="font-semibold text-slate-900">
                    {selectedPothole.depth}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Confidence</p>
                  <p className="font-semibold capitalize text-slate-900">
                    {selectedPothole.confidence}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Est. Cost</p>
                  <p className="font-semibold text-slate-900">
                    {formatCurrency(selectedPothole.estimated_cost)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Source</p>
                  <p className="font-semibold text-slate-900">
                    {selectedPothole.is_public_submission
                      ? 'Public report'
                      : 'Signed-in account'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Reporter</p>
                  <p className="font-semibold text-slate-900">
                    {selectedPothole.reporter_name ||
                      selectedPothole.reporter_email ||
                      'Unknown'}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500">Description</p>
                  <p className="font-semibold text-slate-900">
                    {selectedPothole.description}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-semibold text-slate-900">
                  Update Status
                </label>
                <select
                  value={newStatus}
                  onChange={(event) =>
                    setNewStatus(event.target.value as PotholeStatus)
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <Textarea
                  value={updateText}
                  onChange={(event) => setUpdateText(event.target.value)}
                  placeholder="Add a note about inspection, repair scheduling, or completion."
                  className="min-h-24"
                />
                <div className="flex gap-3">
                  <Button
                    onClick={() => void handleStatusUpdate()}
                    disabled={saving}
                    className="flex-1"
                  >
                    {saving ? 'Saving...' : 'Save Status'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => void handleAddUpdate()}
                    disabled={saving || !updateText.trim()}
                    className="flex-1"
                  >
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Add Update
                  </Button>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  Recent Updates
                </h3>
                <div className="space-y-3">
                  {updates.length > 0 ? (
                    updates.map((update) => (
                      <div
                        key={update.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span
                            className={`rounded px-2 py-1 text-xs font-semibold ${
                              statusColors[update.status]
                            }`}
                          >
                            {formatPotholeStatus(update.status)}
                          </span>
                          <span className="text-xs text-slate-500">
                            {new Date(update.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700">
                          {update.description}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No updates yet.</p>
                  )}
                </div>
              </div>

              <Button
                variant="destructive"
                onClick={() => void handleDelete()}
                disabled={saving}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Report
              </Button>
            </div>
          ) : (
            <div className="flex h-full min-h-80 items-center justify-center text-center text-slate-500">
              <div>
                <AlertCircle className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                <p>Select a pothole report to review details.</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
