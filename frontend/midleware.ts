// middleware.ts — đặt ở ROOT (ngang với app/)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtDecode } from 'jwt-decode';

interface JwtPayload {
  sub: string;
  role?: string;
  superAdmin?: boolean;
  exp: number;
}

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const path  = request.nextUrl.pathname;

  const isProtected = path.startsWith('/dashboard') || path.startsWith('/requests') || path.startsWith('/approvals') || path.startsWith('/profile') || path.startsWith('/admin') || path === '/docs';
  const isAuthPage  = path === '/login' || path === '/register'
    || path.startsWith('/reset-password');
  const isAdminPage = path.startsWith('/admin');

  if (isProtected && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (isAuthPage && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Check token hết hạn
  if (token) {
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      const isExpired = decoded.exp * 1000 < Date.now();

      if (isExpired) {
        const res = NextResponse.redirect(new URL('/login', request.url));
        res.cookies.delete('token');
        return res;
      }

      // Chỉ admin tổng (ADMIN + superAdmin) vào được /admin
      if (isAdminPage) {
        const isSuperAdmin = decoded.role === 'ADMIN' && decoded.superAdmin === true;
        if (!isSuperAdmin) {
          return NextResponse.redirect(new URL('/dashboard', request.url));
        }
      }

    } catch {
      const res = NextResponse.redirect(new URL('/login', request.url));
      res.cookies.delete('token');
      return res;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/requests/:path*', '/approvals', '/profile', '/admin/:path*', '/docs', '/login', '/register', '/reset-password']
};