import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, unknown> = { isActive: true }
    if (search) where.name = { contains: search }

    const [packages, total] = await Promise.all([
      db.package.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      db.package.count({ where }),
    ])

    return NextResponse.json({ packages, total, page, limit })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch packages' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Create package template
    const pkg = await db.package.create({
      data: {
        name: body.name,
        therapyType: body.therapyType,
        sessionCount: body.sessionCount,
        sessionDuration: body.sessionDuration,
        amount: body.amount,
        discount: body.discount || 0,
        validityDays: body.validityDays || 30,
      },
    })

    return NextResponse.json(pkg, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create package' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...data } = body
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    const pkg = await db.package.update({ where: { id }, data })
    return NextResponse.json(pkg)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update package' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    await db.package.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete package' }, { status: 500 })
  }
}

// POST to assign package to patient
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { patientId, packageId, startDate, discountAmount } = body

    const pkg = await db.package.findUnique({ where: { id: packageId } })
    if (!pkg) return NextResponse.json({ error: 'Package not found' }, { status: 404 })

    const start = new Date(startDate || new Date())
    const end = new Date(start)
    end.setDate(end.getDate() + pkg.validityDays)

    const patientPackage = await db.patientPackage.create({
      data: {
        patientId,
        packageId,
        sessionsPurchased: pkg.sessionCount,
        totalAmount: pkg.amount,
        discountAmount: discountAmount || 0,
        netAmount: pkg.amount - (discountAmount || 0),
        startDate: start,
        endDate: end,
      },
    })

    return NextResponse.json(patientPackage, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to assign package' }, { status: 500 })
  }
}
