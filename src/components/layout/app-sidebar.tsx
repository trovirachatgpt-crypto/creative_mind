'use client'

import React from 'react'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useAppStore, roleLabels, type AppPage, type UserRole } from '@/store/app-store'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Package,
  Activity,
  ClipboardCheck,
  Receipt,
  CreditCard,
  DollarSign,
  UserCog,
  Clock,
  FileText,
  Wallet,
  BarChart3,
  Phone,
  MessageSquare,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
  Printer, // 👈 Added standard printer icon from lucide-react
  Home,
  CalendarCheck,
  BookOpen,
  FileBarChart,
  CreditCardIcon,
  Stethoscope,
  Brain,
  BabyIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface NavItem {
  label: string
  icon: React.ReactNode
  page: AppPage
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const fullNavGroups: NavGroup[] = [
  {
    title: 'Main',
    items: [
      { label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, page: 'dashboard' },
    ],
  },
  {
    title: 'Clinical',
    items: [
      { label: 'Patients', icon: <Users className="h-4 w-4" />, page: 'patients' },
      { label: 'Patient History', icon: <FileText className="h-4 w-4" />, page: 'patient-history' },
      { label: 'Appointments', icon: <CalendarDays className="h-4 w-4" />, page: 'appointments' },
      { label: 'Packages', icon: <Package className="h-4 w-4" />, page: 'packages' },
      { label: 'Therapy Sessions', icon: <Activity className="h-4 w-4" />, page: 'sessions' },
      { label: 'Assessments', icon: <ClipboardCheck className="h-4 w-4" />, page: 'assessments' },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Billing & Invoices', icon: <Receipt className="h-4 w-4" />, page: 'billing' },
      { label: 'Payments', icon: <CreditCard className="h-4 w-4" />, page: 'payments' },
      { label: 'Expenses', icon: <DollarSign className="h-4 w-4" />, page: 'expenses' },
      // 👇 FIXED: Added dedicated 4th Finance nav node item line link element comfortably
      { label: 'Print Statements', icon: <Printer className="h-4 w-4" />, page: 'finance-print-summary' },
    ],
  },
  {
    title: 'Human Resources',
    items: [
      { label: 'Employees', icon: <UserCog className="h-4 w-4" />, page: 'employees' },
      { label: 'Parent Login', icon: <Users className="h-4 w-4" />, page: 'parent-login' },
      { label: 'Attendance', icon: <Clock className="h-4 w-4" />, page: 'attendance' },
      { label: 'Leaves', icon: <FileText className="h-4 w-4" />, page: 'leaves' },
      { label: 'Payroll', icon: <Wallet className="h-4 w-4" />, page: 'payroll' },
    ],
  },
  {
    title: 'Reports & Communication',
    items: [
      { label: 'Reports', icon: <BarChart3 className="h-4 w-4" />, page: 'reports' },
      { label: 'Leads & Inquiries', icon: <Phone className="h-4 w-4" />, page: 'leads' },
      { label: 'WhatsApp Logs', icon: <MessageSquare className="h-4 w-4" />, page: 'whatsapp-logs' },
    ],
  },
  {
    title: 'Admin',
    items: [
      { label: 'Settings', icon: <Settings className="h-4 w-4" />, page: 'settings' },
      { label: 'User Management', icon: <Shield className="h-4 w-4" />, page: 'user-management' },
    ],
  },
]

const adminNavGroups: NavGroup[] = [
  { title: 'Main', items: [{ label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, page: 'dashboard' }] },
  {
    title: 'Clinical',
    items: [
      { label: 'Patients', icon: <Users className="h-4 w-4" />, page: 'patients' },
      { label: 'Patient History', icon: <FileText className="h-4 w-4" />, page: 'patient-history' },
      { label: 'Appointments', icon: <CalendarDays className="h-4 w-4" />, page: 'appointments' },
      { label: 'Packages', icon: <Package className="h-4 w-4" />, page: 'packages' },
      { label: 'Therapy Sessions', icon: <Activity className="h-4 w-4" />, page: 'sessions' },
      { label: 'Assessments', icon: <ClipboardCheck className="h-4 w-4" />, page: 'assessments' },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Billing & Invoices', icon: <Receipt className="h-4 w-4" />, page: 'billing' },
      { label: 'Payments', icon: <CreditCard className="h-4 w-4" />, page: 'payments' },
      { label: 'Expenses', icon: <DollarSign className="h-4 w-4" />, page: 'expenses' },
      // 👇 FIXED: Added dedicated 4th Finance nav node item line link element comfortably here too
      { label: 'Print Statements', icon: <Printer className="h-4 w-4" />, page: 'finance-print-summary' },
    ],
  },
  {
    title: 'Communication',
    items: [
      { label: 'Reports', icon: <BarChart3 className="h-4 w-4" />, page: 'reports' },
      { label: 'Leads & Inquiries', icon: <Phone className="h-4 w-4" />, page: 'leads' },
      { label: 'WhatsApp Logs', icon: <MessageSquare className="h-4 w-4" />, page: 'whatsapp-logs' },
    ],
  },
  {
    title: 'Admin',
    items: [
      { label: 'Settings', icon: <Settings className="h-4 w-4" />, page: 'settings' },
      { label: 'User Management', icon: <Shield className="h-4 w-4" />, page: 'user-management' },
    ],
  },
]

const receptionistNavGroups: NavGroup[] = [
  { title: 'Main', items: [{ label: 'My Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, page: 'dashboard' }] },
  {
    title: 'Reception',
    items: [
      { label: 'My Patients', icon: <Users className="h-4 w-4" />, page: 'patients' },
      { label: 'Patient History', icon: <FileText className="h-4 w-4" />, page: 'patient-history' },
      { label: 'My Appointments', icon: <CalendarDays className="h-4 w-4" />, page: 'appointments' },
      { label: 'Mark Attendance', icon: <Clock className="h-4 w-4" />, page: 'attendance' },
      { label: 'Apply Leave', icon: <FileText className="h-4 w-4" />, page: 'leaves' },
    ],
  },
]

const therapistNavGroups: NavGroup[] = [
  { title: 'Main', items: [{ label: 'My Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, page: 'dashboard' }] },
  {
    title: 'My Work',
    items: [
      { label: 'My Patients', icon: <Users className="h-4 w-4" />, page: 'patients' },
      { label: 'Patient History', icon: <FileText className="h-4 w-4" />, page: 'patient-history' },
      { label: 'My Appointments', icon: <CalendarDays className="h-4 w-4" />, page: 'appointments' },
      { label: 'Therapy Sessions', icon: <Activity className="h-4 w-4" />, page: 'sessions' },
      { label: 'Mark Attendance', icon: <Clock className="h-4 w-4" />, page: 'attendance' },
      { label: 'Apply Leave', icon: <FileText className="h-4 w-4" />, page: 'leaves' },
    ],
  },
]

const psychologistNavGroups: NavGroup[] = [
  { title: 'Main', items: [{ label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, page: 'dashboard' }] },
  {
    title: 'Assessments',
    items: [
      { label: 'Patients', icon: <Users className="h-4 w-4" />, page: 'patients' },
      { label: 'Patient History', icon: <FileText className="h-4 w-4" />, page: 'patient-history' },
      { label: 'Appointments', icon: <CalendarDays className="h-4 w-4" />, page: 'appointments' },
      { label: 'Assessments', icon: <ClipboardCheck className="h-4 w-4" />, page: 'assessments' },
      { label: 'Reports', icon: <BarChart3 className="h-4 w-4" />, page: 'reports' },
    ],
  },
]

const parentNavGroups: NavGroup[] = [
  { title: 'My Portal', items: [{ label: 'Home', icon: <Home className="h-4 w-4" />, page: 'parent-dashboard' }] },
  {
    title: 'My Child',
    items: [
      { label: 'Appointments', icon: <CalendarCheck className="h-4 w-4" />, page: 'parent-appointments' },
      { label: 'Therapy Notes', icon: <BookOpen className="h-4 w-4" />, page: 'parent-sessions' },
      { label: 'Assessment Reports', icon: <FileBarChart className="h-4 w-4" />, page: 'parent-assessments' },
      { label: 'Payments & Invoices', icon: <CreditCardIcon className="h-4 w-4" />, page: 'parent-payments' },
    ],
  },
]

function getNavGroups(role: UserRole): NavGroup[] {
  if (role === 'super_admin') return fullNavGroups
  if (role === 'admin') return adminNavGroups
  if (role === 'receptionist') return receptionistNavGroups
  if (role === 'psychologist') return psychologistNavGroups
  if (role === 'parent') return parentNavGroups
  return therapistNavGroups
}

function getRoleIcon(role: UserRole) {
  switch (role) {
    case 'super_admin': return <Shield className="h-3.5 w-3.5" />
    case 'admin': return <UserCog className="h-3.5 w-3.5" />
    case 'parent': return <BabyIcon className="h-3.5 w-3.5" />
    case 'psychologist': return <Brain className="h-3.5 w-3.5" />
    default: return <Stethoscope className="h-3.5 w-3.5" />
  }
}

const pageSubsets: Record<string, string[]> = {
  patients: ['patient-form', 'patient-profile'],
  'patient-history': ['patient-history-details'],
  appointments: ['appointment-form'],
  packages: ['package-form'],
  sessions: ['session-form'],
  assessments: ['assessment-form'],
  billing: ['invoice-form'],
  payments: ['payment-form'],
  employees: ['employee-form'],
  leaves: ['leave-form'],
  payroll: ['payroll-form'],
  expenses: ['expense-form'],
  leads: ['lead-form'],
}

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { currentPage, sidebarOpen, setSidebarOpen, navigate, user, currentBranch } = useAppStore()

  if (!user) return null

  const activePage = pathname?.startsWith('/patient-history') ? 'patient-history' : currentPage
  const navGroups = getNavGroups(user.role)
  const showBranchBadge = user.role !== 'super_admin' && currentBranch

  return (
    <aside
      style={{ position: 'fixed', left: 0, top: 0, backgroundColor: '#01D3C5' }}
      className={cn(
        'z-40 h-screen flex flex-col transition-all duration-300',
        'border-r border-black/10 shadow-[2px_0_12px_rgba(0,0,0,0.08)]',
        sidebarOpen ? 'w-[240px]' : 'w-[60px]'
      )}
    >
      {/* ── Brand Header ───────────────────────────────── */}
      <div
        className={cn(
          'flex shrink-0 items-center border-b border-black/10',
          sidebarOpen ? 'h-16 px-3 gap-2.5' : 'h-16 justify-center'
        )}
      >
        {sidebarOpen ? (
          <>
            <div className="shrink-0 w-9 h-9 flex items-center justify-center overflow-hidden rounded-lg">
              <Image
                src="/logo.png"
                alt="Creative Mind Logo"
                width={36}
                height={36}
                className="object-cover w-full h-full"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                style={{ letterSpacing: '0.01em' }}
                className="text-[13px] font-bold text-[#002320] leading-tight truncate"
              >
                Creative Mind
              </span>
              <span
                style={{ letterSpacing: '0.08em' }}
                className="text-[9px] font-semibold text-[#003d39]/70 uppercase leading-tight truncate mt-px"
              >
                Child Dev Center
              </span>
            </div>
          </>
        ) : (
          <div className="w-8 h-8 flex items-center justify-center overflow-hidden rounded-lg">
            <Image
              src="/logo.png"
              alt="Creative Mind Logo"
              width={32}
              height={32}
              className="object-cover w-full h-full"
            />
          </div>
        )}
      </div>

      {/* ── Role / Branch ──────────────────────────────── */}
      {sidebarOpen ? (
        <div className="shrink-0 px-3 py-2.5 border-b border-black/8 space-y-1.5">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-black/10">
            <span className="text-[#002320]/70 shrink-0">{getRoleIcon(user.role)}</span>
            <span className="text-[11px] font-semibold text-[#002320] tracking-wide truncate">
              {roleLabels[user.role]}
            </span>
          </div>
          {showBranchBadge && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/[0.07]">
              <span className="text-[10px] shrink-0">📍</span>
              <span className="text-[10px] font-medium text-[#002320]/80 truncate">
                {currentBranch.name}
                <span className="opacity-50 ml-1">({currentBranch.code})</span>
              </span>
            </div>
          )}
          {!showBranchBadge && user.role === 'super_admin' && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/[0.07]">
              <span className="text-[10px] shrink-0">🌐</span>
              <span className="text-[10px] font-medium text-[#002320]/80">All Branches</span>
            </div>
          )}
        </div>
      ) : (
        <div className="shrink-0 flex justify-center py-2 border-b border-black/8">
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-black/12 text-[#002320]/70 cursor-default">
                {getRoleIcon(user.role)}
              </div>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs font-medium">
              {roleLabels[user.role]}
            </TooltipContent>
          </Tooltip>
        </div>
      )}

      {/* ── Navigation ─────────────────────────────────── */}
      <ScrollArea className="flex-1 overflow-y-auto">
        <nav className="px-2 py-2 space-y-0.5">
          {navGroups.map((group, groupIdx) => (
            <React.Fragment key={group.title}>
              {groupIdx > 0 && (
                <div className="my-2.5 mx-1 h-px bg-black/10" />
              )}
              {sidebarOpen && (
                <p
                  style={{ letterSpacing: '0.10em' }}
                  className="px-2.5 pt-1.5 pb-1 text-[9px] font-bold uppercase text-[#002320]/50 select-none"
                >
                  {group.title}
                </p>
              )}
              {!sidebarOpen && groupIdx > 0 && <div className="my-1" />}

              {group.items.map((item) => {
                const subsets = pageSubsets[item.page] || []
                const isActive = activePage === item.page || subsets.includes(activePage)

                const button = (
                  <button
                    key={item.page}
                    onClick={() => navigate(item.page)}
                    className={cn(
                      'group/item relative flex w-full items-center rounded-lg transition-all duration-150 outline-none',
                      sidebarOpen ? 'gap-2.5 px-2.5 py-[7px]' : 'justify-center py-2',
                      isActive
                        ? 'bg-white/[0.28] text-[#002320] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                        : 'text-[#002320]/75 hover:bg-black/[0.09] hover:text-[#002320]'
                    )}
                  >
                    {/* Active left bar decoration block pointer line */}
                    {isActive && sidebarOpen && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[55%] rounded-r-full bg-[#002320]/60" />
                    )}
                    <span
                      className={cn(
                        'shrink-0 transition-opacity',
                        isActive ? 'opacity-90' : 'opacity-50 group-hover/item:opacity-75'
                      )}
                    >
                      {item.icon}
                    </span>
                    {sidebarOpen && (
                      <span className="truncate text-[12.5px] font-medium leading-none">
                        {item.label}
                      </span>
                    )}
                  </button>
                )

                if (!sidebarOpen) {
                  return (
                    <Tooltip key={item.page} delayDuration={0}>
                      <TooltipTrigger asChild>{button}</TooltipTrigger>
                      <TooltipContent side="right" className="text-xs font-medium">
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                  )
                }

                return button
              })}
            </React.Fragment>
          ))}
        </nav>
      </ScrollArea>

      {/* ── Collapse toggle ─────────────────────────────── */}
      <div className="shrink-0 border-t border-black/10 p-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="w-full h-8 justify-center text-[#002320]/45 hover:text-[#002320]/80 hover:bg-black/10 transition-colors duration-150"
        >
          {sidebarOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </Button>
      </div>
    </aside>
  )
}