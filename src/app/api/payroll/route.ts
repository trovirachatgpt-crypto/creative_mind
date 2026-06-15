import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId') || ''
    const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : new Date().getMonth() + 1
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear()
    const status = searchParams.get('status') || ''

    const where: Record<string, unknown> = { month, year }
    if (employeeId) where.employeeId = employeeId
    if (status) where.status = status

    const [records, total] = await Promise.all([
      db.payrollRecord.findMany({
        where,
        include: { employee: { select: { name: true, employeeId: true, designation: true, department: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      db.payrollRecord.count({ where }),
    ])

    const summary = await db.payrollRecord.aggregate({
      where,
      _sum: { totalEarnings: true, totalDeductions: true, netSalary: true },
    })

    return NextResponse.json({
      records,
      total,
      summary: {
        totalEarnings: summary._sum.totalEarnings || 0,
        totalDeductions: summary._sum.totalDeductions || 0,
        totalNetSalary: summary._sum.netSalary || 0,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch payroll' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { employeeId, month, year, ...salaryData } = body

    const totalEarnings = (salaryData.basicSalary || 0) + (salaryData.hra || 0) + (salaryData.allowances || 0) + (salaryData.incentives || 0) + (salaryData.bonus || 0)
    const totalDeductions = (salaryData.leaveDeduction || 0) + (salaryData.pf || 0) + (salaryData.esi || 0) + (salaryData.professionalTax || 0) + (salaryData.advanceRecovery || 0)
    const netSalary = totalEarnings - totalDeductions

    const record = await db.payrollRecord.upsert({
      where: { employeeId_month_year: { employeeId, month, year } },
      create: {
        employeeId, month, year,
        basicSalary: salaryData.basicSalary || 0,
        hra: salaryData.hra || 0,
        allowances: salaryData.allowances || 0,
        incentives: salaryData.incentives || 0,
        bonus: salaryData.bonus || 0,
        totalEarnings,
        leaveDeduction: salaryData.leaveDeduction || 0,
        pf: salaryData.pf || 0,
        esi: salaryData.esi || 0,
        professionalTax: salaryData.professionalTax || 0,
        advanceRecovery: salaryData.advanceRecovery || 0,
        totalDeductions,
        netSalary,
        status: salaryData.status || 'draft',
      },
      update: {
        basicSalary: salaryData.basicSalary || 0,
        hra: salaryData.hra || 0,
        allowances: salaryData.allowances || 0,
        incentives: salaryData.incentives || 0,
        bonus: salaryData.bonus || 0,
        totalEarnings,
        leaveDeduction: salaryData.leaveDeduction || 0,
        pf: salaryData.pf || 0,
        esi: salaryData.esi || 0,
        professionalTax: salaryData.professionalTax || 0,
        advanceRecovery: salaryData.advanceRecovery || 0,
        totalDeductions,
        netSalary,
        status: salaryData.status,
      },
    })

    return NextResponse.json(record, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to process payroll' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...data } = body
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    const record = await db.payrollRecord.update({ where: { id }, data })
    return NextResponse.json(record)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update payroll' }, { status: 500 })
  }
}
