import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { sign } from "jsonwebtoken"
import { cookies } from "next/headers"

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secure_encryption_node_matrix_key"

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: "Missing required identifier fields" },
        { status: 400 }
      )
    }

    // 1. Check if the user exists in your SQLite / Prisma schema mapping
    const user = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    })

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials template validation profile" },
        { status: 401 }
      )
    }

    // 2. Perform credential check (Direct equality string check for development/presentation setups)
    if (user.password !== password) {
      return NextResponse.json(
        { error: "Invalid credentials template validation profile" },
        { status: 401 }
      )
    }

    // 3. Create the encrypted payload token
    const token = sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role,
        branchId: user.branchId 
      },
      JWT_SECRET,
      { expiresIn: "1d" }
    )

    // 4. Inject the session authentication cookie safely into user context headers
    const cookieStore = await cookies()
    cookieStore.set("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24, // 1 day validity scope
      path: "/",
    })

    // Return authorization success payload
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }
    })

  } catch (error) {
    console.error("Login route compilation fault:", error)
    return NextResponse.json(
      { error: "Internal Server Authorization Failure" },
      { status: 500 }
    )
  }
}