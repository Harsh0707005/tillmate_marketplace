import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET all visibility toggles
export async function GET() {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get or create visibility toggles
    const toggleKeys = [
      { key: 'physical_items_enabled', label: 'Physical Items', description: 'Enable/disable physical items visibility' },
      { key: 'digital_items_enabled', label: 'Digital Items', description: 'Enable/disable digital items visibility' },
      { key: 'gift_cards_enabled', label: 'Gift Cards', description: 'Enable/disable gift cards visibility (under digital)' },
      { key: 'topups_enabled', label: 'Mobile Topups', description: 'Enable/disable mobile topups visibility (under digital)' },
    ]

    const toggles = await Promise.all(
      toggleKeys.map(async ({ key, label, description }) => {
        let toggle = await prisma.toggle.findUnique({
          where: { key },
        })

        if (!toggle) {
          toggle = await prisma.toggle.create({
            data: {
              key,
              label,
              description,
              enabled: true, // Default to enabled
            },
          })
        }

        return toggle
      })
    )

    return NextResponse.json({ toggles })
  } catch (error) {
    console.error('Get visibility toggles error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch visibility toggles' },
      { status: 500 }
    )
  }
}

// PUT update visibility toggle
export async function PUT(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { key, enabled } = body

    if (!key || typeof enabled !== 'boolean') {
      return NextResponse.json(
        { error: 'key and enabled (boolean) are required' },
        { status: 400 }
      )
    }

    // Get or create the toggle
    let toggle = await prisma.toggle.findUnique({
      where: { key },
    })

    if (!toggle) {
      toggle = await prisma.toggle.create({
        data: {
          key,
          enabled,
        },
      })
    } else {
      toggle = await prisma.toggle.update({
        where: { key },
        data: { enabled },
      })
    }

    return NextResponse.json({ toggle })
  } catch (error) {
    console.error('Update visibility toggle error:', error)
    return NextResponse.json(
      { error: 'Failed to update visibility toggle' },
      { status: 500 }
    )
  }
}

