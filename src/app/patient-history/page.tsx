import { getSessionUser } from "@/lib/session"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import PatientHistoryPageClient from "@/components/modules/patient-history/PatientHistoryPage"

// Forces Next.js to bypass static generation and evaluate permission states live on every request
export const dynamic = 'force-dynamic'

export default async function PatientHistoryServerLayoutPage() {
  // FIXED: Resolve the header state natively before parsing user configuration matrices
  const incomingHeaders = await headers()
  const session = await getSessionUser({ headers: incomingHeaders })

  // FIXED: Simplified the permission conditional statement check to avoid casting issues
  if (!session) {
    redirect('/dashboard?error=unauthorized_security_node_clearance')
  }

  const roleString = String(session.role).toUpperCase()
  
  // Granting clearance checks comfortably
  if (roleString !== 'SUPER_ADMIN' && roleString !== 'ADMIN' && !roleString.startsWith('THERAPIST')) {
    redirect('/dashboard?error=unauthorized_security_node_clearance')
  }

  return <PatientHistoryPageClient />
}