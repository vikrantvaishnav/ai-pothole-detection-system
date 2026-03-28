'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { AdminDashboardClient } from '@/components/admin-dashboard-client'

export default function DemoAdminDashboardPage() {
  const router = useRouter()
  const [adminEmail, setAdminEmail] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const token = window.localStorage.getItem('adminToken')
    const storedEmail = window.localStorage.getItem('adminEmail')

    if (!token) {
      router.replace('/admin-login')
      return
    }

    setAdminEmail(storedEmail || 'admin@example.com')
    setReady(true)
  }, [router])

  const handleLogout = () => {
    window.localStorage.removeItem('adminToken')
    window.localStorage.removeItem('adminEmail')
    router.push('/admin-login')
  }

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[linear-gradient(180deg,#eff6ff_0%,#f8fafc_50%,#ffffff_100%)]">
        <Loader2 className="h-6 w-6 animate-spin text-slate-500" />
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#eff6ff_0%,#f8fafc_38%,#ffffff_100%)]">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <AdminDashboardClient
          adminEmail={adminEmail}
          description="Manage live pothole reports from the demo admin portal with the richer operations layout, live map, and queue controls."
          onLogout={handleLogout}
          showSessionHeader
          title="GHMC Admin Dashboard"
        />
      </div>
    </main>
  )
}
