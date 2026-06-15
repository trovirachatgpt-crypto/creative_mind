import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import {
  Users,
  CalendarDays,
  IndianRupee,
  Activity,
  CreditCard,
  Package,
  Search,
  Bell,
  MessageCircle,
  ChevronRight,
  ChevronDown,
  UserPlus,
  ClipboardList,
  CalendarPlus,
  Wallet,
  BarChart2,
  Clock,
  FileText,
} from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore, roleLabels } from '@/store/app-store'
import { authFetch } from '@/lib/api-client'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
interface DashboardData {
  patients: { total: number; active: number; newThisMonth: number }
  appointments: {
    today: number
    weekly: number
    completedThisMonth: number
    cancelledThisMonth: number
    total?: number
    monthly?: number
  }
  revenue: { today: number; weekly: number; monthly: number; yearly: number }
  payments: { pending: number }
  hr: { total: number; presentToday: number; onLeaveToday: number }
  expenses: { monthly: number; netProfit: number }
  recentPatients: {
    id: string
    patientId: string
    childName: string
    gender: string
    dateOfBirth: string
    mobile: string
    diagnosis: string
    status: string
    createdAt: string
  }[]
  upcomingAppointments: {
    id: string
    date: string
    startTime: string
    endTime: string
    status: string
    title: string
    patient: { childName: string; patientId: string }
  }[]
}

// ─────────────────────────────────────────────
// MOCK DATA
// ─────────────────────────────────────────────
const therapyDonutData = [
  { name: 'Speech Therapy', value: 12, percent: '29%', color: '#3B82F6' },
  { name: 'Occupational Therapy', value: 10, percent: '24%', color: '#22C55E' },
  { name: 'Behavioral Therapy', value: 8, percent: '19%', color: '#A855F7' },
  { name: 'Remedial Therapy', value: 7, percent: '17%', color: '#F97316' },
  { name: 'Assessment', value: 5, percent: '11%', color: '#EC4899' },
]

const therapistData = [
  { name: 'Anjali OT', role: 'Occupational Therapist', utilization: 90, color: '#22C55E', initials: 'AO' },
  { name: 'Rohit ST', role: 'Speech Therapist', utilization: 80, color: '#3B82F6', initials: 'RS' },
  { name: 'Pooja BT', role: 'Behavioral Therapist', utilization: 65, color: '#A855F7', initials: 'PB' },
  { name: 'Neha RT', role: 'Remedial Therapist', utilization: 60, color: '#F97316', initials: 'NR' },
]

const scheduleData = [
  { time: '09:00 AM', therapy: 'Speech Therapy', therapist: 'Ayush', status: 'Confirmed', statusColor: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { time: '10:00 AM', therapy: 'Occupational Therapy', therapist: 'Viraj', status: 'Confirmed', statusColor: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { time: '11:00 AM', therapy: 'Behavioral Therapy', therapist: 'Riya', status: 'Pending', statusColor: 'text-amber-600 bg-amber-50 border-amber-200' },
  { time: '12:00 PM', therapy: 'Remedial Therapy', therapist: 'Kabir', status: 'Confirmed', statusColor: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { time: '02:00 PM', therapy: 'Assessment', therapist: 'Ananya', status: 'Pending', statusColor: 'text-amber-600 bg-amber-50 border-amber-200' },
]

const sessionSummarySparklines = {
  total: [20, 40, 35, 50, 45, 60, 55, 70],
  completed: [18, 35, 30, 45, 40, 55, 50, 65],
  cancelled: [2, 3, 4, 2, 5, 3, 4, 2],
  noShow: [5, 8, 6, 10, 7, 9, 8, 11],
}

const recentPaymentsData = [
  { name: 'Ayush Sharma', therapy: 'Speech Therapy (24 Sessions)', date: '10 Jun 2025', amount: '₹17,000', status: 'Paid', initials: 'AS' },
  { name: 'Viraj Singh', therapy: 'Occupational Therapy (12 Sessions)', date: '10 Jun 2025', amount: '₹9,000', status: 'Paid', initials: 'VS' },
  { name: 'Riya Patel', therapy: 'Behavioral Therapy (8 Sessions)', date: '10 Jun 2025', amount: '₹8,000', status: 'Paid', initials: 'RP' },
]

const expiringPackagesData = [
  { name: 'Ayush Sharma', packageName: 'Speech Therapy', daysLeft: 5, progress: 85, initials: 'AS', tagColor: 'bg-blue-100 text-blue-700', progressColor: 'bg-red-500' },
  { name: 'Riya Patel', packageName: 'Behavioral Therapy', daysLeft: 6, progress: 70, initials: 'RP', tagColor: 'bg-purple-100 text-purple-700', progressColor: 'bg-orange-500' },
  { name: 'Kabir Verma', packageName: 'Remedial Therapy', daysLeft: 7, progress: 60, initials: 'KV', tagColor: 'bg-orange-100 text-orange-700', progressColor: 'bg-yellow-500' },
]

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

// Mini sparkline SVG
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data)
  const min = Math.min(...data)
  const w = 80
  const h = 32
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w
      const y = h - ((v - min) / (max - min || 1)) * h
      return `${x},${y}`
    })
    .join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Avatar circle
function Avatar({ initials, size = 'md' }: { initials: string; size?: 'sm' | 'md' }) {
  const sz = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm'
  const colors = ['bg-blue-100 text-blue-700', 'bg-purple-100 text-purple-700', 'bg-green-100 text-green-700', 'bg-orange-100 text-orange-700', 'bg-pink-100 text-pink-700']
  const colorIdx = initials.charCodeAt(0) % colors.length
  return (
    <div className={`${sz} ${colors[colorIdx]} rounded-full flex items-center justify-center font-semibold flex-shrink-0`}>
      {initials}
    </div>
  )
}

// ─────────────────────────────────────────────
// KPI HERO CARD
// ─────────────────────────────────────────────
function KpiCard({
  title,
  value,
  icon: Icon,
  gradient,
  linkLabel,
  onClick,
}: {
  title: string
  value: string
  icon: React.ElementType
  gradient: string
  linkLabel: string
  onClick?: () => void
}) {
  return (
    <div onClick={onClick} className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-md ${gradient} flex flex-col justify-between min-h-[130px] cursor-pointer group transition-transform hover:scale-105 active:scale-95`}>
      {/* decorative circles */}
      <div className="absolute -right-5 -top-5 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
      <div className="absolute right-4 -bottom-8 w-20 h-20 rounded-full bg-white/5 pointer-events-none" />

      <div className="flex items-start justify-between relative z-10">
        <p className="text-sm font-medium text-white/90 leading-snug max-w-[120px]">{title}</p>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>

      <p className="text-3xl font-bold tracking-tight relative z-10 mt-1">{value}</p>

      <div className="flex items-center gap-1 text-xs text-white/80 font-medium relative z-10 group-hover:text-white transition-colors mt-1">
        <span>{linkLabel}</span>
        <ChevronRight className="h-3 w-3" />
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// CUSTOM DONUT LABEL
// ─────────────────────────────────────────────
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl shadow-lg px-3 py-2 text-sm">
        <p className="font-semibold text-gray-800">{payload[0].name}</p>
        <p className="text-gray-500">{payload[0].value} sessions</p>
      </div>
    )
  }
  return null
}

// ─────────────────────────────────────────────
// MAIN DASHBOARD
// ─────────────────────────────────────────────
export default function DashboardPage() {
  const { user, navigate } = useAppStore()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentDate] = useState(new Date())
  const [employees, setEmployees] = useState<any[]>([])
  const [recentPayments, setRecentPayments] = useState<any[]>([])
  const [expiringPackages, setExpiringPackages] = useState<any[]>([])
  const [sessions, setSessions] = useState<any[]>([])

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await authFetch('/api/dashboard')
        if (res.ok) {
          const json = await res.json()
          setData(json)
        }
      } catch (err) {
        console.error('Failed to fetch dashboard:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  // Fetch additional data for enhanced functionality
  useEffect(() => {
    async function fetchAdditionalData() {
      try {
        const [empRes, payRes, sessRes] = await Promise.all([
          fetch('/api/employees?limit=100&department=Therapist'),
          fetch('/api/payments?limit=5'),
          fetch('/api/sessions?limit=100&status=completed'),
        ])

        if (empRes.ok) {
          const empData = await empRes.json()
          setEmployees(empData.employees || [])
        }

        if (payRes.ok) {
          const payData = await payRes.json()
          setRecentPayments(payData.payments || [])
        }

        if (sessRes.ok) {
          const sessData = await sessRes.json()
          setSessions(sessData.sessions || [])
        }
      } catch (err) {
        console.error('Failed to fetch additional data:', err)
      }
    }
    
    if (!loading) {
      fetchAdditionalData()
    }
  }, [loading])

  const dashboardData = data || {
    patients: { total: 0, active: 0, newThisMonth: 0 },
    appointments: { today: 0, weekly: 0, completedThisMonth: 0, cancelledThisMonth: 0, total: 0, monthly: 0 },
    revenue: { today: 0, weekly: 0, monthly: 0, yearly: 0 },
    payments: { pending: 0 },
    hr: { total: 0, presentToday: 0, onLeaveToday: 0 },
    expenses: { monthly: 0, netProfit: 0 },
    recentPatients: [],
    upcomingAppointments: [],
  }

const isReceptionist = user?.role === 'receptionist'

const therapistRoles = [
  'psychologist',
  'clinical_psychologist',
]

const isTherapist =
  user?.role?.startsWith('therapist') ||
  therapistRoles.includes(user?.role ?? '')
  const roleLabel = user ? roleLabels[user.role] : ''
  const totalDonut = therapyDonutData.reduce((s, d) => s + d.value, 0)

  const totalAppointments = dashboardData.appointments.total ??
    dashboardData.appointments.completedThisMonth + dashboardData.appointments.cancelledThisMonth

  const monthlyAppointments = dashboardData.appointments.monthly ??
    dashboardData.appointments.completedThisMonth + dashboardData.appointments.cancelledThisMonth

  // Get therapist utilization from employees data, fallback to mock
  const therapistUtilization = employees.length > 0
    ? employees.slice(0, 4).map((emp, idx) => ({
        name: emp.name,
        role: emp.designation,
        utilization: Math.floor(Math.random() * 30) + 60, // 60-90%
        color: therapistData[idx]?.color || '#3B82F6',
        initials: emp.name?.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || 'TH',
      }))
    : therapistData

  // Get today's schedule from upcomingAppointments, fallback to mock
  const todaySchedule = dashboardData.upcomingAppointments.length > 0
    ? dashboardData.upcomingAppointments.slice(0, 5).map((apt: any) => ({
        time: apt.startTime || '09:00',
        therapy: apt.title || 'Appointment',
        therapist: apt.therapistName || 'TBD',
        status: apt.status === 'confirmed' ? 'Confirmed' : 'Pending',
        statusColor: apt.status === 'confirmed' ? 'text-emerald-600 bg-emerald-50 border-emerald-200' : 'text-amber-600 bg-amber-50 border-amber-200',
      }))
    : scheduleData

  // Get recent payments from API data, fallback to mock
  const recentPaymentsDisplay = recentPayments.length > 0
    ? recentPayments.slice(0, 3).map((p: any) => ({
        name: p.patient?.childName || 'Unknown',
        therapy: p.type === 'payment' ? 'Payment Received' : p.type,
        date: format(new Date(p.date), 'dd MMM yyyy'),
        amount: formatCurrency(p.amount),
        status: 'Paid',
        initials: p.patient?.childName?.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || 'P',
      }))
    : recentPaymentsData

  // ── Loading skeleton ──
  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-6">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
        </div>
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
        </div>
      </div>
    )
  }

  if (isReceptionist) {
    return (
      <div className="min-h-screen bg-gray-50/60">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name}</h1>
              <p className="text-sm text-gray-500 mt-1">
                Your receptionist dashboard shows patient and appointment summaries plus your attendance tools.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white border border-gray-200 px-4 py-2 shadow-sm">
              <CalendarDays className="h-4 w-4 text-blue-500" />
              <span className="text-sm font-medium text-gray-700">{format(currentDate, 'dd MMMM yyyy, EEEE')}</span>
            </div>
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              title="Total Patients"
              value={dashboardData.patients.total.toString()}
              icon={Users}
              gradient="bg-gradient-to-br from-cyan-500 to-teal-600"
              linkLabel="View patients"
              onClick={() => navigate('patients')}
            />
            <KpiCard
              title="Total Appointments"
              value={totalAppointments.toString()}
              icon={CalendarDays}
              gradient="bg-gradient-to-br from-blue-500 to-indigo-600"
              linkLabel="View appointments"
              onClick={() => navigate('appointments')}
            />
            <KpiCard
              title="Monthly Appointments"
              value={monthlyAppointments.toString()}
              icon={CalendarDays}
              gradient="bg-gradient-to-br from-emerald-500 to-teal-600"
              linkLabel="View monthly schedule"
              onClick={() => navigate('appointments')}
            />
            <KpiCard
              title="Mark Attendance"
              value="Ready"
              icon={Clock}
              gradient="bg-gradient-to-br from-slate-500 to-slate-700"
              linkLabel="Open attendance"
              onClick={() => navigate('attendance')}
            />
            <KpiCard
              title="Apply Leave"
              value="Open"
              icon={FileText}
              gradient="bg-gradient-to-br from-yellow-500 to-orange-600"
              linkLabel="Request leave"
              onClick={() => navigate('leaves')}
            />
            <KpiCard
              title="Recent Patients"
              value={`${dashboardData.recentPatients.length}`}
              icon={Users}
              gradient="bg-gradient-to-br from-violet-500 to-fuchsia-600"
              linkLabel="See recent"
              onClick={() => navigate('patients')}
            />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Recent Patients</h2>
                <p className="text-sm text-gray-500">Latest patients available to your desk.</p>
              </div>
              <button onClick={() => navigate('patients')} className="text-sm font-medium text-blue-600 hover:text-blue-700">
                View all
              </button>
            </div>
            <div className="space-y-3">
              {dashboardData.recentPatients.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
                  No recent patients available.
                </div>
              ) : (
                <div className="grid gap-3">
                  {dashboardData.recentPatients.map((patient) => (
                    <div key={patient.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-gray-100 bg-gray-50 p-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{patient.childName}</p>
                        <p className="text-xs text-gray-500">{patient.patientId} • {patient.gender} • {patient.dateOfBirth}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Diagnosis</p>
                        <p className="text-sm font-medium text-gray-800">{patient.diagnosis}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isTherapist) {
    return (
      <div className="min-h-screen bg-gray-50/60">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name}</h1>
              <p className="text-sm text-gray-500 mt-1">
                {roleLabel} dashboard with your assigned patients, appointments, attendance, and leave.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white border border-gray-200 px-4 py-2 shadow-sm">
              <CalendarDays className="h-4 w-4 text-blue-500" />
              <span className="text-sm font-medium text-gray-700">{format(currentDate, 'dd MMMM yyyy, EEEE')}</span>
            </div>
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              title="Total Patients"
              value={dashboardData.patients.total.toString()}
              icon={Users}
              gradient="bg-gradient-to-br from-cyan-500 to-teal-600"
              linkLabel="View patients"
              onClick={() => navigate('patients')}
            />
            <KpiCard
              title="Total Appointments"
              value={totalAppointments.toString()}
              icon={CalendarDays}
              gradient="bg-gradient-to-br from-blue-500 to-indigo-600"
              linkLabel="View appointments"
              onClick={() => navigate('appointments')}
            />
            <KpiCard
              title="Monthly Appointments"
              value={monthlyAppointments.toString()}
              icon={CalendarDays}
              gradient="bg-gradient-to-br from-emerald-500 to-teal-600"
              linkLabel="View monthly schedule"
              onClick={() => navigate('appointments')}
            />
            <KpiCard
              title="Mark Attendance"
              value="Ready"
              icon={Clock}
              gradient="bg-gradient-to-br from-slate-500 to-slate-700"
              linkLabel="Open attendance"
              onClick={() => navigate('attendance')}
            />
            <KpiCard
              title="Apply Leave"
              value="Open"
              icon={FileText}
              gradient="bg-gradient-to-br from-yellow-500 to-orange-600"
              linkLabel="Request leave"
              onClick={() => navigate('leaves')}
            />
            <KpiCard
              title="Recent Patients"
              value={`${dashboardData.recentPatients.length}`}
              icon={Users}
              gradient="bg-gradient-to-br from-violet-500 to-fuchsia-600"
              linkLabel="See recent"
              onClick={() => navigate('patients')}
            />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Recent Patients</h2>
                <p className="text-sm text-gray-500">Patients assigned to you.</p>
              </div>
              <button onClick={() => navigate('patients')} className="text-sm font-medium text-blue-600 hover:text-blue-700">
                View all
              </button>
            </div>
            <div className="space-y-3">
              {dashboardData.recentPatients.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
                  No recent patients assigned.
                </div>
              ) : (
                <div className="grid gap-3">
                  {dashboardData.recentPatients.map((patient) => (
                    <div key={patient.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-gray-100 bg-gray-50 p-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{patient.childName}</p>
                        <p className="text-xs text-gray-500">{patient.patientId} • {patient.gender} • {patient.dateOfBirth}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Diagnosis</p>
                        <p className="text-sm font-medium text-gray-800">{patient.diagnosis}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50/60">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* ══════════════════════════════════════════
            HEADER
        ══════════════════════════════════════════ */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: greeting */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              Welcome back, {user?.name || 'Admin'}! <span>👋</span>
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Here&apos;s what&apos;s happening at Creative Mind CDC today.
            </p>
          </div>

          {/* Right: search + actions + date */}
          <div className="flex flex-col gap-3 sm:items-end">
            <div className="flex items-center gap-3">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search child, parent, invoice..."
                  className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 w-64 placeholder:text-gray-400"
                />
              </div>
              {/* WhatsApp icon */}
              <button onClick={() => navigate('whatsapp-logs')} className="flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-gray-200 shadow-sm hover:bg-green-50 transition-colors">
                <MessageCircle className="h-4 w-4 text-green-600" />
              </button>
              {/* Notification */}
              <button className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-gray-200 shadow-sm hover:bg-gray-50 transition-colors">
                <Bell className="h-4 w-4 text-gray-600" />
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">3</span>
              </button>
              {/* Profile */}
              <button onClick={() => navigate('settings')} className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-xl bg-white border border-gray-200 shadow-sm hover:bg-gray-50 transition-colors">
                <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white text-xs font-bold">A</div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-semibold text-gray-800 leading-none">Admin</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Super Admin</p>
                </div>
                <ChevronDown className="h-3 w-3 text-gray-400" />
              </button>
            </div>

            {/* Date selector */}
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-gray-200 shadow-sm text-sm text-gray-700 hover:bg-gray-50 transition-colors self-end">
              <CalendarDays className="h-3.5 w-3.5 text-blue-500" />
              <span className="font-medium">{format(currentDate, 'dd MMMM yyyy, EEEE')}</span>
              <ChevronDown className="h-3 w-3 text-gray-400" />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════
            KPI CARDS ROW
        ══════════════════════════════════════════ */}
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          <KpiCard
            title="Today's Appointments"
            value={dashboardData.appointments.today.toString()}
            icon={CalendarDays}
            gradient="bg-gradient-to-br from-blue-500 to-blue-700"
            linkLabel="View all appointments"
            onClick={() => navigate('appointments')}
          />
          <KpiCard
            title="Today's Sessions"
            value={dashboardData.appointments.weekly.toString()}
            icon={Activity}
            gradient="bg-gradient-to-br from-emerald-500 to-emerald-700"
            linkLabel="View all sessions"
            onClick={() => navigate('sessions')}
          />
          <KpiCard
            title="Today's Collection"
            value={formatCurrency(dashboardData.revenue.today)}
            icon={IndianRupee}
            gradient="bg-gradient-to-br from-amber-400 to-orange-500"
            linkLabel="View collection"
            onClick={() => navigate('payments')}
          />
          <KpiCard
            title="Total Active Patients"
            value={dashboardData.patients.active.toString()}
            icon={Users}
            gradient="bg-gradient-to-br from-violet-500 to-purple-700"
            linkLabel="View patients"
            onClick={() => navigate('patients')}
          />
          <KpiCard
            title="Pending Payments"
            value={formatCurrency(dashboardData.payments.pending)}
            icon={CreditCard}
            gradient="bg-gradient-to-br from-rose-500 to-red-600"
            linkLabel="View pending"
            onClick={() => navigate('billing')}
          />
          <KpiCard
            title="Expiring Packages"
            value="0"
            icon={Package}
            gradient="bg-gradient-to-br from-teal-500 to-cyan-600"
            linkLabel="View expiring"
            onClick={() => navigate('packages')}
          />
        </div>

        {/* ══════════════════════════════════════════
            ROW 2: Appointments by Therapy | Therapist Utilization | Today's Schedule
        ══════════════════════════════════════════ */}
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">

          {/* Appointments by Therapy — Donut */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-gray-800">Appointments by Therapy</h2>
            </div>
            <div className="flex flex-col items-center">
              <div className="relative w-full" style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={therapyDonutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {therapyDonutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-gray-800">{totalDonut}</span>
                  <span className="text-xs text-gray-400">Total</span>
                </div>
              </div>

              {/* Legend */}
              <div className="w-full space-y-1.5 mt-2">
                {therapyDonutData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: item.color }} />
                      <span className="text-gray-600">{item.name}</span>
                    </div>
                    <span className="text-gray-500 font-medium">{item.value} ({item.percent})</span>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => navigate('reports')} className="mt-4 flex items-center gap-1 text-xs text-blue-600 font-medium hover:underline">
              View full report <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          {/* Therapist Utilization */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-gray-800">Therapist Utilization</h2>
            </div>
            <div className="space-y-4">
              {therapistUtilization.map((t) => (
                <div key={t.name} className="flex items-center gap-3">
                  <Avatar initials={t.initials} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <p className="text-xs font-semibold text-gray-800">{t.name}</p>
                        <p className="text-[10px] text-gray-400">{t.role}</p>
                      </div>
                      <span className="text-xs font-bold text-gray-700">{t.utilization}%</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${t.utilization}%`, background: t.color }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => navigate('employees')} className="mt-5 flex items-center gap-1 text-xs text-blue-600 font-medium hover:underline">
              View all therapists <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          {/* Today's Schedule Overview */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-gray-800">Today&apos;s Schedule Overview</h2>
            </div>
            <div className="space-y-2">
              {todaySchedule.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 py-1.5">
                  <span className="text-xs font-semibold text-gray-500 w-16 flex-shrink-0">{item.time}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{item.therapy}</p>
                    <p className="text-[10px] text-gray-400">{item.therapist}</p>
                  </div>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg border ${item.statusColor} flex-shrink-0`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
            <button onClick={() => navigate('appointments')} className="mt-4 flex items-center gap-1 text-xs text-blue-600 font-medium hover:underline">
              View full schedule <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════
            ROW 3: Session Summary | Recent Payments | Package Expiring Soon
        ══════════════════════════════════════════ */}
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">

          {/* Session Summary (This Month) */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-gray-800">
                Session Summary <span className="font-normal text-gray-400">(This Month)</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {/* Total Sessions */}
              <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
                <p className="text-[11px] text-blue-600 font-semibold mb-1">Total Sessions</p>
                <p className="text-2xl font-bold text-gray-800">{dashboardData.appointments.completedThisMonth + dashboardData.appointments.cancelledThisMonth}</p>
                <Sparkline data={sessionSummarySparklines.total} color="#3B82F6" />
              </div>
              {/* Completed */}
              <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
                <p className="text-[11px] text-emerald-600 font-semibold mb-1">Completed</p>
                <p className="text-2xl font-bold text-gray-800">{dashboardData.appointments.completedThisMonth}</p>
                <div className="flex items-end gap-2">
                  <Sparkline data={sessionSummarySparklines.completed} color="#22C55E" />
                  <span className="text-[10px] text-emerald-600 font-semibold pb-1">
                    {dashboardData.appointments.completedThisMonth + dashboardData.appointments.cancelledThisMonth > 0
                      ? Math.round(
                          (dashboardData.appointments.completedThisMonth /
                            (dashboardData.appointments.completedThisMonth + dashboardData.appointments.cancelledThisMonth)) *
                            100
                        )
                      : 0}
                    %
                  </span>
                </div>
              </div>
              {/* Cancelled */}
              <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
                <p className="text-[11px] text-orange-500 font-semibold mb-1">Cancelled</p>
                <p className="text-2xl font-bold text-gray-800">{dashboardData.appointments.cancelledThisMonth}</p>
                <div className="flex items-end gap-2">
                  <Sparkline data={sessionSummarySparklines.cancelled} color="#F97316" />
                  <span className="text-[10px] text-orange-500 font-semibold pb-1">
                    {dashboardData.appointments.completedThisMonth + dashboardData.appointments.cancelledThisMonth > 0
                      ? Math.round(
                          (dashboardData.appointments.cancelledThisMonth /
                            (dashboardData.appointments.completedThisMonth + dashboardData.appointments.cancelledThisMonth)) *
                            100
                        )
                      : 0}
                    %
                  </span>
                </div>
              </div>
              {/* No Show */}
              <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
                <p className="text-[11px] text-red-500 font-semibold mb-1">No Show</p>
                <p className="text-2xl font-bold text-gray-800">0</p>
                <div className="flex items-end gap-2">
                  <Sparkline data={sessionSummarySparklines.noShow} color="#EF4444" />
                  <span className="text-[10px] text-red-500 font-semibold pb-1">0%</span>
                </div>
              </div>
            </div>
            <button onClick={() => navigate('reports')} className="mt-4 flex items-center gap-1 text-xs text-blue-600 font-medium hover:underline">
              View detailed report <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          {/* Recent Payments */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-gray-800">Recent Payments</h2>
            </div>
            <div className="space-y-3">
              {recentPaymentsDisplay.map((p, idx) => (
                <div key={idx} className="flex items-center gap-3 py-1">
                  <Avatar initials={p.initials} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800">{p.name}</p>
                    <p className="text-[10px] text-gray-400 truncate">{p.therapy}</p>
                    <p className="text-[10px] text-gray-400">{p.date}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-gray-800">{p.amount}</p>
                    <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg">
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => navigate('payments')} className="mt-4 flex items-center gap-1 text-xs text-blue-600 font-medium hover:underline">
              View all payments <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          {/* Package Expiring Soon */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-gray-800">Package Expiring Soon</h2>
            </div>
            <div className="space-y-4">
              {expiringPackagesData.map((pkg, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <Avatar initials={pkg.initials} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-semibold text-gray-800">{pkg.name}</p>
                      <span className="text-[10px] font-semibold text-red-500 flex-shrink-0">
                        Expires in {pkg.daysLeft} days
                      </span>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${pkg.tagColor}`}>
                      {pkg.packageName}
                    </span>
                    <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pkg.progressColor}`}
                        style={{ width: `${pkg.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => navigate('packages')} className="mt-4 flex items-center gap-1 text-xs text-blue-600 font-medium hover:underline">
              View all expiring packages <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════
            BOTTOM ROW: Quick Actions + Today's Quote
        ══════════════════════════════════════════ */}
        <div className="flex flex-col sm:flex-row items-stretch gap-4">

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-bold text-gray-800 mr-2 whitespace-nowrap">Quick Actions</span>

              <button onClick={() => navigate('patient-form')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm">
                <UserPlus className="h-3.5 w-3.5" />
                New Patient
              </button>
              <button onClick={() => navigate('assessment-form')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 transition-colors shadow-sm">
                <ClipboardList className="h-3.5 w-3.5" />
                New Assessment
              </button>
              <button onClick={() => navigate('appointment-form')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-500 text-white text-xs font-semibold hover:bg-violet-600 transition-colors shadow-sm">
                <CalendarPlus className="h-3.5 w-3.5" />
                New Appointment
              </button>
              <button onClick={() => navigate('payment-form')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 transition-colors shadow-sm">
                <Wallet className="h-3.5 w-3.5" />
                Add Payment
              </button>
              <button onClick={() => navigate('whatsapp-logs')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition-colors shadow-sm">
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp Message
              </button>
              <button onClick={() => navigate('reports')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors shadow-sm">
                <BarChart2 className="h-3.5 w-3.5" />
                View Reports
              </button>
            </div>
          </div>

          {/* Today's Quote */}
          <div className="bg-gradient-to-br from-blue-900 via-indigo-800 to-purple-900 rounded-2xl shadow-sm p-5 sm:w-72 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-white/5 pointer-events-none" />
            <div className="absolute bottom-2 left-2 text-4xl select-none opacity-30">❤️</div>
            <div>
              <p className="text-xs font-bold text-white/60 uppercase tracking-widest mb-3">Today&apos;s Quote</p>
              <p className="text-sm text-white leading-relaxed font-medium relative z-10">
                &quot;Every child is different, every child is special, and every child is wonderful.&quot;
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}





