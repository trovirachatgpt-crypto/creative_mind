import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const department = searchParams.get('department') || ''
    const status = searchParams.get('status') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, unknown> = {}
    if (search) where.OR = [
      { name: { contains: search } },
      { employeeId: { contains: search } },
      { mobile: { contains: search } },
    ]
    if (department) where.department = department
    if (status) where.status = status

    const [employees, total] = await Promise.all([
      db.employee.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.employee.count({ where }),
    ])

    return NextResponse.json({ employees, total, page, limit })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch employees' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const lastEmp = await db.employee.findFirst({ orderBy: { createdAt: 'desc' }, select: { employeeId: true } })
    let nextNum = 1
    if (lastEmp?.employeeId) {
      const num = parseInt(lastEmp.employeeId.replace('EMP-', ''))
      if (!isNaN(num)) nextNum = num + 1
    }

    const employee = await db.employee.create({
      data: {
        employeeId: `EMP-${String(nextNum).padStart(4, '0')}`,
        name: body.name,
        designation: body.designation,
        department: body.department,
        mobile: body.mobile,
        email: body.email,
        joinDate: body.joinDate ? new Date(body.joinDate) : null,
        basicSalary: body.basicSalary || 0,
        hra: body.hra || 0,
        allowances: body.allowances || 0,
        photo: body.photo,
        aadhaar: body.aadhaar,
        pan: body.pan,
        resumeUrl: body.resumeUrl,
        address: body.address,
        bankName: body.bankName,
        bankAccount: body.bankAccount,
        bankIfsc: body.bankIfsc,
      },
    })

    return NextResponse.json(employee, { status: 201 })
  } catch (error) {
    console.error('Employee create error:', error)
    return NextResponse.json({ error: 'Failed to create employee' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...data } = body
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    const employee = await db.employee.update({
      where: { id },
      data: { ...data, joinDate: data.joinDate ? new Date(data.joinDate) : undefined },
    })
    return NextResponse.json(employee)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update employee' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    await db.employee.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete employee' }, { status: 500 })
  }
}
