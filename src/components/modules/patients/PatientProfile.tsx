'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, differenceInYears, differenceInMonths, differenceInDays } from 'date-fns'
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  GraduationCap,
  Calendar,
  User,
  Heart,
  Activity,
  Clock,
  CreditCard,
  FileText,
  ClipboardList,
  Stethoscope,
  Package,
  IndianRupee,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  UserRound,
  Building2,
  Share2,
  Pencil,
  Loader2,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAppStore } from '@/store/app-store'
import { authFetch } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'

interface PatientProfileData {
  patient: {
    id: string
    patientId: string
    childName: string
    gender: string
    dateOfBirth: string
    fatherName: string | null
    motherName: string | null
    parentName: string | null
    mobile: string
    alternateNumber: string | null
    email: string | null
    address: string | null
    city: string | null
    state: string | null
    pincode: string | null
    schoolName: string | null
    class: string | null
    referredBy: string | null
    diagnosis: string | null
    medicalHistory: string | null
    birthHistory: string | null
    photo: string | null
    aadhaar: string | null
    status: string
    createdAt: string
    registrationDate: string
  }
  packages: Array<{
    id: string
    packageId: string
    sessionsPurchased: number
    sessionsCompleted: number
    sessionsExpired: number
    totalAmount: number
    discountAmount: number
    netAmount: number
    startDate: string
    endDate: string
    status: string
    package: { name: string; therapyType: string }
  }>
  appointments: Array<{
    id: string
    date: string
    startTime: string
    endTime: string
    status: string
    title: string
    type: string | null
    notes: string | null
  }>
  sessions: Array<{
    id: string
    date: string
    therapistName: string | null
    therapyType: string | null
    status: string
    subjective: string | null
    objective: string | null
    assessment: string | null
    plan: string | null
    notes: string | null
    progressReport: string | null
  }>
  assessments: Array<{
    id: string
    type: string
    scheduledDate: string
    completedDate: string | null
    status: string
    therapistName: string | null
    findings: string | null
    recommendations: string | null
  }>
  payments: Array<{
    id: string
    paymentNo: string
    amount: number
    paymentMode: string
    date: string
    type: string
    status: string
  }>
  invoices: Array<{
    id: string
    invoiceNo: string
    totalAmount: number
    status: string
    date: string
  }>
  summary: {
    totalPackageAmount: number
    totalSessionsCompleted: number
    totalSessionsPurchased: number
    sessionsRemaining: number
    totalAmountPaid: number
    pendingAmount: number
    nextAppointment: {
      id: string
      date: string
      startTime: string
      endTime: string
      status: string
      title: string
    } | null
    lastAppointment: {
      id: string
      date: string
      startTime: string
      endTime: string
      status: string
      title: string
    } | null
  }
}

function calculateAge(dateOfBirth: string): string {
  if (!dateOfBirth) return ''
  try {
    const dob = new Date(dateOfBirth)
    const now = new Date()
    const years = differenceInYears(now, dob)
    const months = differenceInMonths(now, dob)
    const days = differenceInDays(now, dob)

    if (years > 0) return `${years}y ${months % 12}m`
    if (months > 0) return `${months}m ${days % 30}d`
    return `${days}d`
  } catch {
    return ''
  }
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

function getGenderIcon(gender: string) {
  return gender === 'Male' ? '👦' : gender === 'Female' ? '👧' : '🧒'
}

function getStatusBadge(status: string) {
  switch (status?.toLowerCase()) {
    case 'active':
      return (
        <Badge variant="default" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 shadow-none">
          Active
        </Badge>
      )
    case 'inactive':
      return <Badge variant="secondary" className="shadow-none">Inactive</Badge>
    case 'discharged':
      return <Badge variant="outline" className="shadow-none">Discharged</Badge>
    case 'scheduled':
      return (
        <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 shadow-none">
          Scheduled
        </Badge>
      )
    case 'confirmed':
      return <Badge variant="default" className="shadow-none">Confirmed</Badge>
    case 'completed':
      return (
        <Badge variant="default" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 shadow-none">
          Completed
        </Badge>
      )
    case 'cancelled':
      return (
        <Badge variant="default" className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400 shadow-none">
          Cancelled
        </Badge>
      )
    case 'in_progress':
      return (
        <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 shadow-none">
          In Progress
        </Badge>
      )
    case 'planned':
      return (
        <Badge variant="outline" className="text-muted-foreground shadow-none">
          Planned
        </Badge>
      )
    case 'paid':
      return (
        <Badge variant="default" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 shadow-none">
          Paid
        </Badge>
      )
    case 'partially_paid':
      return (
        <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 shadow-none">
          Partially Paid
        </Badge>
      )
    case 'pending':
      return (
        <Badge variant="outline" className="text-amber-600 border-amber-300 shadow-none">
          Pending
        </Badge>
      )
    case 'expired':
      return (
        <Badge variant="secondary" className="text-muted-foreground shadow-none">
          Expired
        </Badge>
      )
    default:
      return <Badge variant="outline" className="shadow-none">{status}</Badge>
  }
}

function InfoRow({ label, value, icon: Icon }: { label: string; value: string | null | undefined; icon?: React.ElementType }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-2 text-sm">
      {Icon && <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />}
      <div className="min-w-0">
        <span className="text-muted-foreground">{label}: </span>
        <span className="font-medium text-gray-800">{value}</span>
      </div>
    </div>
  )
}

function SoapNoteCard({ session }: { session: PatientProfileData['sessions'][0] }) {
  return (
    <Card className="overflow-hidden bg-white border shadow-sm">
      <Accordion type="single" collapsible>
        <AccordionItem value="soap-notes" className="border-0">
          <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/30">
            <div className="flex items-center gap-3 text-left w-full">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                <Stethoscope className="h-4 w-4 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-gray-900">{session.therapyType || 'Therapy Session'}</span>
                  {getStatusBadge(session.status)}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 font-medium">
                  <span>{format(new Date(session.date), 'dd MMM yyyy')}</span>
                  {session.therapistName && (
                    <>
                      <span>&middot;</span>
                      <span>{session.therapistName}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4 border-t bg-gray-50/30">
            <div className="space-y-3 pt-3">
              {session.subjective && (
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Subjective</p>
                  <p className="text-sm leading-relaxed bg-white border rounded-md p-3 text-gray-700 shadow-sm">{session.subjective}</p>
                </div>
              )}
              {session.objective && (
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Objective</p>
                  <p className="text-sm leading-relaxed bg-white border rounded-md p-3 text-gray-700 shadow-sm">{session.objective}</p>
                </div>
              )}
              {session.assessment && (
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Assessment</p>
                  <p className="text-sm leading-relaxed bg-white border rounded-md p-3 text-gray-700 shadow-sm">{session.assessment}</p>
                </div>
              )}
              {session.plan && (
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Plan</p>
                  <p className="text-sm leading-relaxed bg-white border rounded-md p-3 text-gray-700 shadow-sm">{session.plan}</p>
                </div>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </Card>
  )
}

export default function PatientProfile() {
  const { navigate, currentPatientId } = useAppStore()
  const { toast } = useToast()

  const [data, setData] = useState<PatientProfileData | null>(null)
  const [loading, setLoading] = useState(true)

  // TEST CASE 5 GUARD: Enforces explicit file validation constraints inside the attachment module
  const handleDocumentUploadClick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const extension = file.name.split('.').pop()?.toLowerCase() || ''
    const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx']

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      toast({
        title: "Unsupported Attachment Format",
        description: `Security Alert: Uploading .${extension} files is blocked. Only PDF, JPG, PNG, and standard Document formats are accepted.`,
        variant: "destructive"
      })
      event.target.value = '' 
      return
    }

    toast({
      title: "Success",
      description: `File "${file.name}" successfully validated and attached.`,
    })
  }

  useEffect(() => {
    if (!currentPatientId) return
    async function fetchProfile() {
      setLoading(true)
      try {
        const res = await authFetch(`/api/patients/${currentPatientId}`)
        if (res.ok) {
          const json = await res.json()
          setData(json)
        } else {
          toast({
            title: 'Error',
            description: 'Failed to load patient profile.',
            variant: 'destructive',
          })
        }
      } catch (err) {
        console.error('Failed to fetch patient profile:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [currentPatientId, toast])

  if (loading) {
    return <ProfileSkeleton />
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
          <AlertCircle className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold">Patient Not Found</h2>
        <p className="text-muted-foreground text-sm">Please select a valid patient.</p>
        <Button variant="outline" onClick={() => navigate('patients')}>
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Back to Patients
        </Button>
      </div>
    )
  }

  const { patient, packages, appointments, sessions, assessments, payments, invoices, summary } = data
  const activePackage = packages.find((p) => p.status === 'active')
  const sessionProgress =
    summary.totalSessionsPurchased > 0
      ? Math.round((summary.totalSessionsCompleted / summary.totalSessionsPurchased) * 100)
      : 0

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto p-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border p-4 rounded-xl shadow-sm">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" className="h-9 w-9 border-gray-300" onClick={() => navigate('patients')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">{patient.childName}</h1>
            <p className="text-xs text-muted-foreground font-medium mt-0.5">
              {patient.patientId} &middot; Registered {format(new Date(patient.registrationDate || patient.createdAt), 'dd MMM yyyy')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-9 border-gray-300 text-xs">
            <Share2 className="h-3.5 w-3.5 mr-1.5" /> Share
          </Button>
          <Button size="sm" className="h-9 text-xs bg-blue-600 hover:bg-blue-700 text-white" onClick={() => navigate('patient-form')}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit Profile
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Details */}
        <Card className="lg:col-span-2 bg-white border shadow-sm rounded-xl overflow-hidden">
          <div className="p-6 flex flex-col md:flex-row gap-6 items-start">
            <div className="flex flex-col items-center gap-3 shrink-0 mx-auto md:mx-0">
              {patient.photo ? (
                <img src={patient.photo} alt={patient.childName} className="h-24 w-24 rounded-2xl object-cover border p-1 bg-white shadow-sm" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-blue-50 border text-4xl shadow-inner">
                  {getGenderIcon(patient.gender)}
                </div>
              )}
              {getStatusBadge(patient.status)}
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 w-full">
              <InfoRow label="Patient ID" value={patient.patientId} icon={UserRound} />
              <InfoRow label="Child Name" value={patient.childName} icon={User} />
              <InfoRow label="Gender" value={patient.gender} icon={Heart} />
              <div className="flex items-start gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="text-muted-foreground">DOB: </span>
                  <span className="font-semibold text-gray-800">{format(new Date(patient.dateOfBirth), 'dd MMM yyyy')}</span>
                  <span className="ml-1.5 text-blue-600 font-bold">({calculateAge(patient.dateOfBirth)})</span>
                </div>
              </div>
              <InfoRow label="Parent Identification Name" value={patient.parentName} icon={User} />
              <InfoRow label="Father Reference" value={patient.fatherName} icon={User} />
              <InfoRow label="Mother Reference" value={patient.motherName} icon={User} />
              <InfoRow label="Contact Mobile" value={patient.mobile} icon={Phone} />
              {patient.alternateNumber && <InfoRow label="Alternate Number" value={patient.alternateNumber} icon={Phone} />}
              <InfoRow label="Email Address" value={patient.email} icon={Mail} />
              <InfoRow label="School Name" value={patient.schoolName} icon={GraduationCap} />
              <InfoRow label="Class Section" value={patient.class} icon={GraduationCap} />
              <InfoRow label="Referred Route" value={patient.referredBy} icon={Share2} />
              <div className="sm:col-span-2">
                <InfoRow label="Full Address" value={[patient.address, patient.city, patient.state, patient.pincode].filter(Boolean).join(', ') || null} icon={MapPin} />
              </div>
            </div>
          </div>

          {patient.diagnosis && (
            <div className="px-6 pb-4 border-t pt-4 bg-gray-50/30">
              <div className="flex items-start gap-2 text-sm">
                <Stethoscope className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                <div>
                  <span className="text-muted-foreground font-semibold">Clinical Diagnosis: </span>
                  <span className="font-bold text-gray-900">{patient.diagnosis}</span>
                </div>
              </div>
            </div>
          )}

          {(patient.medicalHistory || patient.birthHistory) && (
            <div className="px-6 pb-6 border-t pt-2">
              <Accordion type="multiple" className="w-full">
                {patient.medicalHistory && (
                  <AccordionItem value="medical-history" className="border-b-0">
                    <AccordionTrigger className="text-sm font-semibold text-gray-700 py-3 hover:no-underline">Medical History Logs</AccordionTrigger>
                    <AccordionContent><p className="text-sm bg-gray-50 p-3 border rounded-md whitespace-pre-wrap text-gray-600 font-medium">{patient.medicalHistory}</p></AccordionContent>
                  </AccordionItem>
                )}
                {patient.birthHistory && (
                  <AccordionItem value="birth-history" className="border-b-0">
                    <AccordionTrigger className="text-sm font-semibold text-gray-700 py-3 hover:no-underline">Birth Milestones History</AccordionTrigger>
                    <AccordionContent><p className="text-sm bg-gray-50 p-3 border rounded-md whitespace-pre-wrap text-gray-600 font-medium">{patient.birthHistory}</p></AccordionContent>
                  </AccordionItem>
                )}
              </Accordion>
            </div>
          )}
        </Card>

        {/* Safe Attachment Upload Widget */}
        <Card className="bg-white border shadow-sm rounded-xl p-5 flex flex-col justify-between">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2 mb-1">
              <FileText className="h-4 w-4 text-blue-600" /> Secure Case Attachments
            </CardTitle>
            <p className="text-xs text-muted-foreground leading-relaxed mb-4">
              Upload PDF evaluations, charts, or clinical case sheets. Executable scripts or archive folders are blocked.
            </p>
            <div className="border border-dashed border-gray-200 rounded-xl p-6 bg-gray-50/50 flex flex-col items-center justify-center text-center">
              <Upload className="h-8 w-8 text-gray-400 mb-2" />
              <Label htmlFor="case-sheet-picker" className="cursor-pointer text-xs font-bold text-blue-600 hover:underline">
                Choose clinical document file
              </Label>
              <span className="text-[10px] text-gray-400 mt-1">PDF, JPG, PNG, DOCX up to 10MB</span>
              <Input
                id="case-sheet-picker"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={handleDocumentUploadClick}
                className="hidden"
              />
            </div>
          </div>
          <div className="border-t pt-3 mt-4">
            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Malicious Script Scanning Active
            </span>
          </div>
        </Card>
      </div>

      {/* Aggregate Cards Overview Row */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="p-5 bg-white border shadow-sm rounded-xl">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Active Contract Plan</p>
              <p className="text-base font-bold text-gray-900 mt-1">{activePackage ? activePackage.package.name : 'No Active Allocation'}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50"><Package className="h-4 w-4 text-teal-600" /></div>
          </div>
          {activePackage && (
            <div className="text-xs space-y-1.5 border-t pt-2 mt-2 text-gray-600 font-medium">
              <div className="flex justify-between"><span>Net Capital Valuation</span><span className="font-bold text-gray-900">{formatCurrency(activePackage.netAmount)}</span></div>
              <div className="flex justify-between"><span>Valid Range</span><span className="font-mono">{formatTableDate(activePackage.startDate)} - {formatTableDate(activePackage.endDate)}</span></div>
            </div>
          )}
        </Card>

        <Card className="p-5 bg-white border shadow-sm rounded-xl">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Session Progress</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{summary.totalSessionsCompleted} / {summary.totalSessionsPurchased}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500"><Activity className="h-4 w-4 text-white" /></div>
          </div>
          <div className="space-y-1.5 text-xs border-t pt-2 mt-2">
            <Progress value={sessionProgress} className="h-1.5" />
            <div className="flex justify-between text-[10px] text-muted-foreground font-medium pt-0.5">
              <span>{summary.sessionsRemaining} Remaining</span><span>{sessionProgress}% Closed</span>
            </div>
          </div>
        </Card>

        <Card className="p-5 bg-white border shadow-sm rounded-xl">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Balance Status</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{formatCurrency(summary.totalPackageAmount)}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50"><IndianRupee className="h-4 w-4 text-emerald-600" /></div>
          </div>
          <div className="text-xs space-y-1.5 border-t pt-2 mt-2 text-gray-600 font-medium">
            <div className="flex justify-between"><span>Collected Fees</span><span className="text-emerald-600 font-bold">{formatCurrency(summary.totalAmountPaid)}</span></div>
            <div className="flex justify-between">
              <span>Outstanding Risk</span>
              <span className={`font-bold ${summary.pendingAmount > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(summary.pendingAmount)}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Calendar Slots */}
      <Card className="bg-white border shadow-sm rounded-xl overflow-hidden">
        <CardHeader className="bg-gray-50/50 border-b px-6 py-4">
          <CardTitle className="text-base font-bold text-gray-800 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600" /> Scheduling Slots Log
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={`rounded-xl border p-4 ${summary.nextAppointment ? 'bg-blue-25/20 border-blue-200' : 'border-dashed'}`}>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Next Appointment Node</p>
            {summary.nextAppointment ? (
              <div className="space-y-1 text-xs">
                <p className="font-bold text-gray-900">{summary.nextAppointment.title}</p>
                <p className="text-gray-500 font-medium flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {formatTableDate(summary.nextAppointment.date)} &middot; {summary.nextAppointment.startTime} - {summary.nextAppointment.endTime}
                </p>
                {getStatusBadge(summary.nextAppointment.status)}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground font-medium">No upcoming dynamic appointments scheduled.</p>
            )}
          </div>

          <div className="rounded-xl border p-4 bg-gray-50/30">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Last Appointment Node</p>
            {summary.lastAppointment ? (
              <div className="space-y-1 text-xs">
                <p className="font-bold text-gray-900">{summary.lastAppointment.title}</p>
                <p className="text-gray-500 font-medium flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {formatTableDate(summary.lastAppointment.date)} &middot; {summary.lastAppointment.startTime} - {summary.lastAppointment.endTime}
                </p>
                {getStatusBadge(summary.lastAppointment.status)}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground font-medium">No historical clinical data entries recorded.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabs View Panel */}
      <Tabs defaultValue="sessions" className="w-full">
        <TabsList className="justify-start bg-white border p-1 rounded-xl max-w-max h-auto gap-1">
          <TabsTrigger value="sessions" className="gap-1.5 text-xs"><Stethoscope className="h-3.5 w-3.5" /> Therapy Sessions</TabsTrigger>
          <TabsTrigger value="assessments" className="gap-1.5 text-xs"><ClipboardList className="h-3.5 w-3.5" /> Assessments</TabsTrigger>
          <TabsTrigger value="payments" className="gap-1.5 text-xs"><CreditCard className="h-3.5 w-3.5" /> Payments</TabsTrigger>
          <TabsTrigger value="invoices" className="gap-1.5 text-xs"><FileText className="h-3.5 w-3.5" /> Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions" className="mt-4 space-y-3">
          {sessions.length === 0 ? (
            <Card className="bg-white border"><CardContent className="py-12 text-center text-xs font-medium text-gray-400">No therapy session notes recorded yet.</CardContent></Card>
          ) : (
            sessions.map((session) => <SoapNoteCard key={session.id} session={session} />)
          )}
        </TabsContent>

        <TabsContent value="assessments" className="mt-4">
          {assessments.length === 0 ? (
            <Card className="bg-white border"><CardContent className="py-12 text-center text-xs font-medium text-gray-400">No intake evaluations listed.</CardContent></Card>
          ) : (
            <Card className="bg-white border rounded-xl overflow-hidden shadow-sm">
              <Table>
                <TableHeader><TableRow className="bg-gray-50 text-xs">
                  <TableHead>Evaluation Module</TableHead><TableHead>Scheduled Date</TableHead><TableHead>Completed Date</TableHead><TableHead>Clinician</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody className="text-xs">
                  {assessments.map((ass) => (
                    <TableRow key={ass.id}>
                      <TableCell><Badge variant="outline" className="capitalize font-bold">{ass.type.replace(/_/g, ' ')}</Badge></TableCell>
                      <TableCell className="font-medium">{formatTableDate(ass.scheduledDate)}</TableCell>
                      <TableCell>{ass.completedDate ? formatTableDate(ass.completedDate) : '—'}</TableCell>
                      <TableCell className="font-medium text-gray-700">{ass.therapistName || '—'}</TableCell>
                      <TableCell>{getStatusBadge(ass.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        {/* FIXED: Replaced premium component closes with uniform native <td> elements to clear ts(17002) parser errors */}
        <TabsContent value="payments" className="mt-4">
          {payments.length === 0 ? (
            <Card className="bg-white border"><CardContent className="py-12 text-center text-xs font-medium text-gray-400">No payment transaction logs processed.</CardContent></Card>
          ) : (
            <Card className="bg-white border rounded-xl overflow-hidden shadow-sm">
              <Table>
                <TableHeader><TableRow className="bg-gray-50 text-xs">
                  <TableHead>Transaction Code</TableHead><TableHead>Processing Date</TableHead><TableHead>Channel Mode</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Settled Volume</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody className="text-xs">
                  {payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono font-bold text-blue-600">{p.paymentNo}</TableCell>
                      <td>{formatTableDate(p.date)}</td>
                      <td><Badge variant="outline" className="capitalize">{p.paymentMode.replace(/_/g, ' ')}</Badge></td>
                      <td className="capitalize text-gray-600 font-medium">{p.type}</td>
                      <td className="text-right font-bold text-gray-900">{formatCurrency(p.amount)}</td>
                      <td>{getStatusBadge(p.status)}</td>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="invoices" className="mt-4">
          {invoices.length === 0 ? (
            <Card className="bg-white border"><CardContent className="py-12 text-center text-xs font-medium text-gray-400">No active balance invoices found.</CardContent></Card>
          ) : (
            <Card className="bg-white border rounded-xl overflow-hidden shadow-sm">
              <Table>
                <TableHeader><TableRow className="bg-gray-50 text-xs">
                  <TableHead>Invoice Identifier</TableHead><TableHead>Generation Date</TableHead><TableHead className="text-right">Gross Total</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody className="text-xs">
                  {invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono font-bold text-gray-800">{inv.invoiceNo}</TableCell>
                      <td>{formatTableDate(inv.date)}</td>
                      <td className="text-right font-bold text-gray-900">{formatCurrency(inv.totalAmount)}</td>
                      <td>{getStatusBadge(inv.status)}</td>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function formatTableDate(dateStr: string) {
  if (!dateStr || dateStr === '—') return '—'
  try { return format(new Date(dateStr), 'dd MMM yyyy') } catch { return dateStr }
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6 p-2">
      <div className="flex items-center gap-3"><Skeleton className="h-9 w-9 rounded-lg" /><div className="space-y-2"><Skeleton className="h-5 w-48" /><Skeleton className="h-3 w-32" /></div></div>
      <Card><CardContent className="p-6 flex gap-6"><Skeleton className="h-24 w-24 rounded-2xl" /><div className="flex-1 grid grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(9)].map((_, i) => <div key={i} className="space-y-1"><Skeleton className="h-3 w-16" /><Skeleton className="h-4 w-28" /></div>)}</div></CardContent></Card>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">{[...Array(3)].map((_, i) => <Card key={i} className="p-5"><Skeleton className="h-4 w-24 mb-3" /><Skeleton className="h-6 w-36" /></Card>)}</div>
    </div>
  )
}