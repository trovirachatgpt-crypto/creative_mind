import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    let settings = await db.centerSettings.findFirst()
    if (!settings) {
      settings = await db.centerSettings.create({
        data: { centerName: 'Creative Mind Child Development Center' },
      })
    }
    return NextResponse.json(settings)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) { 
  try {
    const body = await request.json()
    let settings = await db.centerSettings.findFirst()
    if (!settings) {
      settings = await db.centerSettings.create({ data: body })
    } else {
      settings = await db.centerSettings.update({ where: { id: settings.id }, data: body })
    }
    return NextResponse.json(settings)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}
