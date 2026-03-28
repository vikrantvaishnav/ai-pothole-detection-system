import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, CheckCircle2, Gauge, MapPinned, UserRound } from 'lucide-react'
import { getAuthenticatedUser } from '@/lib/atlas/auth'
import {
  listPotholeDocuments,
  listRecentPotholeUpdates,
} from '@/lib/atlas/database'
import { PotholeMapDashboard } from '@/components/pothole-map-dashboard'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { buildDashboardStats } from '@/lib/dashboard'
import { normalizePotholeList, sortPotholesByPriority } from '@/lib/potholes'

export default async function ProtectedDashboardPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/auth/login')
  }

  const [potholes, updates] = await Promise.all([
    listPotholeDocuments(),
    listRecentPotholeUpdates(6),
  ])

  const normalizedPotholes = sortPotholesByPriority(
    normalizePotholeList(potholes),
  )
  const stats = buildDashboardStats(normalizedPotholes)
  const yourReports = normalizedPotholes.filter(
    (pothole) => pothole.user_id === user.id,
  )

  return (
    <div className="space-y-8">
      <section className="rounded-[1.75rem] border border-slate-200 bg-[linear-gradient(135deg,#eff6ff_0%,#ffffff_55%,#fef3c7_100%)] p-6 shadow-sm md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-600">
              User dashboard
            </p>
            <h1 className="mt-3 text-3xl font-bold text-slate-950 md:text-4xl">
              Live road repair command center
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-600 md:text-base">
              The dashboard now reads directly from MongoDB Atlas, so your map,
              counts, and latest activity reflect the current pothole records in
              the database.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <Link href="/protected/report">Report a pothole</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/protected/map">
                Explore live map
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Active city reports</p>
              <p className="mt-2 text-3xl font-bold text-slate-950">
                {stats.openReports}
              </p>
            </div>
            <MapPinned className="h-10 w-10 text-blue-500" />
          </div>
        </Card>
        <Card className="border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">High priority</p>
              <p className="mt-2 text-3xl font-bold text-red-600">
                {stats.highPriorityReports}
              </p>
            </div>
            <Gauge className="h-10 w-10 text-red-500" />
          </div>
        </Card>
        <Card className="border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Resolved issues</p>
              <p className="mt-2 text-3xl font-bold text-emerald-600">
                {stats.resolvedReports}
              </p>
            </div>
            <CheckCircle2 className="h-10 w-10 text-emerald-500" />
          </div>
        </Card>
        <Card className="border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Your reports</p>
              <p className="mt-2 text-3xl font-bold text-slate-950">
                {yourReports.length}
              </p>
            </div>
            <UserRound className="h-10 w-10 text-slate-500" />
          </div>
        </Card>
      </section>

      <section>
        <PotholeMapDashboard
          potholes={normalizedPotholes}
          title="Operations map"
          description="Use the sidebar filters to inspect active reports, compare severity clusters, and jump straight into the detailed report pages."
          actionHref="/protected/report"
          actionLabel="Create report"
          detailMode="protected"
          emptyMessage="No pothole reports match the active filters."
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
            Your contribution
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-950">
            Account activity
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Reports created by you</p>
              <p className="mt-2 text-2xl font-bold text-slate-950">
                {yourReports.length}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Average priority</p>
              <p className="mt-2 text-2xl font-bold text-slate-950">
                {stats.averagePriority}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Public submissions</p>
              <p className="mt-2 text-2xl font-bold text-slate-950">
                {stats.publicSubmissions}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Estimated repair value</p>
              <p className="mt-2 text-2xl font-bold text-slate-950">
                Rs. {stats.totalEstimatedCost.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </Card>

        <Card className="border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
            Recent activity
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-950">
            Latest repair updates
          </h2>
          <div className="mt-6 space-y-4">
            {(updates ?? []).length > 0 ? (
              (updates ?? []).map((update) => (
                <div
                  key={String(update.id)}
                  className="rounded-2xl border border-slate-200 p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-semibold text-slate-950">
                      {String(update.notes || update.update_text || 'Status update')}
                    </p>
                    <span className="text-xs text-slate-500">
                      {new Date(String(update.created_at)).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    {String(update.status || 'reported').replace('_', ' ')}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                No recent pothole updates yet.
              </div>
            )}
          </div>
        </Card>
      </section>
    </div>
  )
}
