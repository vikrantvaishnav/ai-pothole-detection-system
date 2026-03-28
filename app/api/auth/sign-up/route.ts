import { NextRequest, NextResponse } from 'next/server'
import { createUser, findUserByEmail } from '@/lib/atlas/database'
import { hashPassword } from '@/lib/admin-password'

export async function POST(request: NextRequest) {
  try {
    const { email, fullName, password } = (await request.json()) as {
      email?: string
      fullName?: string
      password?: string
    }

    if (!email?.trim() || !password?.trim()) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 },
      )
    }

    if (password.trim().length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long.' },
        { status: 400 },
      )
    }

    const existingUser = await findUserByEmail(email)
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 },
      )
    }

    const user = await createUser({
      email,
      full_name: fullName?.trim() || null,
      password_hash: hashPassword(password),
    })

    return NextResponse.json(
      {
        success: true,
        user: {
          email: user.email,
          full_name: user.full_name ?? null,
          id: user.id,
        },
      },
      { status: 201 },
    )
  } catch {
    return NextResponse.json(
      { error: 'An error occurred while creating the account.' },
      { status: 500 },
    )
  }
}
