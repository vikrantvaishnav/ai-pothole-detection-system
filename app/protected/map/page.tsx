import { redirect } from 'next/navigation'
import { getAuthenticatedUser } from '@/lib/atlas/auth'
import { listPotholeDocuments } from '@/lib/atlas/database'
import { PotholeMapDashboard } from '@/components/pothole-map-dashboard'
import { normalizePotholeList, sortPotholesByPriority } from '@/lib/potholes'

export default async function MapPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/auth/login')
  }

  const potholes = await listPotholeDocuments()

  const normalizedPotholes = sortPotholesByPriority(
    normalizePotholeList(potholes),
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Pothole map</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          View the live pothole inventory directly from the database, switch
          between markers and heatmap mode, and open any report from the map
          sidebar.
        </p>
      </div>

      <PotholeMapDashboard
        potholes={normalizedPotholes}
        title="Interactive operations map"
        description="This map mirrors the reference layout with a searchable report list, live counters, and a severity heatmap."
        actionHref="/protected/report"
        actionLabel="Create report"
        detailMode="protected"
        emptyMessage="No potholes match the selected map filters."
      />
    </div>
  )
}
