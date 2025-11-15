import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
)

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

export async function createToken(payload: { merchantId: number; email: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET)
}

export async function verifyToken(token: string) {
  try {
    const verified = await jwtVerify(token, JWT_SECRET)
    return verified.payload as { merchantId: number; email: string }
  } catch {
    return null
  }
}

export async function getMerchantFromRequest(): Promise<{ merchantId: number; email: string } | null> {
  const cookieStore = cookies()
  const token = cookieStore.get('merchant_token')?.value
  
  if (!token) return null
  
  return verifyToken(token)
}

export async function setAuthCookie(token: string) {
  const cookieStore = cookies()
  cookieStore.set('merchant_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })
}

export async function clearAuthCookie() {
  const cookieStore = cookies()
  cookieStore.delete('merchant_token')
}

// Helper function for middleware to verify token from request cookies
// This works with NextRequest from Next.js middleware
export async function verifyTokenFromRequest(request: { cookies: { get: (name: string) => { value: string } | undefined } }): Promise<{ merchantId: number; email: string } | null> {
  const tokenCookie = request.cookies.get('merchant_token')
  if (!tokenCookie || !tokenCookie.value) return null

  return verifyToken(tokenCookie.value)
}

// Super Admin Auth Functions
export async function createSuperAdminToken(payload: { superAdminId: number; email: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET)
}

export async function getSuperAdminFromRequest(): Promise<{ superAdminId: number; email: string } | null> {
  const cookieStore = cookies()
  const token = cookieStore.get('superadmin_token')?.value
  
  if (!token) return null
  
  try {
    const verified = await jwtVerify(token, JWT_SECRET)
    return verified.payload as { superAdminId: number; email: string }
  } catch {
    return null
  }
}

export async function setSuperAdminAuthCookie(token: string) {
  const cookieStore = cookies()
  cookieStore.set('superadmin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })
}

export async function clearSuperAdminAuthCookie() {
  const cookieStore = cookies()
  cookieStore.delete('superadmin_token')
}

// Helper function for middleware to verify super admin token from request
export async function verifySuperAdminTokenFromRequest(request: { cookies: { get: (name: string) => { value: string } | undefined } }): Promise<{ superAdminId: number; email: string } | null> {
  const tokenCookie = request.cookies.get('superadmin_token')
  if (!tokenCookie || !tokenCookie.value) return null

  try {
    const verified = await jwtVerify(tokenCookie.value, JWT_SECRET)
    return verified.payload as { superAdminId: number; email: string }
  } catch {
    return null
  }
}
