const AUTH_ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: 'Access was denied for this sign-in attempt.',
  Callback: 'The authentication callback could not be completed.',
  Configuration: 'Authentication is not configured correctly on the server.',
  CredentialsSignin: 'Invalid email or password.',
  Default: 'Unable to complete authentication right now.',
  OAuthAccountNotLinked:
    'This email is already linked to a different sign-in method.',
  OAuthCallback: 'The OAuth callback failed. Please try again.',
  OAuthCreateAccount: 'We could not finish creating your OAuth account.',
  OAuthSignin: 'We could not start the OAuth sign-in flow.',
  SessionRequired: 'Please sign in to continue.',
}

export function getAuthErrorMessage(error?: string | null) {
  if (!error) {
    return null
  }

  return AUTH_ERROR_MESSAGES[error] ?? error.replace(/[_+]/g, ' ')
}
