import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const patientId = searchParams.get('patientId') || ''
    const status = searchParams.get('status') || ''
    const type = searchParams.get('type') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, any> = {}
    if (patientId) where.patientId = patientId
    if (status) where.status = status
    if (type) where.type = type

    const [invoices, total] = await Promise.all([
      db.invoice.findMany({
        where,
        include: { 
          patient: { 
            select: { childName: true, patientId: true } 
          }, 
          invoiceItems: true 
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.invoice.count({ where }),
    ])

    const standardizedInvoices = invoices.map(inv => ({
      ...inv,
      subtotal: inv.subtotal || 0,
      totalAmount: inv.totalAmount || 0,
      discount: inv.discount || 0,
      status: inv.status?.toLowerCase() || 'pending',
    }))

    return NextResponse.json({ invoices: standardizedInvoices, total, page, limit })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch invoices' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { patientId, type, discount, gstApplicable, gstNumber, amountPaid, notes, items, subtotal: incomingSubtotal } = body

    if (!patientId) {
      return NextResponse.json({ error: 'Patient ID is required' }, { status: 400 })
    }

    const computedSubtotal = items && items.length > 0 
      ? items.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0)
      : Number(incomingSubtotal || 0)

    const disc = Number(discount || 0)
    
    if (computedSubtotal < 0 || disc < 0) {
      return NextResponse.json(
        { error: 'Financial Entry Fault: Amounts and discounts cannot be negative numbers.' },
        { status: 400 }
      )
    }

    const count = await db.invoice.count()
    const invoiceNo = `INV-${String(count + 1).padStart(4, '0')}`

    const cgstAmount = gstApplicable ? (computedSubtotal - disc) * 0.09 : 0
    const sgstAmount = gstApplicable ? (computedSubtotal - disc) * 0.09 : 0
    const calculatedTotal = computedSubtotal - disc + cgstAmount + sgstAmount
    const paid = Number(amountPaid || 0)
    const due = calculatedTotal - paid

    let statusLabel = 'pending'
    if (due <= 0) statusLabel = 'paid'
    else if (paid > 0) statusLabel = 'partially_paid'

    // FIXED: Stripped out unknown arguments like totalAmountRaw to comply with schema.prisma
    const invoice = await db.invoice.create({
      data: {
        invoiceNo,
        patientId,
        date: new Date(),
        type: type || 'invoice',
        subtotal: computedSubtotal,
        discount: disc,
        gstApplicable: gstApplicable || false,
        gstNumber: gstNumber || null,
        cgst: cgstAmount,
        sgst: sgstAmount,
        totalAmount: calculatedTotal,
        amountPaid: paid,
        balanceDue: due,
        paymentMode: body.paymentMode || 'cash',
        status: statusLabel,
        notes: notes || null,
        invoiceItems: {
          create: items && items.length > 0
            ? items.filter((i: any) => i.description.trim()).map((i: any) => ({
                description: i.description,
                quantity: Number(i.quantity) || 1,
                rate: Number(i.rate) || 0,
                amount: Number(i.amount) || 0,
              }))
            : [{
                description: 'Clinical Services Rendering',
                quantity: 1,
                rate: computedSubtotal,
                amount: computedSubtotal,
              }]
        }
      },
      include: { invoiceItems: true }
    })

    return NextResponse.json(invoice, { status: 201 })
  } catch (error) {
    console.error('Invoice Creation Runtime Fault:', error)
    return NextResponse.json({ error: 'Failed to build database invoice entry rules' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    
    if (db.invoiceItem) {
      await db.invoiceItem.deleteMany({ where: { invoiceId: id } })
    }
    await db.invoice.delete({ where: { id } })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to purge invoice registry lines' }, { status: 500 })
  }
}