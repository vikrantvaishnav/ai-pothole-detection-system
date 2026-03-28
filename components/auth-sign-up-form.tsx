'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { AuthProviderButtons } from '@/components/auth-provider-buttons'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getAuthErrorMessage } from '@/lib/auth-error-messages'

interface AuthProviderButton {
  id: string
  name: string
}

interface AuthSignUpFormProps {
  callbackUrl: string
  googleCallbackUrl?: string | null
  providers: AuthProviderButton[]
}

function toAppPath(url: string, fallback: string) {
  try {
    const resolved = new URL(url, window.location.origin)
    return `${resolved.pathname}${resolved.search}${resolved.hash}` || fallback
  } catch {
    return fallback
  }
}

export function AuthSignUpForm({
  callbackUrl,
  googleCallbackUrl,
  providers,
}: AuthSignUpFormProps) {
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsLoading(true)
    setError(null)

    if (password !== repeatPassword) {
      setError('Passwords do not match.')
      setIsLoading(false)
      return
    }

    try {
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

      const payload = (await response.json().catch(() => null)) as {
        error?: string
      } | null

      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to create the account.')
      }

      const result = await signIn('credentials', {
        callbackUrl,
        email,
        password,
        redirect: false,
      })

      if (!result?.ok || !result.url) {
        throw new Error(getAuthErrorMessage(result?.error) || 'Unable to sign in.')
      }

      router.push(toAppPath(result.url, callbackUrl))
      router.refresh()
    } catch (signUpError: unknown) {
      setError(
        signUpError instanceof Error
          ? signUpError.message
          : 'An error occurred while creating the account.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-2xl">Sign up</CardTitle>
        <CardDescription>
          Create an account with email and password or jump in with Google or
          GitHub.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSignUp}>
          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="full-name">Full Name</Label>
              <Input
                id="full-name"
                type="text"
                placeholder="Your name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="repeat-password">Repeat Password</Label>
              <Input
                id="repeat-password"
                type="password"
                required
                value={repeatPassword}
                onChange={(event) => setRepeatPassword(event.target.value)}
              />
            </div>
            {error ? <p className="text-sm text-red-500">{error}</p> : null}
            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700"
              disabled={isLoading}
            >
              {isLoading ? 'Creating an account...' : 'Sign up'}
            </Button>
          </div>
        </form>

        {providers.length > 0 ? (
          <>
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
                Or continue with
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>
            <AuthProviderButtons callbackUrl={callbackUrl} providers={providers} />
            {googleCallbackUrl ? (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                Google Cloud must allow this exact redirect URI:
                <code className="mt-2 block break-all rounded bg-white/80 px-2 py-1 font-mono text-[11px] text-amber-950">
                  {googleCallbackUrl}
                </code>
              </div>
            ) : null}
          </>
        ) : (
          <p className="mt-6 text-xs leading-5 text-slate-500">
            Add your Google and GitHub OAuth keys to enable one-click sign-up.
          </p>
        )}

        <div className="mt-4 text-center text-sm">
          Already have an account?{' '}
          <Link href="/auth/login" className="underline underline-offset-4">
            Login
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
