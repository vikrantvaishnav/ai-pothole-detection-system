'use client'

import {
  signIn as nextAuthSignIn,
  signOut as nextAuthSignOut,
} from 'next-auth/react'
import { getAuthErrorMessage } from '@/lib/auth-error-messages'

export async function signUp(email: string, password: string, fullName: string) {
  const response = await fetch('/api/auth/sign-up', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      fullName,
      password,
    }),
  })

  const data = (await response.json().catch(() => null)) as {
    error?: string
    user?: unknown
  } | null

  if (!response.ok) {
    throw new Error(data?.error || 'Unable to create the account.')
  }

  const result = await nextAuthSignIn('credentials', {
    email,
    password,
    redirect: false,
  })

  if (!result?.ok) {
    throw new Error(getAuthErrorMessage(result?.error) || 'Unable to sign in.')
  }

  return data?.user ?? null
}

export async function signIn(email: string, password: string) {
  const result = await nextAuthSignIn('credentials', {
    email,
    password,
    redirect: false,
  })

  if (!result?.ok) {
    throw new Error(getAuthErrorMessage(result?.error) || 'Unable to sign in.')
  }

  return getCurrentUser()
}

export async function signOut() {
  const result = await nextAuthSignOut({
    callbackUrl: '/auth/login',
    redirect: false,
  })

  if (!result?.url) {
    throw new Error('Unable to sign out.')
  }
}

export async function getCurrentUser() {
  const response = await fetch('/api/auth/me', {
    cache: 'no-store',
  })

  const data = (await response.json().catch(() => null)) as {
    error?: string
    user?: unknown
  } | null

  if (!response.ok) {
    throw new Error(data?.error || 'Unable to load the current user.')
  }

  return data?.user ?? null
}

export async function getUserProfile() {
  return getCurrentUser()
}
