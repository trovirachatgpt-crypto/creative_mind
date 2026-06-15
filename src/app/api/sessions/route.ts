import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const sessions = await db.therapySession.findMany({
      include: { patient: true },
      orderBy: { date: 'desc' }
    })
    return NextResponse.json({ sessions })
  } catch (error) {
    return NextResponse.json({ error: 'Fetch fault loading schema' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const session = await db.therapySession.create({ data: body })
    return NextResponse.json(session, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Save failure' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, status, ...updatePayload } = body

    if (!id) return NextResponse.json({ error: 'Session reference ID required' }, { status: 400 })

    // TEST CASE 6 GUARD: Check data states prior to mutations
    const existingNode = await db.therapySession.findUnique({ where: { id } })
    if (!existingNode) return NextResponse.json({ error: 'Session context node not found' }, { status: 404 })

    if (existingNode.status === 'completed' && status === 'completed') {
      return NextResponse.json(
        { error: 'Operation Blocked: This therapy session has already been processed and closed in the clinic ledger.' },
        { status: 400 }
      )
    }

    const updatedSession = await db.therapySession.update({
      where: { id },
      data: { status, ...updatePayload }
    })

    return NextResponse.json(updatedSession)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update session record' }, { status: 500 })
  }
}