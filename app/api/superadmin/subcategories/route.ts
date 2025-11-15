import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET all subcategories
export async function GET(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const categoryId = searchParams.get('categoryId')

    const where = categoryId ? { categoryId: parseInt(categoryId) } : {}

    const subcategories = await prisma.subcategory.findMany({
      where,
      include: {
        category: true,
        _count: {
          select: { products: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ subcategories })
  } catch (error) {
    console.error('Get subcategories error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch subcategories' },
      { status: 500 }
    )
  }
}

// POST create subcategory
export async function POST(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, image, categoryId } = await request.json()

    if (!name || !categoryId) {
      return NextResponse.json(
        { error: 'Name and categoryId are required' },
        { status: 400 }
      )
    }

    // Verify category exists
    const category = await prisma.category.findUnique({
      where: { id: parseInt(categoryId) },
    })

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const subcategory = await prisma.subcategory.create({
      data: {
        name,
        image: image || null,
        categoryId: parseInt(categoryId),
      },
      include: {
        category: true,
      },
    })

    return NextResponse.json({ subcategory }, { status: 201 })
  } catch (error: any) {
    console.error('Create subcategory error:', error)
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Subcategory with this name already exists in this category' },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to create subcategory' },
      { status: 500 }
    )
  }
}

