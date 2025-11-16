import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyTokenFromRequest, verifySuperAdminTokenFromRequest } from '@/lib/auth';

// Public routes that don't require authentication
const publicRoutes = [
  '/merchant/login',
  '/merchant/register',
  '/admin/login',
  '/admin/register',
  '/superadmin/login',
];

// Public API routes that don't require authentication
const publicApiRoutes = [
  '/api/merchant/login',
  '/api/merchant/register',
  '/api/admin/login',
  '/api/admin/register',
  '/api/superadmin/login',
  '/api/webhooks/stripe',
  '/api/products',
  '/api/categories/public',
];

// This function can be marked `async` if using `await` inside
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static files and Next.js internals
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/api/_next/')
  ) {
    return NextResponse.next();
  }

  // Check if it's a public route FIRST (before checking authentication)
  const isPublicRoute = publicRoutes.some(route => pathname === route || pathname.startsWith(route + '/'));
  const isPublicApiRoute = publicApiRoutes.some(route => pathname === route || pathname.startsWith(route + '/'));

  // If it's a public route, allow access immediately
  if (isPublicRoute || isPublicApiRoute) {
    // Special handling for Stripe webhook
    if (pathname.startsWith('/api/webhooks/stripe')) {
      return NextResponse.next({
        request: {
          ...request,
        },
      });
    }
    return NextResponse.next();
  }

  // Check if it's a super admin route (but NOT the login page, which is already handled above)
  if (pathname.startsWith('/superadmin') || pathname.startsWith('/api/superadmin')) {
    const superAdmin = await verifySuperAdminTokenFromRequest(request);
    
    if (!superAdmin) {
      // Redirect to super admin login if not authenticated
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const loginUrl = new URL('/superadmin/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    
    // Super admin is authenticated, allow access
    return NextResponse.next();
  }

  // For all other routes, check merchant authentication
  const merchant = await verifyTokenFromRequest(request);

  if (!merchant) {
    // Redirect to merchant login if not authenticated
    const loginUrl = new URL('/merchant/login', request.url);
    // Add the original URL as a redirect parameter so we can redirect back after login
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // User is authenticated, allow access
  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
