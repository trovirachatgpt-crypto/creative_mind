'use client'

import React, { Suspense, useEffect } from 'react'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { AppHeader } from '@/components/layout/app-header'
import { LoginPage } from '@/components/layout/LoginPage'
import { ParentPortal } from '@/components/modules/parent-portal/ParentPortal'
import { useAppStore, type UserRole, type AuthUser } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import DashboardPage from '@/components/modules/dashboard/DashboardPage'

// Forces the Next.js Turbopack engine to treat the entire core application shell layout route as dynamic
export const dynamic = 'force-dynamic'

// Lazy-loaded module components
const PatientsPage = React.lazy(() => import('@/components/modules/patients/PatientsPage').then(m => ({ default: m.default })))
const PatientFormPage = React.lazy(() => import('@/components/modules/patients/PatientFormPage').then(m => ({ default: m.default })))
const PatientProfilePage = React.lazy(() => import('@/components/modules/patients/PatientProfilePage').then(m => ({ default: m.default })))
const PatientHistoryPage = React.lazy(() => import('@/components/modules/patient-history/PatientHistoryPage').then(m => ({ default: m.default })))
const PatientHistoryDetailsPage = React.lazy(() => import('@/components/modules/patient-history/PatientHistoryDetailsPage').then(m => ({ default: m.default })))
const AppointmentsPage = React.lazy(() => import('@/components/modules/appointments/AppointmentsPage').then(m => ({ default: m.default })))
const AppointmentFormPage = React.lazy(() => import('@/components/modules/appointments/AppointmentFormPage').then(m => ({ default: m.default })))
const PackagesPage = React.lazy(() => import('@/components/modules/packages/PackagesPage').then(m => ({ default: m.default })))
const PackageFormPage = React.lazy(() => import('@/components/modules/packages/PackageFormPage').then(m => ({ default: m.default })))
const SessionsPage = React.lazy(() => import('@/components/modules/sessions/SessionsPage').then(m => ({ default: m.default })))
const SessionFormPage = React.lazy(() => import('@/components/modules/sessions/SessionFormPage').then(m => ({ default: m.default })))
const AssessmentsPage = React.lazy(() => import('@/components/modules/assessments/AssessmentsPage').then(m => ({ default: m.default })))
const AssessmentFormPage = React.lazy(() => import('@/components/modules/assessments/AssessmentFormPage').then(m => ({ default: m.default })))
const BillingPage = React.lazy(() => import('@/components/modules/billing/BillingPage').then(m => ({ default: m.default })))
const InvoiceFormPage = React.lazy(() => import('@/components/modules/billing/InvoiceFormPage').then(m => ({ default: m.default })))
const PaymentsPage = React.lazy(() => import('@/components/modules/payments/PaymentsPage').then(m => ({ default: m.default })))
const PaymentFormPage = React.lazy(() => import('@/components/modules/payments/PaymentFormPage').then(m => ({ default: m.default })))
const EmployeesPage = React.lazy(() => import('@/components/modules/employees/EmployeesPage').then(m => ({ default: m.default })))
const EmployeeFormPage = React.lazy(() => import('@/components/modules/employees/EmployeeFormPage').then(m => ({ default: m.default })))
const AttendancePage = React.lazy(() => import('@/components/modules/hr/AttendancePage').then(m => ({ default: m.default })))
const LeavesPage = React.lazy(() => import('@/components/modules/hr/LeavesPage').then(m => ({ default: m.default })))
const LeaveFormPage = React.lazy(() => import('@/components/modules/hr/LeaveFormPage').then(m => ({ default: m.default })))
const PayrollPage = React.lazy(() => import('@/components/modules/hr/PayrollPage').then(m => ({ default: m.default })))
const PayrollFormPage = React.lazy(() => import('@/components/modules/hr/PayrollFormPage').then(m => ({ default: m.default })))
const ExpensesPage = React.lazy(() => import('@/components/modules/expenses/ExpensesPage').then(m => ({ default: m.default })))
const ExpenseFormPage = React.lazy(() => import('@/components/modules/expenses/ExpenseFormPage').then(m => ({ default: m.default })))
const ReportsPage = React.lazy(() => import('@/components/modules/reports/ReportsPage').then(m => ({ default: m.default })))
const LeadsPage = React.lazy(() => import('@/components/modules/leads/LeadsPage').then(m => ({ default: m.default })))
const LeadFormPage = React.lazy(() => import('@/components/modules/leads/LeadFormPage').then(m => ({ default: m.default })))
const WhatsAppLogsPage = React.lazy(() => import('@/components/modules/communication/WhatsAppLogsPage').then(m => ({ default: m.default })))
const SettingsPage = React.lazy(() => import('@/components/modules/settings/SettingsPage').then(m => ({ default: m.default })))
const UserManagementPage = React.lazy(() => import('@/components/modules/settings/UserManagementPage').then(m => ({ default: m.default })))
const ParentLoginPage = React.lazy(() => import('@/components/modules/parent-login/ParentLoginPage'))

function PageLoader() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
              </div>
              <Skeleton className="h-10 w-10 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  )
}

function PageContent({ page }: { page: string }) {
  switch (page) {
    case 'dashboard':
      return <DashboardPage />
    case 'parent-dashboard':
    case 'parent-appointments':
    case 'parent-sessions':
    case 'parent-assessments':
    case 'parent-payments':
      return <ParentPortal />
    case 'patients':
      return <Suspense fallback={<PageLoader />}><PatientsPage /></Suspense>
    case 'patient-form':
      return <Suspense fallback={<PageLoader />}><PatientFormPage /></Suspense>
    case 'patient-profile':
      return <Suspense fallback={<PageLoader />}><PatientProfilePage /></Suspense>
    case 'patient-history':
      return <Suspense fallback={<PageLoader />}><PatientHistoryPage /></Suspense>
    case 'patient-history-details':
      return <Suspense fallback={<PageLoader />}><PatientHistoryDetailsPage /></Suspense>
    case 'appointments':
      return <Suspense fallback={<PageLoader />}><AppointmentsPage /></Suspense>
    case 'appointment-form':
      return <Suspense fallback={<PageLoader />}><AppointmentFormPage /></Suspense>
    case 'packages':
      return <Suspense fallback={<PageLoader />}><PackagesPage /></Suspense>
    case 'package-form':
      return <Suspense fallback={<PageLoader />}><PackageFormPage /></Suspense>
    case 'sessions':
      return <Suspense fallback={<PageLoader />}><SessionsPage /></Suspense>
    case 'session-form':
      return <Suspense fallback={<PageLoader />}><SessionFormPage /></Suspense>
    case 'assessments':
      return <Suspense fallback={<PageLoader />}><AssessmentsPage /></Suspense>
    case 'assessment-form':
      return <Suspense fallback={<PageLoader />}><AssessmentFormPage /></Suspense>
    case 'billing':
      return <Suspense fallback={<PageLoader />}><BillingPage /></Suspense>
    case 'invoice-form':
      return <Suspense fallback={<PageLoader />}><InvoiceFormPage /></Suspense>
    case 'payments':
      return <Suspense fallback={<PageLoader />}><PaymentsPage /></Suspense>
    case 'payment-form':
      return <Suspense fallback={<PageLoader />}><PaymentFormPage /></Suspense>
    case 'employees':
      return <Suspense fallback={<PageLoader />}><EmployeesPage /></Suspense>
    case 'employee-form':
      return <Suspense fallback={<PageLoader />}><EmployeeFormPage /></Suspense>
    case 'parent-login':
      return (
        <Suspense fallback={<PageLoader />}>
          <ParentLoginPage />
        </Suspense>
      )
    case 'attendance':
      return <Suspense fallback={<PageLoader />}><AttendancePage /></Suspense>
    case 'leaves':
      return <Suspense fallback={<PageLoader />}><LeavesPage /></Suspense>
    case 'leave-form':
      return <Suspense fallback={<PageLoader />}><LeaveFormPage /></Suspense>
    case 'payroll':
      return <Suspense fallback={<PageLoader />}><PayrollPage /></Suspense>
    case 'payroll-form':
      return <Suspense fallback={<PageLoader />}><PayrollFormPage /></Suspense>
    case 'expenses':
      return <Suspense fallback={<PageLoader />}><ExpensesPage /></Suspense>
    case 'expense-form':
      return <Suspense fallback={<PageLoader />}><ExpenseFormPage /></Suspense>
    case 'reports':
      return <Suspense fallback={<PageLoader />}><ReportsPage /></Suspense>
    case 'leads':
      return <Suspense fallback={<PageLoader />}><LeadsPage /></Suspense>
    case 'lead-form':
      return <Suspense fallback={<PageLoader />}><LeadFormPage /></Suspense>
    case 'whatsapp-logs':
      return <Suspense fallback={<PageLoader />}><WhatsAppLogsPage /></Suspense>
    case 'settings':
      return <Suspense fallback={<PageLoader />}><SettingsPage /></Suspense>
    case 'user-management':
      return <Suspense fallback={<PageLoader />}><UserManagementPage /></Suspense>
    default:
      return <Suspense fallback={<PageLoader />}><DashboardPage /></Suspense>
  }
}

export default function Home() {
  const { currentPage, sidebarOpen, isAuthenticated, user, login, navigate } = useAppStore()
  const hasAccess = useAppStore((state) => state.hasAccess)

  // Auto-login from URL hash for demo/preview (e.g. #role=super_admin)
  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    const params = new URLSearchParams(hash)
    const role = params.get('role')
    if (role) {
      const accounts: Record<string, { email: string; password: string }> = {
        super_admin: { email: 'admin@creativemind.com', password: 'admin123' },
        admin: { email: 'admin1@creativemind.com', password: 'admin123' },
        receptionist: { email: 'reception1@creativemind.com', password: 'admin123' },
        therapist_speech: { email: 'speech1@creativemind.com', password: 'admin123' },
        therapist_ot: { email: 'ot1@creativemind.com', password: 'admin123' },
        therapist_behavioral: { email: 'behavioral1@creativemind.com', password: 'admin123' },
        therapist_remedial: { email: 'remedial1@creativemind.com', password: 'admin123' },
        psychologist: { email: 'psych1@creativemind.com', password: 'admin123' },
        parent: { email: 'parent1@creativemind.com', password: 'admin123' },
      }
      const account = accounts[role]
      if (account) {
        fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: account.email, password: account.password }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (data?.token && data?.user) {
              login(data.user as AuthUser, data.token)
            }
          })
          .catch((error) => {
            console.error('Auto-login failed:', error)
          })
          .finally(() => {
            window.history.replaceState(null, '', window.location.pathname)
          })
    }
  }
  }, [login])

  useEffect(() => {
    // FIXED: Safely bypass RBAC middleware interception for the parent provisioning manager page route
    if (currentPage === 'parent-login') return

    if (user && !hasAccess(currentPage)) {
      navigate('dashboard')
    }
  }, [user, currentPage, hasAccess, navigate])

  // If not authenticated, show login page
  if (!isAuthenticated || !user) {
    return <LoginPage />
  }

  return (
    <>
      <AppSidebar />
      <div className={cn('flex flex-col min-h-screen transition-all duration-300', sidebarOpen ? 'pl-[240px]' : 'pl-[60px]')}>
        <AppHeader />
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 lg:p-6">
            <PageContent page={currentPage} />
          </div>
        </main>
      </div>
    </>
  )
}