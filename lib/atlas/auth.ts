import { auth, nextAuthSecret } from '@/auth'
import {
  findUserByEmail,
  findUserById,
  type AtlasUserRecord,
} from '@/lib/atlas/database'
import { getToken } from 'next-auth/jwt'
import type { NextRequest } from 'next/server'

export interface SessionUser {
  email: string
  full_name?: string | null
  id: string
}

function getSessionSecret() {
  return nextAuthSecret
}

function toSessionUser(user: AtlasUserRecord | null) {
  if (!user) {
    return null
  }

  return {
    email: user.email,
    full_name: user.full_name ?? null,
    id: user.id,
  } satisfies SessionUser
}

async function resolveSessionUser(input: {
  email?: string | null
  id?: string | null
}) {
  const user = input.id
    ? await findUserById(input.id)
    : input.email
      ? await findUserByEmail(input.email)
      : null

  return toSessionUser(user)
}

export async function getAuthenticatedUser() {
  const session = await auth()

  if (!session?.user?.id && !session?.user?.email) {
    return null
  }

  return resolveSessionUser({
    email: session.user?.email ?? null,
    id: session.user?.id ?? null,
  })
}

export async function getAuthenticatedUserFromRequest(request: NextRequest) {
  const token = await getToken({
    req: request,
    secret: getSessionSecret(),
  })

  if (!token) {
    return null
  }

  return resolveSessionUser({
    email: typeof token.email === 'string' ? token.email : null,
    id: typeof token.userId === 'string' ? token.userId : null,
  })
}
