import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const patients = await db.patient.findMany({ orderBy: { createdAt: 'desc' } })
    return NextResponse.json({ patients })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to query profile indices' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { childName, mobile, dob, gender } = body

    // TEST CASE 4 GUARD: Strict schema field validation checkpoints
    if (!childName?.trim() || !mobile?.trim() || !dob?.trim()) {
      return NextResponse.json(
        { error: 'Registration Blocked: Missing mandatory parameters. Child Name, Parent Mobile, and DOB are required.' },
        { status: 400 }
      )
    }

    const count = await db.patient.count()
    const computedCode = `CM-${(count + 1001).toString()}`

    const patient = await db.patient.create({
      data: {
        patientId: computedCode,
        childName: childName.trim(),
        mobile: mobile.trim(),
        dob: new Date(dob),
        gender: gender || 'Not Specified',
        status: 'Active',
      },
    })

    return NextResponse.json(patient, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Database execution failure saving patient profile' }, { status: 500 })
  }
}