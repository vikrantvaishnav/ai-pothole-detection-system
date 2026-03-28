import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getAuthErrorMessage } from '@/lib/auth-error-messages'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams
  const errorCode =
    typeof params?.error === 'string' ? params.error : undefined
  const errorMessage = getAuthErrorMessage(errorCode)

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">
                Sorry, something went wrong.
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {errorMessage || 'An unspecified authentication error occurred.'}
              </p>
              {errorCode ? (
                <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400">
                  {errorCode}
                </p>
              ) : null}
              <div className="mt-6">
                <Button asChild className="w-full">
                  <Link href="/auth/login">Return to sign in</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
