/**
 * ============================================================================
 * NEXT.JS 16 REQUEST PROXY: Route-Level Authentication Guard
 * FILE: src/proxy.ts
 * ============================================================================
 *
 * Ensures every protected dashboard page requires an active `mkataba_session`
 * HttpOnly cookie before rendering. Unauthenticated visitors are cleanly
 * redirected to `/auth/login?next=<encodedPath>`.
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'mkataba_session';

const PUBLIC_PATHS = [
  '/',
  '/auth/login',
  '/auth/change-password',
  '/auth/2fa/setup',
  '/auth/2fa/verify',
  '/auth/invite',
];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/icons') ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return true;
  }
  return false;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken || sessionToken.trim().length < 16) {
    const loginUrl = new URL('/auth/login', request.url);
    const nextPath = `${pathname}${search || ''}`;
    if (nextPath && nextPath !== '/') {
      loginUrl.searchParams.set('next', nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
