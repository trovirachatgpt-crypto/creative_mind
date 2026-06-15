import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const [logs, total] = await Promise.all([
      db.whatsAppLog.findMany({
        orderBy: { sentAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.whatsAppLog.count(),
    ])

    return NextResponse.json({ logs, total, page, limit })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch WhatsApp logs' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const log = await db.whatsAppLog.create({
      data: {
        patientId: body.patientId,
        mobile: body.mobile,
        template: body.template,
        message: body.message,
        status: body.status || 'sent',
      },
    })
    return NextResponse.json(log, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to log WhatsApp message' }, { status: 500 })
  }
}
