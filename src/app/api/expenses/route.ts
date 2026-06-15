import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') || ''
    const status = searchParams.get('status') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, unknown> = {}
    if (category) where.category = category
    if (status) where.status = status

    const [expenses, total, summary] = await Promise.all([
      db.expense.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.expense.count({ where }),
      db.expense.aggregate({ _sum: { totalAmount: true, gst: true }, where }),
    ])

    return NextResponse.json({
      expenses,
      total,
      page,
      limit,
      totalExpense: summary._sum.totalAmount || 0,
      totalGst: summary._sum.gst || 0,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch expenses' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const totalAmount = (body.amount || 0) + (body.gst || 0)

    const expense = await db.expense.create({
      data: {
        date: body.date ? new Date(body.date) : new Date(),
        category: body.category,
        vendor: body.vendor,
        description: body.description,
        amount: body.amount,
        gst: body.gst || 0,
        totalAmount,
        paymentMode: body.paymentMode,
        billUrl: body.billUrl,
        status: body.status || 'pending',
      },
    })
    return NextResponse.json(expense, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create expense' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...data } = body
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    const totalAmount = (data.amount || 0) + (data.gst || 0)
    const expense = await db.expense.update({
      where: { id },
      data: { ...data, totalAmount, date: data.date ? new Date(data.date) : undefined },
    })
    return NextResponse.json(expense)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update expense' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    await db.expense.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 })
  }
}
