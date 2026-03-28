import { auth, localGoogleCallbackUrl, providerMap } from '@/auth'
import { AuthLoginForm } from '@/components/auth-login-form'
import { AuthNavbar } from '@/components/auth-navbar'
import { redirect } from 'next/navigation'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    callbackUrl?: string
    error?: string
  }>
}) {
  const session = await auth()

  if (session?.user) {
    redirect('/protected')
  }

  const params = await searchParams
  const callbackUrl =
    typeof params?.callbackUrl === 'string' &&
    params.callbackUrl.startsWith('/')
      ? params.callbackUrl
      : '/protected'

  return (
    <div className="min-h-svh bg-[linear-gradient(180deg,#eff6ff_0%,#f8fafc_34%,#ffffff_100%)]">
      <AuthNavbar currentPage="login" />

      <main className="mx-auto flex min-h-[calc(100svh-128px)] max-w-7xl items-center justify-center px-6 py-10 md:px-10">
        <div className="w-full max-w-sm">
          <AuthLoginForm
            callbackUrl={callbackUrl}
            error={typeof params?.error === 'string' ? params.error : null}
            googleCallbackUrl={localGoogleCallbackUrl}
            providers={providerMap}
          />
        </div>
      </main>
    </div>
  )
}
