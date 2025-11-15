import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  // Skip middleware for non-API routes
  if (!request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // Handle Stripe webhook
  if (request.nextUrl.pathname.startsWith('/api/webhooks/stripe')) {
    // We'll handle the webhook in the API route with raw body
    return NextResponse.next({
      request: {
        ...request,
        // This ensures the body is available as a stream
        body: request.body,
      },
    });
  }

  // Continue with the request for other API routes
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
