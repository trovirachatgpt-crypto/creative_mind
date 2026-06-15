'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, subDays } from 'date-fns'
import {
  BarChart3,
  Users,
  CalendarDays,
  Stethoscope,
  IndianRupee,
  UserCog,
  Download,
  TrendingUp,
  TrendingDown,
  Activity,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  Pie,
  PieChart,
  Cell,
  Line,
  LineChart,
  Area,
  AreaChart,
} from 'recharts'
import { toast } from 'sonner'
import { useAppStore } from '@/store/app-store'

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

const patientStatusConfig = {
  active: { label: 'Active', color: 'hsl(160, 60%, 45%)' },
  inactive: { label: 'Inactive', color: 'hsl(0, 0%, 70%)' },
  discharged: { label: 'Discharged', color: 'hsl(215, 20%, 55%)' },
} satisfies ChartConfig

const appointmentStatusConfig = {
  completed: { label: 'Completed', color: 'hsl(160, 60%, 45%)' },
  cancelled: { label: 'Cancelled', color: 'hsl(0, 70%, 55%)' },
  scheduled: { label: 'Scheduled', color: 'hsl(215, 70%, 55%)' },
  noShow: { label: 'No Show', color: 'hsl(30, 70%, 55%)' },
} satisfies ChartConfig

const revenueConfig = {
  revenue: { label: 'Revenue', color: 'hsl(160, 60%, 45%)' },
  expenses: { label: 'Expenses', color: 'hsl(0, 70%, 55%)' },
} satisfies ChartConfig

const patientGrowthConfig = {
  patients: { label: 'New Patients', color: 'hsl(215, 70%, 55%)' },
} satisfies ChartConfig

const PIE_COLORS = ['hsl(160, 60%, 45%)', 'hsl(0, 0%, 70%)', 'hsl(215, 20%, 55%)']
const APPOINTMENT_COLORS = ['hsl(160, 60%, 45%)', 'hsl(0, 70%, 55%)', 'hsl(215, 70%, 55%)', 'hsl(30, 70%, 55%)']

function generatePatientStatusData() {
  return [
    { name: 'Active', value: 45, color: PIE_COLORS[0] },
    { name: 'Inactive', value: 12, color: PIE_COLORS[1] },
    { name: 'Discharged', value: 8, color: PIE_COLORS[2] },
  ]
}

// FIXED TYPE INFERENCE: Prevents default empty array assignment from defaulting to 'never' type vector lists
function generatePatientGrowthData() {
  const data: Array<{ month: string; patients: number }> = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    data.push({
      month: format(d, 'MMM'),
      patients: Math.floor(Math.random() * 15) + 3,
    })
  }
  return data
}

function generateAppointmentStatusData() {
  return [
    { name: 'Completed', value: 120, color: APPOINTMENT_COLORS[0] },
    { name: 'Cancelled', value: 25, color: APPOINTMENT_COLORS[1] },
    { name: 'Scheduled', value: 40, color: APPOINTMENT_COLORS[2] },
    { name: 'No Show', value: 10, color: APPOINTMENT_COLORS[3] },
  ]
}

// FIXED TYPE INFERENCE: Prevents default empty array assignment from defaulting to 'never' type vector lists
function generateAppointmentTrendData() {
  const data: Array<{ month: string; appointments: number }> = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    data.push({
      month: format(d, 'MMM'),
      appointments: Math.floor(Math.random() * 80) + 40,
    })
  }
  return data
}

// FIXED TYPE INFERENCE: Prevents default empty array assignment from defaulting to 'never' type vector lists
function generateRevenueExpenseData() {
  const data: Array<{ month: string; revenue: number; expenses: number }> = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    data.push({
      month: format(d, 'MMM'),
      revenue: Math.floor(Math.random() * 100000) + 60000,
      expenses: Math.floor(Math.random() * 50000) + 20000,
    })
  }
  return data
}

function generateTherapistData() {
  return [
    { name: 'Dr. Smith', sessions: 45, revenue: 135000 },
    { name: 'Dr. Johnson', sessions: 38, revenue: 114000 },
    { name: 'Dr. Williams', sessions: 52, revenue: 156000 },
    { name: 'Dr. Brown', sessions: 30, revenue: 90000 },
    { name: 'Dr. Davis', sessions: 42, revenue: 126000 },
  ]
}

export default function ReportsPage() {
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('patients')
  const now = new Date()
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(now.getFullYear())

  // TEST CASE 8 STRATEGY: Initialize explicit date ranges for dynamic auditing
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'))
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))

  const patientStatusData = generatePatientStatusData()
  const patientGrowthData = generatePatientGrowthData()
  const appointmentStatusData = generateAppointmentStatusData()
  const appointmentTrendData = generateAppointmentTrendData()
  const revenueExpenseData = generateRevenueExpenseData()
  const therapistData = generateTherapistData()

  const mockPatients = [
    { id: '1', name: 'Arjun Kumar', status: 'active', joined: '2025-01-15', sessions: 24 },
    { id: '2', name: 'Priya Sharma', status: 'active', joined: '2025-02-10', sessions: 18 },
    { id: '3', name: 'Rahul Verma', status: 'inactive', joined: '2024-11-05', sessions: 30 },
    { id: '4', name: 'Ananya Patel', status: 'discharged', joined: '2024-09-20', sessions: 45 },
    { id: '5', name: 'Vikram Singh', status: 'active', joined: '2025-03-01', sessions: 12 },
  ]

  const mockAttendance = [
    { name: 'Dr. Smith', present: 22, absent: 1, leave: 1, halfDay: 0 },
    { name: 'Dr. Johnson', present: 20, absent: 2, leave: 2, halfDay: 0 },
    { name: 'Dr. Williams', present: 21, absent: 0, leave: 1, halfDay: 2 },
  ]

  const mockSalaryRegister = [
    { name: 'Dr. Smith', basic: 25000, hra: 10000, deductions: 5000, net: 30000 },
    { name: 'Dr. Johnson', basic: 22000, hra: 8800, deductions: 4400, net: 26400 },
    { name: 'Dr. Williams', basic: 28000, hra: 11200, deductions: 5600, net: 33600 },
  ]

  const totalRevenue = revenueExpenseData.reduce((s, d) => s + d.revenue, 0)
  const totalExpenses = revenueExpenseData.reduce((s, d) => s + d.expenses, 0)
  const netProfit = totalRevenue - totalExpenses

  const mockOutstanding = [
    { patient: 'Arjun Kumar', amount: 15000, dueDate: '2025-02-15', overdue: true },
    { patient: 'Priya Sharma', amount: 8000, dueDate: '2025-03-01', overdue: false },
    { patient: 'Vikram Singh', amount: 22000, dueDate: '2025-01-30', overdue: true },
  ]

  const validateChronologicalBounds = useCallback((start: string, end: string) => {
    if (!start || !end) return true
    const startTimestamp = new Date(start).getTime()
    const endTimestamp = new Date(end).getTime()

    if (endTimestamp < startTimestamp) {
      toast.error('Reporting Filter Logic Error', {
        description: 'Invalid Timeline Scope: The End Date parameter cannot precede the Start Date.',
      })
      return false
    }
    return true
  }, [])

  const handleExport = () => {
    if (!validateChronologicalBounds(startDate, endDate)) return
    toast.success('Report exported successfully')
  }

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800)
    return () => clearTimeout(timer)
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-[400px]" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header Layout */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 bg-white p-4 rounded-xl border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Reports & Analytics</h1>
          <p className="text-muted-foreground text-sm">Comprehensive reports and data analytics</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex flex-col">
              <Label className="text-[10px] text-gray-500 font-semibold mb-1">Start Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value)
                  validateChronologicalBounds(e.target.value, endDate)
                }}
                className="h-9 text-xs w-[140px] focus-visible:ring-0 focus:outline-none"
              />
            </div>
            <div className="flex flex-col">
              <Label className="text-[10px] text-gray-500 font-semibold mb-1">End Date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value)
                  validateChronologicalBounds(startDate, e.target.value)
                }}
                className="h-9 text-xs w-[140px] focus-visible:ring-0 focus:outline-none"
              />
            </div>
          </div>

          <div className="h-8 w-px bg-gray-200 hidden xl:block mt-4" />

          <div className="flex items-center gap-2 mt-4 xl:mt-4">
            <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
              <SelectTrigger className="w-[120px] h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((m, i) => (
                  <SelectItem key={i + 1} value={(i + 1).toString()}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
              <SelectTrigger className="w-[85px] h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[now.getFullYear(), now.getFullYear() - 1].map((y) => (
                  <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={handleExport} className="h-9 text-xs border-gray-300">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex flex-wrap h-auto gap-1 bg-white border p-1 rounded-xl max-w-max">
          <TabsTrigger value="patients" className="gap-1.5 text-xs">
            <Users className="h-4 w-4" />
            <span>Patient</span>
          </TabsTrigger>
          <TabsTrigger value="appointments" className="gap-1.5 text-xs">
            <CalendarDays className="h-4 w-4" />
            <span>Appointment</span>
          </TabsTrigger>
          <TabsTrigger value="therapist" className="gap-1.5 text-xs">
            <Stethoscope className="h-4 w-4" />
            <span>Therapist</span>
          </TabsTrigger>
          <TabsTrigger value="financial" className="gap-1.5 text-xs">
            <IndianRupee className="h-4 w-4" />
            <span>Financial</span>
          </TabsTrigger>
          <TabsTrigger value="hr" className="gap-1.5 text-xs">
            <UserCog className="h-4 w-4" />
            <span>HR</span>
          </TabsTrigger>
        </TabsList>

        {/* Patient Reports Tab */}
        <TabsContent value="patients" className="space-y-4 mt-4">
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
            <Card className="p-6 bg-white border shadow-sm">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="text-base">Patient Status Distribution</CardTitle>
                <CardDescription>Active vs Inactive vs Discharged patients</CardDescription>
              </CardHeader>
              <ChartContainer config={patientStatusConfig} className="h-[280px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Pie
                    data={patientStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    nameKey="name"
                  >
                    {patientStatusData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="flex justify-center gap-4 mt-2">
                {patientStatusData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-muted-foreground">{item.name}: {item.value}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6 bg-white border shadow-sm">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="text-base">Patient Growth Trend</CardTitle>
                <CardDescription>New patient registrations over the last 6 months</CardDescription>
              </CardHeader>
              <ChartContainer config={patientGrowthConfig} className="h-[280px] w-full">
                <LineChart data={patientGrowthData}>
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line
                    type="monotone"
                    dataKey="patients"
                    stroke="var(--color-patients)"
                    strokeWidth={2.5}
                    dot={{ fill: 'var(--color-patients)', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ChartContainer>
            </Card>
          </div>

          <Card className="bg-white border shadow-sm overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Patient Summary</CardTitle>
              <CardDescription>List of all patients with status</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead className="text-right">Sessions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockPatients.map((patient) => (
                      <TableRow key={patient.id}>
                        <TableCell className="font-medium">{patient.name}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              patient.status === 'active'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 shadow-none'
                                : patient.status === 'inactive'
                                  ? 'bg-gray-100 text-gray-600 dark:bg-gray-900/40 dark:text-gray-400 shadow-none'
                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 shadow-none'
                            }
                          >
                            {patient.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{format(new Date(patient.joined), 'dd MMM yyyy')}</TableCell>
                        <TableCell className="text-right font-semibold">{patient.sessions}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appointment Reports Tab */}
        <TabsContent value="appointments" className="space-y-4 mt-4">
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <Card className="p-4 bg-white border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">This Month</p>
                  <p className="text-2xl font-bold">{appointmentTrendData[appointmentTrendData.length - 1]?.appointments || 0}</p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100">
                  <CalendarDays className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </Card>
            <Card className="p-4 bg-white border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Completed</p>
                  <p className="text-2xl font-bold text-emerald-600">{appointmentStatusData[0]?.value || 0}</p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
                  <Activity className="h-5 w-5 text-emerald-600" />
                </div>
              </div>
            </Card>
            <Card className="p-4 bg-white border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Cancellation Rate</p>
                  <p className="text-2xl font-bold text-red-600">
                    {appointmentStatusData.length > 0
                      ? Math.round((appointmentStatusData[1].value / appointmentStatusData.reduce((s, d) => s + d.value, 0)) * 100)
                      : 0}%
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100">
                  <TrendingDown className="h-5 w-5 text-red-600" />
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
            <Card className="p-6 bg-white border shadow-sm">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="text-base">Appointment Trend</CardTitle>
                <CardDescription>Monthly appointment counts</CardDescription>
              </CardHeader>
              <ChartContainer config={patientGrowthConfig} className="h-[280px] w-full">
                <AreaChart data={appointmentTrendData}>
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <defs>
                    <linearGradient id="aptGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(215, 70%, 55%)" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="hsl(215, 70%, 55%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="appointments"
                    stroke="hsl(215, 70%, 55%)"
                    fill="url(#aptGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            </Card>

            <Card className="p-6 bg-white border shadow-sm">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="text-base">Status Breakdown</CardTitle>
                <CardDescription>Appointment status distribution</CardDescription>
              </CardHeader>
              <ChartContainer config={appointmentStatusConfig} className="h-[280px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Pie
                    data={appointmentStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    nameKey="name"
                  >
                    {appointmentStatusData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {appointmentStatusData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-muted-foreground">{item.name}: {item.value}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Therapist Reports Tab */}
        <TabsContent value="therapist" className="space-y-4 mt-4">
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
            <Card className="p-6 bg-white border shadow-sm">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="text-base">Sessions per Therapist</CardTitle>
                <CardDescription>Number of therapy sessions by therapist</CardDescription>
              </CardHeader>
              <ChartContainer config={patientGrowthConfig} className="h-[300px] w-full">
                <BarChart data={therapistData} layout="vertical" barCategoryGap="20%">
                  <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    width={90}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="sessions" fill="hsl(215, 70%, 55%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </Card>

            <Card className="p-6 bg-white border shadow-sm">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="text-base">Revenue per Therapist</CardTitle>
                <CardDescription>Revenue generated by therapist</CardDescription>
              </CardHeader>
              <ChartContainer config={patientStatusConfig} className="h-[300px] w-full">
                <BarChart data={therapistData} layout="vertical" barCategoryGap="20%">
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    width={90}
                  />
                  <ChartTooltip
                    content={<ChartTooltipContent formatter={(value) => formatCurrency(value as number)} />}
                  />
                  <Bar dataKey="revenue" fill="hsl(160, 60%, 45%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </Card>
          </div>

          <Card className="bg-white border shadow-sm overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Therapist Performance Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Therapist</TableHead>
                      <TableHead className="text-right">Sessions</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">Avg/Session</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {therapistData.map((t) => (
                      <TableRow key={t.name}>
                        <TableCell className="font-medium">{t.name}</TableCell>
                        <TableCell className="text-right">{t.sessions}</TableCell>
                        <TableCell className="text-right font-semibold text-emerald-700">{formatCurrency(t.revenue)}</TableCell>
                        <TableCell className="text-right font-medium text-gray-700">{formatCurrency(Math.round(t.revenue / t.sessions))}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Financial Reports Tab */}
        <TabsContent value="financial" className="space-y-4 mt-4">
          <Card className="p-6 bg-white border shadow-sm">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="text-base">Profit & Loss (Last 6 Months)</CardTitle>
            </CardHeader>
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-3 mb-4">
              <div className="rounded-lg border p-4 bg-gray-50/40">
                <p className="text-sm text-muted-foreground font-medium">Total Revenue</p>
                <p className="text-xl font-bold text-emerald-600">{formatCurrency(totalRevenue)}</p>
              </div>
              <div className="rounded-lg border p-4 bg-gray-50/40">
                <p className="text-sm text-muted-foreground font-medium">Total Expenses</p>
                <p className="text-xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
              </div>
              <div className={`rounded-lg border p-4 ${netProfit >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                <p className="text-sm text-gray-700 font-semibold">Net Profit</p>
                <p className={`text-xl font-bold ${netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {formatCurrency(netProfit)}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-white border shadow-sm">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="text-base">Revenue vs Expenses</CardTitle>
              <CardDescription>Monthly comparison</CardDescription>
            </CardHeader>
            <ChartContainer config={revenueConfig} className="h-[300px] w-full">
              <BarChart data={revenueExpenseData} barCategoryGap="20%">
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <ChartTooltip
                  content={<ChartTooltipContent formatter={(value) => formatCurrency(value as number)} />}
                />
                <Bar dataKey="revenue" fill="hsl(160, 60%, 45%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="hsl(0, 70%, 55%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </Card>

          <Card className="bg-white border shadow-sm overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Outstanding Payments</CardTitle>
              <CardDescription>Pending and overdue payments</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Patient</TableHead>
                      <TableHead className="text-right">Amount Due</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockOutstanding.map((p, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{p.patient}</TableCell>
                        <TableCell className="text-right font-semibold text-gray-950">{formatCurrency(p.amount)}</TableCell>
                        <TableCell className="text-sm text-gray-600">{format(new Date(p.dueDate), 'dd MMM yyyy')}</TableCell>
                        <TableCell>
                          <Badge className={`shadow-none border ${p.overdue ? 'bg-red-50 text-red-700 border-red-200' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>
                            {p.overdue ? 'Overdue' : 'Pending'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* HR Reports Tab */}
        <TabsContent value="hr" className="space-y-4 mt-4">
          <Card className="bg-white border shadow-sm overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Attendance Summary</CardTitle>
              <CardDescription>Employee attendance for {months[selectedMonth - 1]} {selectedYear}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead className="text-center">Present</TableHead>
                      <TableHead className="text-center">Absent</TableHead>
                      <TableHead className="text-center">Leave</TableHead>
                      <TableHead className="text-center">Half Day</TableHead>
                      <TableHead className="text-right">Attendance %</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockAttendance.map((emp) => {
                      const total = emp.present + emp.absent + emp.leave + emp.halfDay * 0.5
                      const pct = total > 0 ? Math.round((emp.present / total) * 100) : 0
                      return (
                        <TableRow key={emp.name}>
                          <TableCell className="font-medium">{emp.name}</TableCell>
                          <TableCell className="text-center">
                            <Badge className="bg-emerald-100 text-emerald-700 shadow-none font-semibold">{emp.present}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className="bg-red-100 text-red-700 shadow-none font-semibold">{emp.absent}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className="bg-orange-100 text-orange-700 shadow-none font-semibold">{emp.leave}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="secondary" className="shadow-none">{emp.halfDay}</Badge>
                          </TableCell>
                          <td className="text-right font-semibold text-gray-900">{pct}%</td>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card className="p-6 bg-white border shadow-sm">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="text-base">Leave Utilization</CardTitle>
              <CardDescription>Leave usage by type (current year)</CardDescription>
            </CardHeader>
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
              {[
                { type: 'Casual', used: 8, total: 12, color: 'bg-teal-500' },
                { type: 'Sick', used: 4, total: 10, color: 'bg-red-500' },
                { type: 'Earned', used: 6, total: 15, color: 'bg-blue-500' },
                { type: 'Maternity', used: 1, total: 2, color: 'bg-purple-500' },
              ].map((leave) => (
                <div key={leave.type} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground font-medium">{leave.type}</span>
                    <span className="font-semibold text-gray-800">{leave.used}/{leave.total}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${leave.color}`} style={{ width: `${(leave.used / leave.total) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-white border shadow-sm overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Salary Register</CardTitle>
              <CardDescription>Salary summary for {months[selectedMonth - 1]} {selectedYear}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead className="text-right">Basic</TableHead>
                      <TableHead className="text-right">HRA</TableHead>
                      <TableHead className="text-right hidden sm:table-cell">Deductions</TableHead>
                      <TableHead className="text-right">Net Salary</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockSalaryRegister.map((emp) => (
                      <TableRow key={emp.name}>
                        <TableCell className="font-medium">{emp.name}</TableCell>
                        <TableCell className="text-right font-mono text-gray-600">{formatCurrency(emp.basic)}</TableCell>
                        <TableCell className="text-right font-mono text-gray-600">{formatCurrency(emp.hra)}</TableCell>
                        <TableCell className="text-right hidden sm:table-cell text-red-600 font-mono font-medium">-{formatCurrency(emp.deductions)}</TableCell>
                        <TableCell className="text-right font-semibold font-mono text-gray-900">{formatCurrency(emp.net)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}