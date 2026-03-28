'use client'

import Link from 'next/link'
import { useDeferredValue, useEffect, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { PotholeMap } from '@/components/pothole-map'
import {
  formatPotholeStatus,
  type PotholeRecord,
  type PotholeSeverity,
  type PotholeStatus,
} from '@/lib/potholes'

type StatusFilter = 'all' | 'reported' | 'acknowledged' | 'in_progress' | 'resolved'
type DetailMode = 'none' | 'protected' | 'public-track'

interface PotholeMapDashboardProps {
  potholes: PotholeRecord[]
  title: string
  description: string
  actionHref?: string
  actionLabel?: string
  detailMode?: DetailMode
  emptyMessage?: string
}

const severityChipClasses: Record<PotholeSeverity, string> = {
  low: 'bg-blue-50 text-blue-700 border-blue-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  critical: 'bg-red-50 text-red-700 border-red-200',
}

const statusChipClasses: Record<PotholeStatus, string> = {
  reported: 'bg-slate-100 text-slate-700 border-slate-200',
  acknowledged: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  in_progress: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

function getDetailHref(pothole: PotholeRecord, detailMode: DetailMode) {
  if (detailMode === 'protected') {
    return `/protected/potholes/${pothole.id}`
  }

  if (detailMode === 'public-track') {
    const trackingId = pothole.ticket_id || pothole.complaint_id || pothole.id
    return `/public/track?trackingId=${encodeURIComponent(trackingId)}`
  }

  return null
}

function getStatusCount(
  potholes: PotholeRecord[],
  status: Exclude<StatusFilter, 'all'>,
) {
  return potholes.filter((pothole) => pothole.status === status).length
}

function matchesStatusFilter(
  pothole: PotholeRecord,
  statusFilter: StatusFilter,
) {
  if (statusFilter === 'all') {
    return true
  }

  return pothole.status === statusFilter
}

export function PotholeMapDashboard({
  potholes,
  title,
  description,
  actionHref,
  actionLabel,
  detailMode = 'none',
  emptyMessage = 'No pothole reports are available right now.',
}: PotholeMapDashboardProps) {
  const [mapMode, setMapMode] = useState<'markers' | 'heat'>('markers')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [selectedSeverity, setSelectedSeverity] = useState<
    'all' | PotholeSeverity
  >('all')
  const [searchTerm, setSearchTerm] = useState('')
  const deferredSearchTerm = useDeferredValue(searchTerm)

  const visiblePotholes = potholes.filter((pothole) => {
    if (!matchesStatusFilter(pothole, statusFilter)) {
      return false
    }

    if (
      selectedSeverity !== 'all' &&
      pothole.severity !== selectedSeverity
    ) {
      return false
    }

    if (!deferredSearchTerm.trim()) {
      return true
    }

    const normalizedSearch = deferredSearchTerm.trim().toLowerCase()
    const trackingId = pothole.ticket_id || pothole.complaint_id || pothole.id

    return (
      pothole.title.toLowerCase().includes(normalizedSearch) ||
      pothole.description.toLowerCase().includes(normalizedSearch) ||
      pothole.road_type.toLowerCase().includes(normalizedSearch) ||
      trackingId.toLowerCase().includes(normalizedSearch)
    )
  })

  const [selectedPotholeId, setSelectedPotholeId] = useState<string | null>(
    visiblePotholes[0]?.id ?? potholes[0]?.id ?? null,
  )

  useEffect(() => {
    if (!visiblePotholes.length) {
      setSelectedPotholeId(null)
      return
    }

    const hasSelectedPothole = visiblePotholes.some(
      (pothole) => pothole.id === selectedPotholeId,
    )

    if (!hasSelectedPothole) {
      setSelectedPotholeId(visiblePotholes[0].id)
    }
  }, [selectedPotholeId, visiblePotholes])

  const selectedPothole =
    visiblePotholes.find((pothole) => pothole.id === selectedPotholeId) ||
    null

  const totalResolved = potholes.filter(
    (pothole) => pothole.status === 'resolved',
  ).length
  const totalCritical = potholes.filter(
    (pothole) => pothole.severity === 'critical',
  ).length
  const totalHigh = potholes.filter(
    (pothole) => pothole.severity === 'high',
  ).length

  return (
    <div className="grid gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
      <Card className="overflow-hidden border-slate-200 bg-white/95 shadow-sm">
        <div className="border-b border-slate-200 bg-[linear-gradient(135deg,#eff6ff,white_55%,#fef3c7)] px-5 py-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
                Live map
              </p>
              <h2 className="mt-2 text-xl font-bold text-slate-950">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </div>
            {actionHref && actionLabel ? (
              <Button asChild size="sm" className="shrink-0">
                <Link href={actionHref}>{actionLabel}</Link>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="border-b border-slate-200 p-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMapMode('markers')}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                mapMode === 'markers'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Markers
            </button>
            <button
              type="button"
              onClick={() => setMapMode('heat')}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                mapMode === 'heat'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Heatmap
            </button>
          </div>
        </div>

        <div className="border-b border-slate-200 p-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'All'],
                ['reported', 'Reported'],
                ['acknowledged', 'Acknowledged'],
                ['in_progress', 'In Progress'],
                ['resolved', 'Resolved'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  statusFilter === value
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {(
              ['all', 'critical', 'high', 'medium', 'low'] as const
            ).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setSelectedSeverity(value)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  selectedSeverity === value
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {value === 'all' ? 'Any severity' : value.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 border-b border-slate-200 text-center">
          <div className="border-r border-slate-200 px-2 py-3">
            <p className="text-lg font-bold text-red-600">{totalCritical}</p>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              Critical
            </p>
          </div>
          <div className="border-r border-slate-200 px-2 py-3">
            <p className="text-lg font-bold text-orange-600">{totalHigh}</p>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              High
            </p>
          </div>
          <div className="border-r border-slate-200 px-2 py-3">
            <p className="text-lg font-bold text-cyan-700">
              {getStatusCount(potholes, 'in_progress')}
            </p>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              In progress
            </p>
          </div>
          <div className="px-2 py-3">
            <p className="text-lg font-bold text-emerald-700">{totalResolved}</p>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              Resolved
            </p>
          </div>
        </div>

        <div className="border-b border-slate-200 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by road, title, or tracking ID"
              className="pl-9"
            />
          </div>
        </div>

        <div className="max-h-[38rem] overflow-y-auto">
          {visiblePotholes.length > 0 ? (
            visiblePotholes.map((pothole) => {
              const trackingId =
                pothole.ticket_id || pothole.complaint_id || pothole.id

              return (
                <button
                  key={pothole.id}
                  type="button"
                  onClick={() => setSelectedPotholeId(pothole.id)}
                  className={`w-full border-b border-slate-200 px-4 py-4 text-left transition last:border-b-0 ${
                    selectedPotholeId === pothole.id
                      ? 'bg-blue-50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-mono text-[11px] text-slate-500">
                      {trackingId}
                    </p>
                    <span
                      className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${
                        statusChipClasses[pothole.status]
                      }`}
                    >
                      {pothole.status_label}
                    </span>
                  </div>
                  <h3 className="mt-2 line-clamp-1 text-sm font-semibold text-slate-950">
                    {pothole.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                    {pothole.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span
                      className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${
                        severityChipClasses[pothole.severity]
                      }`}
                    >
                      {pothole.severity_label}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600">
                      {pothole.road_type}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600">
                      {pothole.size}
                    </span>
                  </div>
                </button>
              )
            })
          ) : (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              {emptyMessage}
            </div>
          )}
        </div>
      </Card>

      <div className="space-y-6">
        <Card className="overflow-hidden border-slate-200 bg-[linear-gradient(180deg,rgba(239,246,255,0.7),white_25%)] p-3 shadow-sm">
          <PotholeMap
            potholes={visiblePotholes}
            onPotholeSelect={(pothole) => setSelectedPotholeId(pothole.id)}
            selectedPotholeId={selectedPotholeId}
            mapMode={mapMode}
            className="h-[32rem] border-none"
          />
        </Card>

        <Card className="border-slate-200 bg-white p-6 shadow-sm">
          {selectedPothole ? (
            <div className="space-y-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Selected report
                  </p>
                  <h3 className="mt-2 text-2xl font-bold text-slate-950">
                    {selectedPothole.title}
                  </h3>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                    {selectedPothole.description}
                  </p>
                </div>

                {getDetailHref(selectedPothole, detailMode) ? (
                  <Button asChild variant="outline">
                    <Link href={getDetailHref(selectedPothole, detailMode) || '#'}>
                      {detailMode === 'public-track'
                        ? 'Track report'
                        : 'Open details'}
                    </Link>
                  </Button>
                ) : null}
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Status
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {selectedPothole.status_label}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Severity
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {selectedPothole.severity_label}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Priority score
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {selectedPothole.priority_score}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Estimated cost
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {selectedPothole.estimated_cost
                      ? `Rs. ${selectedPothole.estimated_cost.toLocaleString('en-IN')}`
                      : 'Pending review'}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Location
                  </p>
                  <p className="mt-2 flex items-start gap-2 text-sm text-slate-700">
                    <MapPin className="mt-0.5 h-4 w-4 text-blue-600" />
                    <span>
                      {selectedPothole.latitude.toFixed(5)},{' '}
                      {selectedPothole.longitude.toFixed(5)}
                    </span>
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    {selectedPothole.road_type} · {selectedPothole.size} ·{' '}
                    {selectedPothole.depth}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Tracking
                  </p>
                  <p className="mt-2 font-mono text-sm text-slate-700">
                    {selectedPothole.ticket_id ||
                      selectedPothole.complaint_id ||
                      selectedPothole.id}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Updated {new Date(selectedPothole.created_at).toLocaleDateString()}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {formatPotholeStatus(selectedPothole.status)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              Select a pothole from the list or map to inspect it.
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
