import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET);

export async function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const { pathname } = request.nextUrl;

  // 1. If the user is trying to access chat features but has no token, redirect to login
  if (pathname.startsWith('/chat')) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    try {
      // Verify token integrity
      await jwtVerify(token, SECRET);
      return NextResponse.next();
    } catch (err) {
      // Token invalid or expired
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('auth_token');
      return response;
    }
  }

  // 2. If an authenticated user tries to visit login/register, send them directly to the chat
  if (pathname === '/login' || pathname === '/register' || pathname === '/') {
    if (token) {
      try {
        await jwtVerify(token, SECRET);
        return NextResponse.redirect(new URL('/chat', request.url));
      } catch (err) {
        // Fall through to regular login page if token verification fails
      }
    }
  }

  return NextResponse.next();
}

// Config specifies which routes the middleware should execute on
export const config = {
  matcher: ['/', '/chat/:path*', '/login', '/register'],
};