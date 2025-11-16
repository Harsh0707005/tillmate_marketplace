import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, createToken, setAuthCookie } from '@/lib/auth'
import { sendEmail, getWelcomeEmailTemplate } from '@/lib/email'

export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json()

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    // Check if merchant already exists
    const existing = await (prisma as any).merchant.findUnique({
      where: { email },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Merchant with this email already exists' },
        { status: 409 }
      )
    }

    // Hash password and create merchant
    const hashedPassword = await hashPassword(password)
    const merchant = await (prisma as any).merchant.create({
      data: {
        name,
        email,
        password: hashedPassword,
        wallet: 0,
      },
    })

    // Create token
    const token = await createToken({ merchantId: merchant.id, email: merchant.email })
    await setAuthCookie(token)

    // Send welcome email (non-blocking)
    try {
      const emailHtml = getWelcomeEmailTemplate({
        merchantName: merchant.name,
        merchantEmail: merchant.email,
      })

      await sendEmail({
        to: merchant.email,
        subject: 'Welcome to Tillmate Marketplace!',
        html: emailHtml,
      })

      console.log('Welcome email sent successfully to:', merchant.email)
    } catch (emailError: any) {
      // Log email error but don't fail the registration
      console.error('Failed to send welcome email:', emailError)
    }

    return NextResponse.json({
      success: true,
      merchant: {
        id: merchant.id,
        name: merchant.name,
        email: merchant.email,
        wallet: merchant.wallet,
      },
    })
  } catch (error: any) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Failed to register merchant' },
      { status: 500 }
    )
  }
}
