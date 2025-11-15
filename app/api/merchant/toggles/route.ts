import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/merchant/toggles
export async function GET() {
  try {
    const toggles = await prisma.toggle.findMany({ orderBy: { key: 'asc' } })
    return NextResponse.json({ success: true, data: toggles })
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 })
  }
}

// POST /api/merchant/toggles
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { key, label, description, enabled } = body
    if (!key) return NextResponse.json({ success: false, error: 'key is required' }, { status: 400 })
    const created = await prisma.toggle.create({ data: { key, label, description, enabled: !!enabled } })
    return NextResponse.json({ success: true, data: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 })
  }
}

// PUT /api/merchant/toggles
export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { id, key, label, description, enabled } = body
    if (!id) return NextResponse.json({ success: false, error: 'id is required' }, { status: 400 })
    const updated = await prisma.toggle.update({ where: { id }, data: { key, label, description, enabled: !!enabled } })
    return NextResponse.json({ success: true, data: updated })
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 })
  }
}

// DELETE /api/merchant/toggles
export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get('id')
    if (!id) return NextResponse.json({ success: false, error: 'id query required' }, { status: 400 })
    await prisma.toggle.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 })
  }
}
