import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET - List users with optional branch filter
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const branchId = searchParams.get('branchId')
    const role = searchParams.get('role')

    const where: Record<string, unknown> = {}
    if (branchId) where.branchId = branchId
    if (role) where.role = role

    const users = await db.user.findMany({
      where,
      include: {
        branch: {
          select: { id: true, name: true, code: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const safeUsers = users.map(({ password: _, ...user }) => user)
    return NextResponse.json(safeUsers)
  } catch (error) {
    console.error('User list error:', error)
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
  }
}

// POST - Create a new user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, name, phone, role, branchId, patientId, therapyType } = body

    if (!email || !password || !name || !role) {
      return NextResponse.json(
        { error: 'Email, password, name, and role are required' },
        { status: 400 }
      )
    }

    const existing = await db.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'A user with this email already exists' }, { status: 409 })
    }

    const user = await db.user.create({
      data: {
        email,
        password,
        name,
        phone,
        role,
        branchId: branchId || null,
        patientId: patientId || null,
        therapyType: therapyType || null,
      },
      include: {
        branch: {
          select: { id: true, name: true, code: true },
        },
      },
    })

    await db.activityLog.create({
      data: {
        userId: user.id,
        action: 'user_created',
        module: 'user_management',
        details: `User ${name} (${role}) created`,
      },
    })

    const { password: _, ...safeUser } = user
    return NextResponse.json(safeUser, { status: 201 })
  } catch (error) {
    console.error('User create error:', error)
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}

// PUT - Update a user
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, email, name, phone, role, branchId, patientId, therapyType, isActive, password } = body

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 })
    }

    if (email) {
      const existing = await db.user.findUnique({ where: { email } })
      if (existing && existing.id !== id) {
        return NextResponse.json({ error: 'A user with this email already exists' }, { status: 409 })
      }
    }

    const updateData: Record<string, unknown> = {}
    if (email !== undefined) updateData.email = email
    if (name !== undefined) updateData.name = name
    if (phone !== undefined) updateData.phone = phone
    if (role !== undefined) updateData.role = role
    if (branchId !== undefined) updateData.branchId = branchId || null
    if (patientId !== undefined) updateData.patientId = patientId || null
    if (therapyType !== undefined) updateData.therapyType = therapyType || null
    if (isActive !== undefined) updateData.isActive = isActive
    if (password !== undefined && password.length > 0) updateData.password = password

    const user = await db.user.update({
      where: { id },
      data: updateData,
      include: {
        branch: {
          select: { id: true, name: true, code: true },
        },
      },
    })

    const { password: _, ...safeUser } = user
    return NextResponse.json(safeUser)
  } catch (error) {
    console.error('User update error:', error)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

// DELETE - Delete a user
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 })
    }

    const user = await db.user.findUnique({ where: { id } })
    if (user?.role === 'super_admin') {
      return NextResponse.json({ error: 'Cannot delete Super Admin account' }, { status: 400 })
    }

    await db.user.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('User delete error:', error)
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 })
  }
}
