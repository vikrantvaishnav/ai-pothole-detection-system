import { AuthSignOutButton } from '@/components/auth-sign-out-button'
import { getAuthenticatedUser } from '@/lib/atlas/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/auth/login')
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-8">
              <Link href="/protected" className="text-2xl font-bold">
                🚨 PotholeFix Pro
              </Link>
              <nav className="hidden md:flex gap-6">
                <Link
                  href="/protected"
                  className="text-sm font-medium hover:text-primary"
                >
                  Dashboard
                </Link>
                <Link
                  href="/protected/map"
                  className="text-sm font-medium hover:text-primary"
                >
                  Map
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {user.email}
              </span>
              <AuthSignOutButton variant="outline" size="sm">
                Sign Out
              </AuthSignOutButton>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}

export default ProtectedLayout
