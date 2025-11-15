import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: { key: string } }
) {
  try {
    const { key } = params;
    const toggle = await prisma.toggle.findUnique({
      where: { key },
      select: { enabled: true }
    });

    return NextResponse.json({
      enabled: toggle?.enabled ?? false
    });
  } catch (error) {
    console.error('Error getting feature flag:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
