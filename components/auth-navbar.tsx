import Link from 'next/link'
import { Button } from '@/components/ui/button'

interface AuthNavbarProps {
  currentPage: 'login' | 'sign-up'
}

export function AuthNavbar({ currentPage }: AuthNavbarProps) {
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-600">
            Secure access
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">
            PotholeFix Pro
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Sign in to report potholes, track account activity, and continue
            from the public dashboard into your protected workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/">Home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/public">Public dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin-login">Admin login</Link>
          </Button>
          {currentPage === 'login' ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="border-blue-200 bg-blue-50 text-blue-700"
                disabled
              >
                Sign in
              </Button>
              <Button asChild className="bg-blue-600 hover:bg-blue-700">
                <Link href="/auth/sign-up">Create account</Link>
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="outline">
                <Link href="/auth/login">Sign in</Link>
              </Button>
              <Button
                type="button"
                className="bg-blue-600 hover:bg-blue-700"
                disabled
              >
                Create account
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
