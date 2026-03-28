import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/atlas/auth'

export async function GET() {
  const user = await getAuthenticatedUser()

  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 })
  }

  return NextResponse.json({ user }, { status: 200 })
}

