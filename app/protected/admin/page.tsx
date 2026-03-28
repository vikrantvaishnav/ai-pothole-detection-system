import { redirect } from 'next/navigation'
import { AdminDashboardClient } from '@/components/admin-dashboard-client'
import { getAuthenticatedUser } from '@/lib/atlas/auth'
import { listPotholeDocuments } from '@/lib/atlas/database'
import { normalizePotholeList, sortPotholesByPriority } from '@/lib/potholes'

export default async function AdminPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/auth/login')
  }

  const potholes = await listPotholeDocuments()

  const initialPotholes = sortPotholesByPriority(
    normalizePotholeList(potholes),
  )

  return (
    <AdminDashboardClient
      description="Manage live pothole reports with database-backed records, status workflows, and complaint updates."
      initialPotholes={initialPotholes}
      title="Admin Dashboard"
    />
  )
}
