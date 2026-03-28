import { NextRequest, NextResponse } from 'next/server'
import { createAdminToken } from '@/lib/admin-auth'
import {
  hashAdminPassword,
  isLegacyAdminPassword,
  verifyAdminPassword,
} from '@/lib/admin-password'
import {
  countAdminUsers,
  createAdminUser,
  createTimestamp,
  findAdminByEmail,
  insertAdminLog,
  normalizeEmail,
  type AtlasAdminUserRecord,
  updateAdminById,
} from '@/lib/atlas/database'

interface AdminUserRow extends AtlasAdminUserRecord {}

function normalizeAdminEmail(email: string) {
  return normalizeEmail(email)
}

function isAdminBootstrapEnabled() {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ADMIN_BOOTSTRAP_ENABLED?.trim().toLowerCase() !== 'false'
  )
}

function getBootstrapAdminConfig() {
  return {
    email: normalizeAdminEmail(process.env.ADMIN_EMAIL || 'admin@example.com'),
    fullName: process.env.ADMIN_FULL_NAME?.trim() || 'City Admin',
    password: process.env.ADMIN_PASSWORD?.trim() || 'admin123',
  }
}

async function logAdminEvent(input: {
  adminId?: string | null
  action: string
  email: string
}) {
  try {
    await insertAdminLog({
      admin_id: input.adminId ?? null,
      action: input.action,
      changes: {
        email: normalizeAdminEmail(input.email),
        source: 'admin-login',
      },
    })
  } catch {
    // Do not fail login if audit logging has an issue.
  }
}

async function bootstrapFirstAdminIfNeeded(input: {
  email: string
  password: string
}) {
  if (!isAdminBootstrapEnabled()) {
    return null
  }

  const bootstrapAdmin = getBootstrapAdminConfig()
  if (input.email !== bootstrapAdmin.email) {
    return null
  }

  if (input.password !== bootstrapAdmin.password) {
    return null
  }

  if ((await countAdminUsers()) > 0) {
    return null
  }

  const existingAdmin = await findAdminByEmail(input.email)
  if (existingAdmin) {
    return existingAdmin
  }

  const adminUser = await createAdminUser({
    email: bootstrapAdmin.email,
    full_name: bootstrapAdmin.fullName,
    is_active: true,
    password_hash: hashAdminPassword(bootstrapAdmin.password),
  })

  await logAdminEvent({
    adminId: adminUser.id,
    action: 'bootstrap_admin_created',
    email: adminUser.email,
  })

  return adminUser
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = (await request.json()) as {
      email?: string
      password?: string
    }

    if (!email?.trim() || !password?.trim()) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 },
      )
    }

    const normalizedEmail = normalizeAdminEmail(email)
    const adminUser =
      ((await findAdminByEmail(normalizedEmail)) as
        | AdminUserRow
        | null) ??
      ((await bootstrapFirstAdminIfNeeded({
        email: normalizedEmail,
        password,
      })) as AdminUserRow | null)

    if (!adminUser) {
      const bootstrapAdmin = getBootstrapAdminConfig()
      const setupHint =
        isAdminBootstrapEnabled() && (await countAdminUsers()) === 0
          ? ` On localhost, sign in once with ${bootstrapAdmin.email} and the configured bootstrap password to create the first admin account.`
          : ''

      return NextResponse.json(
        {
          error: `No admin account found for this email.${setupHint}`,
        },
        { status: 401 },
      )
    }

    const typedAdminUser = adminUser as AdminUserRow

    if (!typedAdminUser.is_active || !typedAdminUser.password_hash) {
      await logAdminEvent({
        action: 'login_failed',
        email: normalizedEmail,
      })

      return NextResponse.json(
        { error: 'Invalid admin email or password.' },
        { status: 401 },
      )
    }

    const passwordValid = verifyAdminPassword(
      password,
      typedAdminUser.password_hash,
    )

    if (!passwordValid) {
      await logAdminEvent({
        adminId: typedAdminUser.id,
        action: 'login_failed',
        email: normalizedEmail,
      })

      return NextResponse.json(
        { error: 'Invalid admin email or password.' },
        { status: 401 },
      )
    }

    const nextPasswordHash = isLegacyAdminPassword(typedAdminUser.password_hash)
      ? hashAdminPassword(password)
      : typedAdminUser.password_hash
    const timestamp = createTimestamp()

    await Promise.allSettled([
      updateAdminById(typedAdminUser.id, {
        last_login_at: timestamp,
        password_hash: nextPasswordHash,
        updated_at: timestamp,
      }),
      logAdminEvent({
        adminId: typedAdminUser.id,
        action: 'login_success',
        email: typedAdminUser.email,
      }),
    ])

    const token = createAdminToken(typedAdminUser.id, typedAdminUser.email)

    return NextResponse.json(
      {
        success: true,
        token,
        email: typedAdminUser.email,
        fullName: typedAdminUser.full_name ?? null,
        role: 'admin',
      },
      { status: 200 },
    )
  } catch {
    return NextResponse.json(
      { error: 'An error occurred during admin login.' },
      { status: 500 },
    )
  }
}
