'use client'

import {
  Activity,
  Building2,
  Clock3,
  RefreshCw,
  TriangleAlert,
  UserRound,
  Wallet,
} from 'lucide-react'
import { PotholeMap } from '@/components/pothole-map'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { buildDashboardStats } from '@/lib/dashboard'
import type { PotholeRecord } from '@/lib/potholes'

interface AdminOpsOverviewProps {
  potholes: PotholeRecord[]
  visiblePotholes: PotholeRecord[]
  selectedPotholeId: string | null
  refreshing: boolean
  onRefresh: () => void
  onQuickFilter: (mode: 'critical' | 'public' | 'open') => void
  onSelectPothole: (pothole: PotholeRecord) => void
}

function daysSince(dateString: string) {
  const createdAt = Date.parse(dateString)
  if (!Number.isFinite(createdAt)) {
    return 0
  }

  return Math.max(0, Math.floor((Date.now() - createdAt) / 86400000))
}

export function AdminOpsOverview({
  potholes,
  visiblePotholes,
  selectedPotholeId,
  refreshing,
  onRefresh,
  onQuickFilter,
  onSelectPothole,
}: AdminOpsOverviewProps) {
  const stats = buildDashboardStats(potholes)
  const priorityQueue = potholes
    .filter((pothole) => pothole.status !== 'resolved')
    .slice(0, 5)
  const overdueReports = potholes.filter(
    (pothole) =>
      pothole.status !== 'resolved' && daysSince(pothole.created_at) >= 7,
  )
  const roadTypeSummary = Object.entries(
    potholes.reduce<Record<string, number>>((summary, pothole) => {
      const key = pothole.road_type || 'road'
      summary[key] = (summary[key] || 0) + 1
      return summary
    }, {}),
  )
    .sort((left, right) => right[1] - left[1])
    .slice(0, 4)

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-slate-200 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_55%,#fef3c7_100%)] shadow-sm">
        <div className="flex flex-col gap-6 p-6 md:p-8 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-600">
              Admin operations
            </p>
            <h2 className="mt-3 text-3xl font-bold text-slate-950">
              Live field command view
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Review the queue in real time, focus on critical or public reports,
              and use the live map to jump straight into the next issue that
              needs attention.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={onRefresh} disabled={refreshing}>
              <RefreshCw
                className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              />
              {refreshing ? 'Refreshing...' : 'Refresh data'}
            </Button>
            <Button variant="outline" onClick={() => onQuickFilter('open')}>
              <Activity className="mr-2 h-4 w-4" />
              Open reports
            </Button>
            <Button variant="outline" onClick={() => onQuickFilter('critical')}>
              <TriangleAlert className="mr-2 h-4 w-4" />
              Critical queue
            </Button>
            <Button variant="outline" onClick={() => onQuickFilter('public')}>
              <UserRound className="mr-2 h-4 w-4" />
              Public reports
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Total reports</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">
            {stats.totalReports}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Critical</p>
          <p className="mt-2 text-3xl font-bold text-red-600">
            {stats.criticalReports}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">In progress</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {stats.inProgressReports}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Resolved</p>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {stats.resolvedReports}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Public submissions</p>
          <p className="mt-2 text-3xl font-bold text-violet-600">
            {stats.publicSubmissions}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Repair budget</p>
          <p className="mt-2 text-xl font-bold text-slate-950">
            Rs. {stats.totalEstimatedCost.toLocaleString('en-IN')}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="overflow-hidden p-3">
          <div className="mb-3 flex items-center justify-between px-2 pt-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
                Live map
              </p>
              <h3 className="mt-2 text-xl font-bold text-slate-950">
                Operations view
              </h3>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {visiblePotholes.length} visible
            </span>
          </div>
          <PotholeMap
            potholes={visiblePotholes}
            selectedPotholeId={selectedPotholeId}
            onPotholeSelect={onSelectPothole}
            className="h-[24rem] border-none"
            mapMode="markers"
          />
        </Card>

        <div className="grid gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
                  Priority queue
                </p>
                <h3 className="mt-2 text-xl font-bold text-slate-950">
                  Urgent reports
                </h3>
              </div>
              <Activity className="h-5 w-5 text-slate-400" />
            </div>
            <div className="mt-5 space-y-3">
              {priorityQueue.map((pothole) => (
                <button
                  key={pothole.id}
                  type="button"
                  onClick={() => onSelectPothole(pothole)}
                  className="w-full rounded-2xl border border-slate-200 p-4 text-left transition hover:bg-slate-50"
                >
                  <p className="font-semibold text-slate-950">{pothole.title}</p>
                  <p className="mt-2 text-sm text-slate-600">
                    Priority {pothole.priority_score} · {pothole.road_type}
                  </p>
                </button>
              ))}
            </div>
          </Card>

          <div className="grid gap-6 md:grid-cols-3 xl:grid-cols-3">
            <Card className="p-6">
              <Clock3 className="h-5 w-5 text-slate-400" />
              <p className="mt-4 text-sm text-slate-500">Overdue open reports</p>
              <p className="mt-2 text-3xl font-bold text-slate-950">
                {overdueReports.length}
              </p>
            </Card>
            <Card className="p-6">
              <Wallet className="h-5 w-5 text-slate-400" />
              <p className="mt-4 text-sm text-slate-500">Average priority</p>
              <p className="mt-2 text-3xl font-bold text-slate-950">
                {stats.averagePriority}
              </p>
            </Card>
            <Card className="p-6">
              <Building2 className="h-5 w-5 text-slate-400" />
              <p className="mt-4 text-sm text-slate-500">Top road type</p>
              <p className="mt-2 text-lg font-bold capitalize text-slate-950">
                {roadTypeSummary[0]?.[0] || 'None'}
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
