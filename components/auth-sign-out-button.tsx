'use client'

import { useState, type ComponentProps } from 'react'
import { signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'

type ButtonProps = ComponentProps<typeof Button>

interface AuthSignOutButtonProps extends Omit<ButtonProps, 'onClick'> {
  callbackUrl?: string
}

export function AuthSignOutButton({
  callbackUrl = '/auth/login',
  children,
  disabled,
  ...props
}: AuthSignOutButtonProps) {
  const [isPending, setIsPending] = useState(false)

  return (
    <Button
      {...props}
      disabled={disabled || isPending}
      onClick={async () => {
        setIsPending(true)
        await signOut({ callbackUrl })
      }}
    >
      {isPending ? 'Signing out...' : (children ?? 'Sign Out')}
    </Button>
  )
}
