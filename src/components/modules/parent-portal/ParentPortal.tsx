'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  CalendarCheck,
  BookOpen,
  FileBarChart,
  CreditCard,
  Package,
  Clock,
  AlertCircle,
  CheckCircle2,
  FileText,
  IndianRupee,
  ArrowRight,
  Baby,
  Activity,
  Stethoscope,
} from 'lucide-react'
import { format } from 'date-fns'
import { useAppStore } from '@/store/app-store'
import { authFetch } from '@/lib/api-client'

interface PatientData {
  id: string
  patientId: string
  childName: string
  gender: string
  dateOfBirth: string
  diagnosis?: string
  status: string
}

interface AppointmentData {
  id: string
  date: string
  startTime: string
  endTime: string
  status: string
  title: string
  type?: string
}

interface SessionData {
  id: string
  date: string
  therapistName?: string
  therapyType?: string
  status: string
  subjective?: string
  objective?: string
  assessment?: string
  plan?: string
  notes?: string
}

interface AssessmentData {
  id: string
  type: string
  scheduledDate: string
  completedDate?: string
  status: string
  therapistName?: string
  findings?: string
  recommendations?: string
}

interface PaymentData {
  id: string
  paymentNo: string
  amount: number
  paymentMode: string
  date: string
  type: string
  status: string
}

interface PackageData {
  id: string
  netAmount: number
  sessionsPurchased: number
  sessionsCompleted: number
  startDate: string
  endDate: string
  status: string
  package: { name: string; therapyType: string }
}

export function ParentPortal() {
  const { user } = useAppStore()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [patientData, setPatientData] = useState<PatientData | null>(null)
  const [appointments, setAppointments] = useState<AppointmentData[]>([])
  const [sessions, setSessions] = useState<SessionData[]>([])
  const [assessments, setAssessments] = useState<AssessmentData[]>([])
  const [payments, setPayments] = useState<PaymentData[]>([])
  const [packages, setPackages] = useState<PackageData[]>([])
  const [loading, setLoading] = useState(true)

  // For demo, we'll fetch the first patient's data as if the parent is logged in
  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const patientRes = await authFetch('/api/patients?limit=1')
      const patientJson = await patientRes.json()
      if (patientJson.patients?.length > 0) {
        const patient = patientJson.patients[0]
        setPatientData(patient)

        const profileRes = await authFetch(`/api/patients/${patient.id}`)
        if (profileRes.ok) {
          const profile = await profileRes.json()
          setAppointments(profile.appointments || [])
          setSessions(profile.sessions || [])
          setAssessments(profile.assessments || [])
          setPayments(profile.payments || [])
          setPackages(profile.packages || [])
        }
      }
    } catch (err) {
      console.error('Failed to fetch parent data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user?.role === 'parent') {
      fetchData()
    }
  }, [user, fetchData])

  const calculateAge = (dob: string) => {
    const birthDate = new Date(dob)
    const now = new Date()
    let years = now.getFullYear() - birthDate.getFullYear()
    let months = now.getMonth() - birthDate.getMonth()
    if (months < 0) { years--; months += 12 }
    return `${years}y ${months}m`
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
  }

  const statusColor = (status: string) => {
    const colors: Record<string, string> = {
      scheduled: 'bg-blue-100 text-blue-800',
      confirmed: 'bg-teal-100 text-teal-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      active: 'bg-teal-100 text-teal-800',
      expired: 'bg-gray-100 text-gray-800',
      in_progress: 'bg-orange-100 text-orange-800',
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const upcomingAppointments = appointments.filter(a => a.status === 'scheduled' || a.status === 'confirmed').slice(0, 3)
  const completedSessions = sessions.filter(s => s.status === 'completed')
  const totalSessionsPurchased = packages.reduce((sum, p) => sum + p.sessionsPurchased, 0)
  const totalSessionsCompleted = packages.reduce((sum, p) => sum + p.sessionsCompleted, 0)
  const totalAmountPaid = payments.reduce((sum, p) => sum + p.amount, 0)
  const nextAppointment = upcomingAppointments[0]

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Child Info Banner */}
      {patientData && (
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
          <CardContent className="p-4 md:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-primary/20">
                <AvatarFallback className="bg-primary/10 text-primary text-lg font-bold">
                  {patientData.childName.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-bold">{patientData.childName}</h2>
                  <Badge className={statusColor(patientData.status)}>{patientData.status}</Badge>
                  <Badge variant="outline" className="text-xs">{patientData.patientId}</Badge>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-muted-foreground">
                  <span>{patientData.gender}</span>
                  <span>{calculateAge(patientData.dateOfBirth)}</span>
                  {patientData.diagnosis && <span className="text-primary/80 font-medium">{patientData.diagnosis}</span>}
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                <Baby className="h-4 w-4" />
                <span>Parent: {user?.name}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Next Appointment</p>
                <p className="text-sm font-bold mt-1">
                  {nextAppointment ? format(new Date(nextAppointment.date), 'dd MMM, hh:mm a') : 'No upcoming'}
                </p>
                {nextAppointment && (
                  <p className="text-xs text-muted-foreground mt-0.5">{nextAppointment.title}</p>
                )}
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100">
                <CalendarCheck className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Session Progress</p>
                <p className="text-sm font-bold mt-1">
                  {totalSessionsCompleted} / {totalSessionsPurchased}
                </p>
                <Progress value={totalSessionsPurchased ? (totalSessionsCompleted / totalSessionsPurchased) * 100 : 0} className="h-1.5 mt-2" />
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100">
                <Activity className="h-5 w-5 text-teal-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Assessments</p>
                <p className="text-sm font-bold mt-1">{assessments.length} Total</p>
                <p className="text-xs text-muted-foreground mt-0.5">{assessments.filter(a => a.status === 'completed').length} Completed</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100">
                <FileBarChart className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Total Paid</p>
                <p className="text-sm font-bold mt-1">{formatCurrency(totalAmountPaid)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{payments.length} Payments</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100">
                <CreditCard className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
          <TabsTrigger value="appointments" className="text-xs sm:text-sm py-2">
            <CalendarCheck className="h-4 w-4 mr-1.5 hidden sm:inline" />
            Appointments
          </TabsTrigger>
          <TabsTrigger value="sessions" className="text-xs sm:text-sm py-2">
            <BookOpen className="h-4 w-4 mr-1.5 hidden sm:inline" />
            Therapy Notes
          </TabsTrigger>
          <TabsTrigger value="assessments" className="text-xs sm:text-sm py-2">
            <FileBarChart className="h-4 w-4 mr-1.5 hidden sm:inline" />
            Assessments
          </TabsTrigger>
          <TabsTrigger value="payments" className="text-xs sm:text-sm py-2">
            <CreditCard className="h-4 w-4 mr-1.5 hidden sm:inline" />
            Payments
          </TabsTrigger>
        </TabsList>

        {/* Appointments Tab */}
        <TabsContent value="appointments">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Upcoming & Past Appointments</CardTitle>
            </CardHeader>
            <CardContent>
              {appointments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CalendarCheck className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No appointments found</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {appointments.slice(0, 10).map((apt) => (
                    <div key={apt.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                        <CalendarCheck className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{apt.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(apt.date), 'dd MMM yyyy')} · {apt.startTime} - {apt.endTime}
                        </p>
                      </div>
                      <Badge className={statusColor(apt.status)}>{apt.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sessions/Therapy Notes Tab */}
        <TabsContent value="sessions">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Therapy Session Notes</CardTitle>
              <CardDescription>View your child&apos;s therapy progress notes from each session</CardDescription>
            </CardHeader>
            <CardContent>
              {completedSessions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No therapy notes available yet</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[500px] overflow-y-auto">
                  {completedSessions.slice(0, 8).map((session) => (
                    <div key={session.id} className="rounded-lg border bg-card overflow-hidden">
                      <div className="flex items-center gap-3 p-3 bg-muted/30 border-b">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                          <Stethoscope className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {session.therapyType || 'Therapy Session'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(session.date), 'dd MMM yyyy')} · {session.therapistName || 'Therapist'}
                          </p>
                        </div>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      </div>
                      <div className="p-3 space-y-2.5">
                        {session.subjective && (
                          <div>
                            <p className="text-xs font-semibold text-primary mb-0.5">Subjective</p>
                            <p className="text-xs text-muted-foreground leading-relaxed">{session.subjective}</p>
                          </div>
                        )}
                        {session.objective && (
                          <div>
                            <p className="text-xs font-semibold text-primary mb-0.5">Objective</p>
                            <p className="text-xs text-muted-foreground leading-relaxed">{session.objective}</p>
                          </div>
                        )}
                        {session.assessment && (
                          <div>
                            <p className="text-xs font-semibold text-primary mb-0.5">Assessment</p>
                            <p className="text-xs text-muted-foreground leading-relaxed">{session.assessment}</p>
                          </div>
                        )}
                        {session.plan && (
                          <div>
                            <p className="text-xs font-semibold text-primary mb-0.5">Plan</p>
                            <p className="text-xs text-muted-foreground leading-relaxed">{session.plan}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Assessments Tab */}
        <TabsContent value="assessments">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assessment Reports</CardTitle>
              <CardDescription>View completed assessments and reports for your child</CardDescription>
            </CardHeader>
            <CardContent>
              {assessments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileBarChart className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No assessments found</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {assessments.map((assessment) => (
                    <div key={assessment.id} className="rounded-lg border p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-primary" />
                          <p className="text-sm font-medium capitalize">{assessment.type.replace(/_/g, ' ')} Assessment</p>
                        </div>
                        <Badge className={statusColor(assessment.status)}>{assessment.status}</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <p>Scheduled: {format(new Date(assessment.scheduledDate), 'dd MMM yyyy')}</p>
                        <p>Therapist: {assessment.therapistName || 'N/A'}</p>
                      </div>
                      {assessment.findings && (
                        <>
                          <Separator className="my-2" />
                          <div>
                            <p className="text-xs font-semibold text-primary mb-1">Findings</p>
                            <p className="text-xs text-muted-foreground leading-relaxed">{assessment.findings}</p>
                          </div>
                        </>
                      )}
                      {assessment.recommendations && (
                        <div className="mt-2">
                          <p className="text-xs font-semibold text-primary mb-1">Recommendations</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">{assessment.recommendations}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments">
          <div className="space-y-4">
            {/* Package Summary */}
            {packages.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Active Packages
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {packages.map((pkg) => (
                      <div key={pkg.id} className="rounded-lg border p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className="text-sm font-medium">{pkg.package.name}</p>
                            <p className="text-xs text-muted-foreground">{pkg.package.therapyType}</p>
                          </div>
                          <Badge className={statusColor(pkg.status)}>{pkg.status}</Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="rounded bg-muted/50 p-2">
                            <p className="text-lg font-bold">{pkg.sessionsPurchased}</p>
                            <p className="text-[10px] text-muted-foreground">Purchased</p>
                          </div>
                          <div className="rounded bg-green-50 dark:bg-green-950 p-2">
                            <p className="text-lg font-bold text-green-600">{pkg.sessionsCompleted}</p>
                            <p className="text-[10px] text-muted-foreground">Completed</p>
                          </div>
                          <div className="rounded bg-orange-50 dark:bg-orange-950 p-2">
                            <p className="text-lg font-bold text-orange-600">{pkg.sessionsPurchased - pkg.sessionsCompleted}</p>
                            <p className="text-[10px] text-muted-foreground">Remaining</p>
                          </div>
                        </div>
                        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                          <span>Amount: {formatCurrency(pkg.netAmount)}</span>
                          <span>Valid: {format(new Date(pkg.startDate), 'dd MMM')} - {format(new Date(pkg.endDate), 'dd MMM yyyy')}</span>
                        </div>
                        <Progress
                          value={pkg.sessionsPurchased ? (pkg.sessionsCompleted / pkg.sessionsPurchased) * 100 : 0}
                          className="h-2 mt-2"
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Payment History */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Payment History</CardTitle>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No payment records found</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {payments.map((payment) => (
                      <div key={payment.id} className="flex items-center gap-3 p-3 rounded-lg border">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 shrink-0">
                          <IndianRupee className="h-4 w-4 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{formatCurrency(payment.amount)}</p>
                          <p className="text-xs text-muted-foreground">
                            {payment.paymentNo} · {format(new Date(payment.date), 'dd MMM yyyy')} · {payment.paymentMode}
                          </p>
                        </div>
                        <Badge className={statusColor(payment.status)}>{payment.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
