import { NextResponse } from 'next/server'
import { clearSuperAdminAuthCookie } from '@/lib/auth'

export async function POST() {
  await clearSuperAdminAuthCookie()
  return NextResponse.json({ success: true })
}

