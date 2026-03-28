'use client'

import { useState } from 'react'
import { Chrome, Github, Shield } from 'lucide-react'
import { signIn } from 'next-auth/react'
import { Button } from '@/components/ui/button'

interface AuthProviderButton {
  id: string
  name: string
}

interface AuthProviderButtonsProps {
  callbackUrl: string
  providers: AuthProviderButton[]
}

function getProviderIcon(providerId: string) {
  switch (providerId) {
    case 'github':
      return Github
    case 'google':
      return Chrome
    default:
      return Shield
  }
}

export function AuthProviderButtons({
  callbackUrl,
  providers,
}: AuthProviderButtonsProps) {
  const [activeProvider, setActiveProvider] = useState<string | null>(null)

  if (providers.length === 0) {
    return null
  }

  return (
    <div className="space-y-3">
      {providers.map((provider) => {
        const Icon = getProviderIcon(provider.id)
        const isPending = activeProvider === provider.id

        return (
          <Button
            key={provider.id}
            type="button"
            variant="outline"
            className="w-full justify-center border-slate-200 bg-white hover:bg-slate-50"
            disabled={activeProvider !== null}
            onClick={async () => {
              setActiveProvider(provider.id)
              await signIn(provider.id, { callbackUrl })
            }}
          >
            <Icon className="h-4 w-4" />
            {isPending ? 'Redirecting...' : `Continue with ${provider.name}`}
          </Button>
        )
      })}
    </div>
  )
}
