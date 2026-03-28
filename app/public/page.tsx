import Link from 'next/link'
import { AlertCircle, ArrowRight, CheckCircle2, Landmark, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PotholeMapDashboard } from '@/components/pothole-map-dashboard'
import { PublicNavbar } from '@/components/public-navbar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { buildDashboardStats } from '@/lib/dashboard'
import { normalizePotholeList, sortPotholesByPriority } from '@/lib/potholes'

export default async function PublicDashboard() {
  const supabase = await createClient()

  const { data: potholes, error } = await supabase
    .from('potholes')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  const normalizedPotholes = sortPotholesByPriority(
    normalizePotholeList(potholes as Record<string, unknown>[] | undefined),
  )
  const stats = buildDashboardStats(normalizedPotholes)

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#eff6ff_0%,#f8fafc_28%,#ffffff_100%)]">
      <PublicNavbar currentPage="dashboard" />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-[1.75rem] border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur md:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-600">
                Public dashboard
              </p>
              <h1 className="mt-3 text-3xl font-bold text-slate-950 md:text-4xl">
                Explore live pothole activity across the city
              </h1>
              <p className="mt-3 text-sm leading-7 text-slate-600 md:text-base">
                Browse the live map, check current repair progress, submit new
                road hazard reports, and track any complaint from the public
                portal.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/public/track">Track a report</Link>
              </Button>
              <Button asChild className="bg-blue-600 hover:bg-blue-700">
                <Link href="/public/report">Report a pothole</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Open reports</p>
                <p className="mt-2 text-3xl font-bold text-slate-950">
                  {stats.openReports}
                </p>
              </div>
              <AlertCircle className="h-10 w-10 text-orange-500" />
            </div>
          </Card>
          <Card className="border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Critical priority</p>
                <p className="mt-2 text-3xl font-bold text-red-600">
                  {stats.criticalReports}
                </p>
              </div>
              <Landmark className="h-10 w-10 text-red-500" />
            </div>
          </Card>
          <Card className="border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Resolved</p>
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
                <p className="text-sm text-slate-500">Community reports</p>
                <p className="mt-2 text-3xl font-bold text-blue-600">
                  {stats.totalReports}
                </p>
              </div>
              <Users className="h-10 w-10 text-blue-500" />
            </div>
          </Card>
        </section>

        <section className="mt-8">
          <PotholeMapDashboard
            potholes={normalizedPotholes}
            title="Citywide pothole map"
            description="Switch between live markers and a heatmap to find the busiest pothole clusters, then drill into any report from the sidebar."
            actionHref="/public/report"
            actionLabel="New report"
            detailMode="public-track"
            emptyMessage="No pothole reports match the current filters."
          />
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
              Reporting flow
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">
              How the public workflow works
            </h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {[
                'Capture a clear pothole photo and location from your phone.',
                'Review the generated complaint details before submitting.',
                'Receive a tracking ID instantly after the report is saved.',
                'Use the tracking page to monitor repair progress anytime.',
              ].map((item, index) => (
                <div key={item} className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-500">
                    Step {index + 1}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{item}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-blue-200 bg-[linear-gradient(180deg,#dbeafe_0%,#eff6ff_42%,#ffffff_100%)] p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
              Need full access?
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">
              Sign in for the operations view
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-700">
              Authenticated users can access the internal dashboard, view deeper
              report details, and use the dedicated analytics and management tools.
            </p>
            <div className="mt-6 space-y-3 text-sm text-slate-700">
              <p>Live database-backed dashboard for active repair tracking.</p>
              <p>Detailed pothole records with status history and audit notes.</p>
              <p>Protected views for map exploration, analytics, and administration.</p>
            </div>
            <Button asChild className="mt-6 w-full bg-blue-600 hover:bg-blue-700">
              <Link href="/auth/login">
                Open user dashboard
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </Card>
        </section>
      </div>
    </main>
  )
}
