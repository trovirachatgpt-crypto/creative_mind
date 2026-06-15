import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSessionUser } from '@/lib/session'

// GET /api/patients/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireSessionUser(request)
    const { id } = await params
    const patient = await db.patient.findUnique({ where: { id } })
    if (!patient) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (user.role.startsWith('therapist')) {
      const assigned = await db.appointment.findFirst({
        where: { patientId: id, therapistId: user.name },
      })
      if (!assigned) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
      }
    }

    const [packages, appointments, sessions, assessments, payments, invoices] = await Promise.all([
      db.patientPackage.findMany({
        where: { patientId: id },
        include: { package: true },
        orderBy: { createdAt: 'desc' },
      }),
      db.appointment.findMany({
        where: { patientId: id },
        orderBy: { date: 'desc' },
        take: 20,
      }),
      db.therapySession.findMany({
        where: { patientId: id },
        orderBy: { date: 'desc' },
        take: 20,
      }),
      db.assessment.findMany({
        where: { patientId: id },
        orderBy: { scheduledDate: 'desc' },
      }),
      db.payment.findMany({
        where: { patientId: id },
        orderBy: { date: 'desc' },
      }),
      db.invoice.findMany({
        where: { patientId: id },
        orderBy: { date: 'desc' },
      }),
    ])

    const totalPackageAmount = packages.reduce((sum, p) => sum + p.netAmount, 0)
    const totalSessionsCompleted = sessions.filter(s => s.status === 'completed').length
    const totalSessionsPurchased = packages.reduce((sum, p) => sum + p.sessionsPurchased, 0)
    const totalAmountPaid = payments.reduce((sum, p) => sum + p.amount, 0)
    const pendingAmount = totalPackageAmount - totalAmountPaid
    const nextAppointment = appointments.find(a => a.status === 'scheduled' || a.status === 'confirmed')

    return NextResponse.json({
      patient,
      packages,
      appointments,
      sessions,
      assessments,
      payments,
      invoices,
      summary: {
        totalPackageAmount,
        totalSessionsCompleted,
        totalSessionsPurchased,
        sessionsRemaining: totalSessionsPurchased - totalSessionsCompleted,
        totalAmountPaid,
        pendingAmount: Math.max(0, pendingAmount),
        nextAppointment,
        lastAppointment: appointments[0],
      },
    })
  } catch (error) {
    console.error('Patient profile error:', error)
    return NextResponse.json({ error: 'Failed to load patient profile' }, { status: 500 })
  }
}
