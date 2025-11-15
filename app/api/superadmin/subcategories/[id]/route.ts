import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET single subcategory
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const id = parseInt(params.id)
    const subcategory = await prisma.subcategory.findUnique({
      where: { id },
      include: {
        category: true,
        products: true,
      },
    })

    if (!subcategory) {
      return NextResponse.json(
        { error: 'Subcategory not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ subcategory })
  } catch (error) {
    console.error('Get subcategory error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch subcategory' },
      { status: 500 }
    )
  }
}

// PUT update subcategory
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const id = parseInt(params.id)
    const { name, image, categoryId } = await request.json()

    if (!name) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      )
    }

    const updateData: any = {
      name,
    }

    if (image !== undefined) {
      updateData.image = image
    }

    if (categoryId) {
      // Verify category exists
      const category = await prisma.category.findUnique({
        where: { id: parseInt(categoryId) },
      })
      if (!category) {
        return NextResponse.json(
          { error: 'Category not found' },
          { status: 404 }
        )
      }
      updateData.categoryId = parseInt(categoryId)
    }

    const subcategory = await prisma.subcategory.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
      },
    })

    return NextResponse.json({ subcategory })
  } catch (error: any) {
    console.error('Update subcategory error:', error)
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Subcategory not found' },
        { status: 404 }
      )
    }
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Subcategory with this name already exists' },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to update subcategory' },
      { status: 500 }
    )
  }
}

// DELETE subcategory
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const id = parseInt(params.id)

    await prisma.subcategory.delete({
      where: { id },
    })

    return NextResponse.json({ message: 'Subcategory deleted successfully' })
  } catch (error: any) {
    console.error('Delete subcategory error:', error)
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Subcategory not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to delete subcategory' },
      { status: 500 }
    )
  }
}

