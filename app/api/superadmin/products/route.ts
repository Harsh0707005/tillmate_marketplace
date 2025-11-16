import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET all products
export async function GET(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const categoryId = searchParams.get('categoryId')
    const subcategoryId = searchParams.get('subcategoryId')

    const where: any = {}
    if (categoryId) where.categoryId = parseInt(categoryId)
    if (subcategoryId) where.subcategoryId = parseInt(subcategoryId)

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        subcategory: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ products })
  } catch (error) {
    console.error('Get products error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}

// POST create product
export async function POST(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, image, description, price, categoryId, subcategoryId } =
      await request.json()

    if (!name || !image || !description || price === undefined || !categoryId || !subcategoryId) {
      return NextResponse.json(
        {
          error:
            'Name, image, description, price, categoryId, and subcategoryId are required',
        },
        { status: 400 }
      )
    }

    // Verify category and subcategory exist
    const category = await prisma.category.findUnique({
      where: { id: parseInt(categoryId) },
    })
    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const subcategory = await prisma.subcategory.findUnique({
      where: { id: parseInt(subcategoryId) },
    })
    if (!subcategory) {
      return NextResponse.json(
        { error: 'Subcategory not found' },
        { status: 404 }
      )
    }

    // Verify subcategory belongs to category
    if (subcategory.categoryId !== parseInt(categoryId)) {
      return NextResponse.json(
        { error: 'Subcategory does not belong to the specified category' },
        { status: 400 }
      )
    }

    const product = await prisma.product.create({
      data: {
        name,
        image,
        description,
        price: parseFloat(price) || 0,
        categoryId: parseInt(categoryId),
        subcategoryId: parseInt(subcategoryId),
      },
      include: {
        category: true,
        subcategory: true,
      },
    })

    return NextResponse.json({ product }, { status: 201 })
  } catch (error: any) {
    console.error('Create product error:', error)
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    )
  }
}

