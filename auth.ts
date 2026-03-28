import { randomUUID } from 'crypto'
import type { NextApiRequest, NextApiResponse } from 'next'
import type { GetServerSidePropsContext } from 'next'
import { getServerSession, type NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import GitHubProvider from 'next-auth/providers/github'
import GoogleProvider from 'next-auth/providers/google'
import {
  createTimestamp,
  createUser,
  findUserByEmail,
  normalizeEmail,
  updateUserById,
} from '@/lib/atlas/database'
import { hashPassword, verifyPassword } from '@/lib/admin-password'

function firstDefinedEnv(names: string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim()
    if (value) {
      return value
    }
  }

  return ''
}

export const nextAuthSecret =
  firstDefinedEnv([
    'NEXTAUTH_SECRET',
    'AUTH_SECRET',
    'AUTH_SESSION_SECRET',
    'ADMIN_TOKEN_SECRET',
  ]) || 'local-dev-nextauth-secret'

const authBaseUrl =
  firstDefinedEnv(['NEXTAUTH_URL', 'AUTH_URL']) ||
  (process.env.NODE_ENV !== 'production' ? 'http://localhost:3000' : '')

const googleClientId = firstDefinedEnv([
  'GOOGLE_CLIENT_ID',
  'GOOGLE_ID',
  'AUTH_GOOGLE_ID',
])
const googleClientSecret = firstDefinedEnv([
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_SECRET',
  'AUTH_GOOGLE_SECRET',
])
const githubClientId = firstDefinedEnv(['GITHUB_ID', 'AUTH_GITHUB_ID'])
const githubClientSecret = firstDefinedEnv([
  'GITHUB_SECRET',
  'AUTH_GITHUB_SECRET',
])

function getOAuthCallbackUrl(providerId: string) {
  if (!authBaseUrl) {
    return null
  }

  try {
    return new URL(`/api/auth/callback/${providerId}`, authBaseUrl).toString()
  } catch {
    return null
  }
}

function isLocalUrl(value: string | null) {
  if (!value) {
    return false
  }

  try {
    const url = new URL(value)
    return url.hostname === 'localhost' || url.hostname === '127.0.0.1'
  } catch {
    return false
  }
}

const googleOAuthCallbackUrl = getOAuthCallbackUrl('google')

export const localGoogleCallbackUrl =
  googleClientId && googleClientSecret && isLocalUrl(googleOAuthCallbackUrl)
    ? googleOAuthCallbackUrl
    : null

async function syncOAuthUser(input: {
  email: string
  fullName?: string | null
}) {
  const email = normalizeEmail(input.email)
  const fullName = input.fullName?.trim() || null
  const existingUser = await findUserByEmail(email)
  const timestamp = createTimestamp()

  if (existingUser) {
    const update: Record<string, unknown> = {
      email,
      last_login_at: timestamp,
      updated_at: timestamp,
    }

    if (fullName && fullName !== existingUser.full_name) {
      update.full_name = fullName
    }

    await updateUserById(existingUser.id, update)

    return {
      ...existingUser,
      email,
      full_name: fullName ?? existingUser.full_name ?? null,
      last_login_at: timestamp,
      updated_at: timestamp,
    }
  }

  return createUser({
    email,
    full_name: fullName,
    password_hash: hashPassword(randomUUID()),
  })
}

const providers = [
  CredentialsProvider({
    credentials: {
      email: {
        label: 'Email',
        type: 'email',
      },
      password: {
        label: 'Password',
        type: 'password',
      },
    },
    async authorize(credentials) {
      const email =
        typeof credentials?.email === 'string' ? credentials.email.trim() : ''
      const password =
        typeof credentials?.password === 'string' ? credentials.password : ''

      if (!email || !password) {
        return null
      }

      const user = await findUserByEmail(email)

      if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
        return null
      }

      const timestamp = createTimestamp()
      await updateUserById(user.id, {
        email: normalizeEmail(email),
        last_login_at: timestamp,
        updated_at: timestamp,
      })

      return {
        email: user.email,
        id: user.id,
        name: user.full_name ?? user.email,
      }
    },
  }),
  ...(googleClientId && googleClientSecret
    ? [
        GoogleProvider({
          clientId: googleClientId,
          clientSecret: googleClientSecret,
        }),
      ]
    : []),
  ...(githubClientId && githubClientSecret
    ? [
        GitHubProvider({
          clientId: githubClientId,
          clientSecret: githubClientSecret,
        }),
      ]
    : []),
]

export const authOptions: NextAuthOptions = {
  callbacks: {
    async jwt({ account, profile, token, user }) {
      if (account?.provider) {
        token.provider = account.provider
      }

      if (account?.provider === 'credentials' && user?.id) {
        token.userId = user.id
      }

      if (account && account.provider !== 'credentials') {
        const email =
          typeof user?.email === 'string'
            ? normalizeEmail(user.email)
            : typeof token.email === 'string'
              ? normalizeEmail(token.email)
              : ''

        if (email) {
          const fullName =
            typeof user?.name === 'string'
              ? user.name
              : typeof profile?.name === 'string'
                ? profile.name
                : null

          const syncedUser = await syncOAuthUser({
            email,
            fullName,
          })

          token.email = syncedUser.email
          token.name = syncedUser.full_name ?? token.name
          token.userId = syncedUser.id
        }
      }

      if (!token.userId && typeof token.email === 'string') {
        const existingUser = await findUserByEmail(token.email)
        if (existingUser) {
          token.userId = existingUser.id
        }
      }

      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id =
          typeof token.userId === 'string' ? token.userId : undefined
        session.user.provider =
          typeof token.provider === 'string' ? token.provider : null
      }

      return session
    },
    async signIn({ account, profile, user }) {
      if (account?.provider === 'google') {
        const googleProfile = profile as { email_verified?: boolean } | null
        const emailVerified =
          typeof googleProfile?.email_verified === 'boolean'
            ? googleProfile.email_verified
            : true

        if (!emailVerified) {
          return '/auth/error?error=AccessDenied'
        }
      }

      if (account?.provider !== 'credentials' && !user.email) {
        return '/auth/error?error=AccessDenied'
      }

      return true
    },
  },
  pages: {
    error: '/auth/error',
    signIn: '/auth/login',
  },
  providers,
  secret: nextAuthSecret,
  session: {
    strategy: 'jwt',
  },
}

export const providerMap = providers
  .filter((provider) => provider.id !== 'credentials')
  .map((provider) => ({
    id: provider.id,
    name: provider.name,
  }))

export function auth(
  ...args:
    | [GetServerSidePropsContext['req'], GetServerSidePropsContext['res']]
    | [NextApiRequest, NextApiResponse]
    | []
) {
  return getServerSession(...args, authOptions)
}
