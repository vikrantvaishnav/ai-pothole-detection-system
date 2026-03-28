import { NextResponse, type NextRequest } from 'next/server'
import { USER_SESSION_COOKIE_NAME } from '@/lib/atlas/constants'

export async function updateSession(request: NextRequest) {
  if (
    request.nextUrl.pathname.startsWith('/protected') &&
    !request.cookies.get(USER_SESSION_COOKIE_NAME)?.value
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  return NextResponse.next({
    request,
  })
}
