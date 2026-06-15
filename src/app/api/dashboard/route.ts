import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSessionUser } from '@/lib/session'

// GET /api/dashboard
export async function GET(request: NextRequest) {
  try {
    const user = requireSessionUser(request)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    const startOfYear = new Date(today.getFullYear(), 0, 1)
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)

    const therapistOnly = user.role.startsWith('therapist')
    let assignedPatientIds: string[] = []

    if (therapistOnly) {
      const assignments = await db.appointment.findMany({
        where: { therapistId: user.name },
        select: { patientId: true },
      })
      assignedPatientIds = [...new Set(assignments.map((item) => item.patientId))]
    }

    const patientWhere = therapistOnly
      ? { id: { in: assignedPatientIds } }
      : {}
    const appointmentWhere = therapistOnly
      ? { therapistId: user.name }
      : {}
    const therapySessionWhere = therapistOnly
      ? { therapistName: user.name }
      : {}
    const revenueWhere = therapistOnly
      ? { patientId: { in: assignedPatientIds } }
      : {}
    const invoiceWhere = therapistOnly
      ? { patientId: { in: assignedPatientIds } }
      : {}

    const [
      totalPatients,
      activePatients,
      newPatientsThisMonth,
      todaysAppointments,
      weeklyAppointmentsRaw,
      completedSessionsRaw,
      cancelledAppointmentsRaw,
      totalAppointments,
      monthlyAppointments,
      todayPayments,
      monthPaymentsRaw,
      yearPaymentsRaw,
      pendingPaymentsRaw,
      totalEmployees,
      presentTodayRaw,
      onLeaveTodayRaw,
      monthExpensesRaw,
    ] = await Promise.all([
      therapistOnly
        ? db.patient.count({ where: patientWhere })
        : db.patient.count(),
      therapistOnly
        ? db.patient.count({ where: { ...patientWhere, status: 'active' } })
        : db.patient.count({ where: { status: 'active' } }),
      therapistOnly
        ? assignedPatientIds.length > 0
          ? db.patient.count({ where: { ...patientWhere, createdAt: { gte: startOfMonth } } })
          : Promise.resolve(0)
        : db.patient.count({ where: { createdAt: { gte: startOfMonth } } }),
      db.appointment.count({ where: { ...appointmentWhere, date: { gte: today } } }),
      db.appointment.count({ where: { ...appointmentWhere, date: { gte: weekAgo } } }),
      db.therapySession.count({ where: { ...therapySessionWhere, status: 'completed', date: { gte: startOfMonth } } }),
      db.appointment.count({ where: { ...appointmentWhere, status: { in: ['cancelled', 'no_show'] }, date: { gte: startOfMonth } } }),
      db.appointment.count({ where: appointmentWhere }),
      db.appointment.count({ where: { ...appointmentWhere, date: { gte: startOfMonth } } }),
      db.payment.aggregate({ where: { ...revenueWhere, date: { gte: today } }, _sum: { amount: true } }),
      db.payment.aggregate({ where: { ...revenueWhere, date: { gte: startOfMonth } }, _sum: { amount: true } }),
      db.payment.aggregate({ where: { ...revenueWhere, date: { gte: startOfYear } }, _sum: { amount: true } }),
      db.invoice.aggregate({ where: { ...invoiceWhere, status: { in: ['pending', 'partially_paid'] } }, _sum: { balanceDue: true } }),
      db.employee.count({ where: { status: 'active' } }),
      db.attendance.count({ where: { date: today, status: 'present' } }),
      db.attendance.count({ where: { date: today, status: { in: ['leave', 'absent'] } } }),
      db.expense.aggregate({ where: { date: { gte: startOfMonth } }, _sum: { totalAmount: true } }),
    ])

    const weeklyPayments = await db.payment.aggregate({
      where: { ...revenueWhere, date: { gte: weekAgo } },
      _sum: { amount: true },
    })

    const recentPatients = await db.patient.findMany({
      where: therapistOnly ? { id: { in: assignedPatientIds } } : {},
      orderBy: { createdAt: 'desc' },
      take: 5,
    })

    const upcomingAppointments = await db.appointment.findMany({
      where: {
        ...appointmentWhere,
        date: { gte: today },
        status: { in: ['scheduled', 'confirmed'] },
      },
      include: { patient: true },
      orderBy: { date: 'asc' },
      take: 5,
    })

    const monthRevenue = monthPaymentsRaw._sum.amount || 0
    const monthExpenses = monthExpensesRaw._sum.totalAmount || 0

    return NextResponse.json({
      patients: {
        total: totalPatients,
        active: activePatients,
        newThisMonth: newPatientsThisMonth,
      },
      appointments: {
        today: todaysAppointments,
        weekly: weeklyAppointmentsRaw,
        completedThisMonth: completedSessionsRaw,
        cancelledThisMonth: cancelledAppointmentsRaw,
        total: totalAppointments,
        monthly: monthlyAppointments,
      },
      revenue: {
        today: todayPayments._sum.amount || 0,
        weekly: weeklyPayments._sum.amount || 0,
        monthly: monthRevenue,
        yearly: yearPaymentsRaw._sum.amount || 0,
      },
      payments: {
        pending: pendingPaymentsRaw._sum.balanceDue || 0,
      },
      hr: {
        total: totalEmployees,
        presentToday: presentTodayRaw,
        onLeaveToday: onLeaveTodayRaw,
      },
      expenses: {
        monthly: monthExpenses,
        netProfit: monthRevenue - monthExpenses,
      },
      recentPatients,
      upcomingAppointments,
    })
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Dashboard error:', error)
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 })
  }
}
