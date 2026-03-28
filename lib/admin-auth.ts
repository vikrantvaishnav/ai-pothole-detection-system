import { createHmac, timingSafeEqual } from 'crypto'
import type { NextRequest } from 'next/server'
import {
  findActiveAdmin as findActiveAdminRecord,
  normalizeEmail,
} from '@/lib/atlas/database'
import { getAuthenticatedUserFromRequest } from '@/lib/atlas/auth'

const ADMIN_TOKEN_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7

function getAdminTokenSecret() {
  return (
    process.env.ADMIN_TOKEN_SECRET ||
    process.env.AUTH_SESSION_SECRET ||
    process.env.MONGODB_DATA_API_KEY ||
    'local-demo-admin-secret'
  )
}

function signValue(value: string) {
  return createHmac('sha256', getAdminTokenSecret())
    .update(value)
    .digest('hex')
}

function normalizeAdminEmail(email: string) {
  return normalizeEmail(email)
}

export function createAdminToken(adminId: string, email: string) {
  const payload = Buffer.from(
    JSON.stringify({
      adminId,
      email: normalizeAdminEmail(email),
      issuedAt: Date.now(),
    }),
  ).toString('base64url')

  return `${payload}.${signValue(payload)}`
}

export function verifyAdminToken(token?: string | null) {
  if (!token) {
    return null
  }

  const separatorIndex = token.lastIndexOf('.')
  if (separatorIndex <= 0 || separatorIndex === token.length - 1) {
    return null
  }

  const payload = token.slice(0, separatorIndex)
  const signature = token.slice(separatorIndex + 1)
  const expectedSignature = signValue(payload)

  if (signature.length !== expectedSignature.length) {
    return null
  }

  const signatureBuffer = Buffer.from(signature)
  const expectedBuffer = Buffer.from(expectedSignature)

  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) {
    return null
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as {
      adminId?: unknown
      email?: unknown
      issuedAt?: unknown
    }

    if (
      typeof decoded.adminId !== 'string' ||
      decoded.adminId.trim().length === 0
    ) {
      return null
    }

    if (typeof decoded.email !== 'string' || decoded.email.trim().length === 0) {
      return null
    }

    if (
      typeof decoded.issuedAt !== 'number' ||
      !Number.isFinite(decoded.issuedAt)
    ) {
      return null
    }

    if (Date.now() - decoded.issuedAt > ADMIN_TOKEN_MAX_AGE_MS) {
      return null
    }

    return {
      adminId: decoded.adminId,
      email: normalizeAdminEmail(decoded.email),
    }
  } catch {
    return null
  }
}

function getAdminTokenFromRequest(request: NextRequest) {
  const authorizationHeader = request.headers.get('authorization')
  if (authorizationHeader?.startsWith('Bearer ')) {
    return authorizationHeader.slice('Bearer '.length).trim()
  }

  return request.headers.get('x-admin-token')?.trim() || null
}

async function findActiveAdmin(input: {
  id?: string | null
  email?: string | null
}) {
  return findActiveAdminRecord({
    email: input.email ? normalizeAdminEmail(input.email) : null,
    id: input.id,
  })
}

export async function getAuthorizedAdmin(request: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(request)

  if (user?.email) {
    const adminRecord = await findActiveAdmin({
      email: user.email,
    })

    if (adminRecord) {
      return {
        email: adminRecord.email,
        source: 'session' as const,
        userId: adminRecord.id,
      }
    }
  }

  const tokenPayload = verifyAdminToken(getAdminTokenFromRequest(request))

  if (!tokenPayload) {
    return null
  }

  const adminRecord = await findActiveAdmin({
    id: tokenPayload.adminId,
    email: tokenPayload.email,
  })

  if (adminRecord) {
    return {
      email: adminRecord.email,
      source: 'token' as const,
      userId: adminRecord.id,
    }
  }

  return null
}
