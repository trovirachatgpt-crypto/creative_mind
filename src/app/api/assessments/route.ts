import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const patientId = searchParams.get('patientId') || ''
    const type = searchParams.get('type') || ''
    const status = searchParams.get('status') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, unknown> = {}
    if (patientId) where.patientId = patientId
    if (type) where.type = type
    if (status) where.status = status

    const [assessments, total] = await Promise.all([
      db.assessment.findMany({
        where,
        include: { patient: { select: { childName: true, patientId: true } } },
        orderBy: { scheduledDate: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.assessment.count({ where }),
    ])

    return NextResponse.json({ assessments, total, page, limit })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch assessments' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const assessment = await db.assessment.create({
      data: {
        patientId: body.patientId,
        type: body.type,
        scheduledDate: new Date(body.scheduledDate),
        status: body.status || 'scheduled',
        therapistName: body.therapistName,
        findings: body.findings,
        recommendations: body.recommendations,
        reportUrl: body.reportUrl,
        notes: body.notes,
      },
    })
    return NextResponse.json(assessment, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create assessment' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...data } = body
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    const assessment = await db.assessment.update({
      where: { id },
      data: { ...data, scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : undefined },
    })
    return NextResponse.json(assessment)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update assessment' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    await db.assessment.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete assessment' }, { status: 500 })
  }
}
