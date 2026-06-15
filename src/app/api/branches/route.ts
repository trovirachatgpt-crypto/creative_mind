import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET - List all branches
export async function GET() {
  try {
    const branches = await db.branch.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        _count: {
          select: {
            users: true,
            patients: true,
            employees: true,
          },
        },
      },
    })
    return NextResponse.json(branches)
  } catch (error) {
    console.error('Branch list error:', error)
    return NextResponse.json({ error: 'Failed to fetch branches' }, { status: 500 })
  }
}

// POST - Create a new branch
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, code, address, phone, email, city, state, pincode } = body

    if (!name || !code) {
      return NextResponse.json({ error: 'Branch name and code are required' }, { status: 400 })
    }

    const existing = await db.branch.findUnique({ where: { code } })
    if (existing) {
      return NextResponse.json({ error: 'Branch code already exists' }, { status: 409 })
    }

    const branch = await db.branch.create({
      data: { name, code, address, phone, email, city, state, pincode },
    })

    return NextResponse.json(branch, { status: 201 })
  } catch (error) {
    console.error('Branch create error:', error)
    return NextResponse.json({ error: 'Failed to create branch' }, { status: 500 })
  }
}

// PUT - Update a branch
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, code, address, phone, email, city, state, pincode, isActive } = body

    if (!id) {
      return NextResponse.json({ error: 'Branch ID is required' }, { status: 400 })
    }

    const branch = await db.branch.update({
      where: { id },
      data: { name, code, address, phone, email, city, state, pincode, isActive },
    })

    return NextResponse.json(branch)
  } catch (error) {
    console.error('Branch update error:', error)
    return NextResponse.json({ error: 'Failed to update branch' }, { status: 500 })
  }
}

// DELETE - Delete a branch
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Branch ID is required' }, { status: 400 })
    }

    const userCount = await db.user.count({ where: { branchId: id } })
    const patientCount = await db.patient.count({ where: { branchId: id } })

    if (userCount > 0 || patientCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete branch. It has ${userCount} users and ${patientCount} patients. Deactivate it instead.` },
        { status: 400 }
      )
    }

    await db.branch.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Branch delete error:', error)
    return NextResponse.json({ error: 'Failed to delete branch' }, { status: 500 })
  }
}
