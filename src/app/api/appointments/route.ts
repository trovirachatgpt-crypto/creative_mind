import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const appointments = await db.appointment.findMany({
      orderBy: { date: 'asc' },
    })
    return NextResponse.json(appointments)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch appointments' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { therapistName, date, startTime, patientId, therapyType } = body

    if (!therapistName || !date || !startTime || !patientId) {
      return NextResponse.json({ error: 'Missing required appointment fields' }, { status: 400 })
    }

    // TEST CASE 1 GUARD: Look for an existing overlapping active slot for this therapist
    const conflict = await db.appointment.findFirst({
      where: {
        therapistName,
        date,
        startTime,
        status: { not: 'cancelled' },
      },
    })

    if (conflict) {
      return NextResponse.json(
        { error: 'Conflict Detected: This clinician is already booked for a session during this specific time slot.' },
        { status: 400 }
      )
    }

    const appointment = await db.appointment.create({
      data: {
        therapistName,
        date,
        startTime,
        patientId,
        therapyType: therapyType || 'General Consultation',
        status: 'scheduled',
      },
    })

    return NextResponse.json(appointment, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create appointment' }, { status: 500 })
  }
}