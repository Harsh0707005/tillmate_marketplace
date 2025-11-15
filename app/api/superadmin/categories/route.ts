import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET all categories
export async function GET() {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const categories = await prisma.category.findMany({
      include: {
        subcategories: true,
        _count: {
          select: { products: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ categories })
  } catch (error) {
    console.error('Get categories error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    )
  }
}

// POST create category
export async function POST(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, image } = await request.json()

    if (!name) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      )
    }

    const category = await prisma.category.create({
      data: {
        name,
        image: image || null,
      },
    })

    return NextResponse.json({ category }, { status: 201 })
  } catch (error: any) {
    console.error('Create category error:', error)
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Category with this name already exists' },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    )
  }
}

