'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'

interface PublicNavbarProps {
  currentPage?: 'dashboard' | 'report' | 'track'
}

export function PublicNavbar({
  currentPage = 'dashboard',
}: PublicNavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-600">
            Public access
          </p>
          <Link
            href="/public"
            className="mt-1 block text-2xl font-bold text-slate-950"
          >
            PotholeFix Pro
          </Link>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            asChild
            variant={currentPage === 'dashboard' ? 'default' : 'outline'}
            className={
              currentPage === 'dashboard' ? 'bg-blue-600 hover:bg-blue-700' : ''
            }
          >
            <Link href="/public">Dashboard</Link>
          </Button>
          <Button
            asChild
            variant={currentPage === 'report' ? 'default' : 'outline'}
            className={
              currentPage === 'report' ? 'bg-blue-600 hover:bg-blue-700' : ''
            }
          >
            <Link href="/public/report">Report</Link>
          </Button>
          <Button
            asChild
            variant={currentPage === 'track' ? 'default' : 'outline'}
            className={
              currentPage === 'track' ? 'bg-blue-600 hover:bg-blue-700' : ''
            }
          >
            <Link href="/public/track">Track</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/auth/login">Sign in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin-login">Admin login</Link>
          </Button>
        </div>
      </div>
    </header>
  )
}
