'use client'

import React, { useEffect, useState } from 'react'
import { format } from 'date-fns'
import {
  ArrowLeft, Download, Printer, FileText, Calendar, User, Package,
  MessageCircle, Plus, ClipboardList, MoreVertical, CheckCircle2,
  Clock, XCircle, Phone, MapPin, Layers, ChevronRight, BarChart2,
} from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { authFetch } from '@/lib/api-client'

// ─── Types (unchanged from original) ────────────────────────────────────────

interface PatientDetails {
  id: string
  patientId: string
  name: string
  fatherName?: string
  motherName?: string
  parentName?: string
  mobile?: string
  age?: number
  dateOfBirth?: string
  gender?: string
  diagnosis?: string
  status?: string
  address?: string
  schoolName?: string
  studentClass?: string
  details?: string
}

interface HistorySummary {
  totalPackageAmount: number
  totalPaidAmount: number
  pendingAmount: number
  totalSessionsPurchased: number
  totalSessionsCompleted: number
  sessionsRemaining: number
  totalAssessments: number
  totalAppointments: number
  totalPayments: number
}

interface PatientDetailResponse {
  patient: PatientDetails
  summary: HistorySummary
  appointments: Array<{
    id: string
    appointmentDate?: string
    appointmentTime?: string
    status?: string
    therapistName?: string
    serviceType?: string
    location?: string
    room?: string
  }>
  assessments: Array<{
    id: string
    assessmentDate?: string
    assessmentType?: string
    status?: string
    therapistName?: string
  }>
  therapySessions: Array<{
    id: string
    sessionDate?: string
    sessionTime?: string
    therapistName?: string
    status?: string
  }>
  invoices: Array<{
    id: string
    invoiceNumber?: string
    invoiceDate?: string
    totalAmount?: number
    status?: string
  }>
  payments: Array<{
    id: string
    paymentDate?: string
    paymentMethod?: string
    amount?: number
    referenceNumber?: string
  }>
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(amount?: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount ?? 0)
}

function formatDate(value?: string) {
  if (!value) return 'N/A'
  try { return format(new Date(value), 'dd MMM yyyy') } catch { return 'N/A' }
}

function formatDayName(value?: string) {
  if (!value) return ''
  try { return format(new Date(value), 'EEEE') } catch { return '' }
}

function statusStyle(status?: string) {
  if (!status) return { dot: 'bg-gray-300', text: 'text-gray-500', badge: 'bg-gray-100 text-gray-600' }
  const s = status.toLowerCase()
  if (s.includes('confirm') || s.includes('complet') || s.includes('paid') || s.includes('done'))
    return { dot: 'bg-green-500', text: 'text-green-600', badge: 'bg-green-100 text-green-700' }
  if (s.includes('pending') || s.includes('due'))
    return { dot: 'bg-amber-400', text: 'text-amber-600', badge: 'bg-amber-100 text-amber-700' }
  if (s.includes('cancel') || s.includes('no show'))
    return { dot: 'bg-red-400', text: 'text-red-600', badge: 'bg-red-100 text-red-700' }
  return { dot: 'bg-blue-400', text: 'text-blue-600', badge: 'bg-blue-100 text-blue-700' }
}

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'sessions', label: 'Session History' },
  { id: 'assessments', label: 'Assessment History' },
  { id: 'appointments', label: 'Appointment History' },
  { id: 'documents', label: 'Documents' },
  { id: 'notes', label: 'Notes' },
  { id: 'invoices', label: 'Invoices & Payments' },
]

// ─── Appointment Row ──────────────────────────────────────────────────────────

function AppointmentRow({ appt, onWhatsApp }: {
  appt: PatientDetailResponse['appointments'][0]
  onWhatsApp?: () => void
}) {
  const st = statusStyle(appt.status)
  return (
    <tr className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
      <td className="px-4 py-3">
        <p className="font-medium text-gray-900 text-sm">{formatDate(appt.appointmentDate)}</p>
        <p className="text-xs text-gray-400">{formatDayName(appt.appointmentDate)}</p>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{appt.appointmentTime || 'N/A'}</td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
            <MessageCircle className="h-3 w-3 text-blue-600" />
          </div>
          <span className="text-sm text-blue-600 font-medium">{appt.serviceType || 'N/A'}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        <p className="text-sm text-gray-800 font-medium">{appt.therapistName || 'N/A'}</p>
        <p className="text-xs text-gray-400">Speech Therapist</p>
      </td>
      <td className="px-4 py-3">
        <p className="text-sm text-gray-700">{appt.location || appt.room || 'Room 1'}</p>
        <p className="text-xs text-gray-400">Speech Room</p>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${st.badge}`}>
          {appt.status || 'N/A'}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          {/* WhatsApp icon */}
          <button
            onClick={onWhatsApp}
            className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-green-50 hover:border-green-300 transition-colors"
            title="Send WhatsApp"
          >
            {/* WhatsApp green icon */}
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-green-500">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.554 4.118 1.523 5.847L.057 23.49a.5.5 0 0 0 .625.596l5.763-1.514A11.942 11.942 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.9a9.894 9.894 0 0 1-5.045-1.381l-.362-.215-3.75.985.999-3.648-.236-.374A9.86 9.86 0 0 1 2.1 12C2.1 6.534 6.534 2.1 12 2.1S21.9 6.534 21.9 12 17.466 21.9 12 21.9z"/>
            </svg>
          </button>
          <button className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-100 transition-colors">
            <MoreVertical className="h-3.5 w-3.5 text-gray-400" />
          </button>
        </div>
      </td>
    </tr>
  )
}

// ─── Main Page Component ──────────────────────────────────────────────────────

export default function PatientHistoryDetailsPage({ patientId }: { patientId?: string }) {
  const currentPatientId = useAppStore((state) => state.currentPatientId)
  const navigate = useAppStore((state) => state.navigate)
  const setSelectedPatient = useAppStore((state) => state.setSelectedPatient)
  const selectedPatientId = patientId ?? currentPatientId

  const [patientData, setPatientData] = useState<PatientDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('appointments')

  useEffect(() => {
    if (!selectedPatientId) return
    setLoading(true)
    authFetch(`/api/patients/${selectedPatientId}`)
      .then((r) => r.json())
      .then((data) => setPatientData(data))
      .catch(() => setPatientData(null))
      .finally(() => setLoading(false))
  }, [selectedPatientId])

  const handleBack = () => {
    setSelectedPatient(null)
    navigate('patient-history')
  }

  const handlePrintDetails = () => window.print()

  const handleExportDetails = async () => {
    if (!patientData) return
    const jsPDF = (await import('jspdf')).default
    const autoTable = (await import('jspdf-autotable')).default
    const doc = new jsPDF({ unit: 'pt', format: 'a4' })
    doc.setFontSize(14)
    doc.text(`Patient History - ${patientData.patient.name}`, 40, 40)
    doc.setFontSize(10)
    doc.text(`Patient ID: ${patientData.patient.patientId}`, 40, 60)
    autoTable(doc, {
      startY: 80,
      head: [['Metric', 'Value']],
      body: [
        ['Total Package', formatCurrency(patientData.summary.totalPackageAmount)],
        ['Total Paid', formatCurrency(patientData.summary.totalPaidAmount)],
        ['Outstanding', formatCurrency(patientData.summary.pendingAmount)],
        ['Sessions Purchased', String(patientData.summary.totalSessionsPurchased)],
        ['Sessions Completed', String(patientData.summary.totalSessionsCompleted)],
        ['Sessions Remaining', String(patientData.summary.sessionsRemaining)],
      ],
      styles: { fontSize: 10, cellPadding: 4 },
    })
    doc.save(`${patientData.patient.patientId}-history.pdf`)
  }

  // ── WhatsApp send (uses existing mobile data) ──
  const handleWhatsApp = () => {
    if (!patientData?.patient?.mobile) return
    const phone = patientData.patient.mobile.replace(/\D/g, '')
    window.open(`https://wa.me/${phone}`, '_blank')
  }

  // ── Guard states ──────────────────────────────────────────────────────────

  if (!selectedPatientId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-gray-500 text-sm">Select a patient from the history list.</p>
          <button onClick={handleBack} className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700">
            Back to Patient History
          </button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-gray-200 rounded-lg" />
        <div className="h-40 bg-gray-200 rounded-2xl" />
        <div className="h-96 bg-gray-200 rounded-2xl" />
      </div>
    )
  }

  if (!patientData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-gray-500 text-sm">Unable to load patient history.</p>
          <button onClick={handleBack} className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700">
            Back to Patient History
          </button>
        </div>
      </div>
    )
  }

  const { patient, summary, appointments, assessments, therapySessions, invoices, payments } = patientData

  // Split appointments into upcoming vs completed
  const upcomingAppts = appointments.filter(
    (a) => !a.status?.toLowerCase().includes('complet') && !a.status?.toLowerCase().includes('cancel')
  )
  const completedAppts = appointments.filter(
    (a) => a.status?.toLowerCase().includes('complet')
  )

  // TODO: Backend API integration required — package progress data
  const sessionsCompleted = summary?.totalSessionsCompleted ?? 0
  const sessionsPurchased = summary?.totalSessionsPurchased ?? 24
  const sessionsRemaining = summary?.sessionsRemaining ?? (sessionsPurchased - sessionsCompleted)
  const progressPercent = sessionsPurchased > 0 ? Math.round((sessionsCompleted / sessionsPurchased) * 100) : 0

  const parentDisplay = patient.parentName || patient.fatherName || patient.motherName || 'N/A'

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Breadcrumb ── */}
      <div className="bg-white border-b border-gray-100 px-6 py-3 flex items-center gap-2 text-sm">
        <button onClick={handleBack} className="text-gray-400 hover:text-gray-600 transition-colors">
          Patients
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-gray-300" />
        <span className="text-gray-900 font-medium">Patient Details</span>
        <div className="ml-auto flex gap-2">
          {/* WhatsApp CTA — top right */}
          <button
            onClick={handleWhatsApp}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-500 text-white text-sm font-medium hover:bg-green-600 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.554 4.118 1.523 5.847L.057 23.49a.5.5 0 0 0 .625.596l5.763-1.514A11.942 11.942 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.9a9.894 9.894 0 0 1-5.045-1.381l-.362-.215-3.75.985.999-3.648-.236-.374A9.86 9.86 0 0 1 2.1 12C2.1 6.534 6.534 2.1 12 2.1S21.9 6.534 21.9 12 17.466 21.9 12 21.9z"/>
            </svg>
            WhatsApp
          </button>
          {/* <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Edit Patient
          </button> */}
        </div>
      </div>

      <div className="px-6 py-5">
        <div className="flex gap-5">

          {/* ══ LEFT + CENTRE COLUMN ══════════════════════════════════════════ */}
          <div className="flex-1 min-w-0 space-y-5">

            {/* ── Profile Header Card ── */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex flex-wrap items-start gap-5">

                {/* Avatar */}
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-100 to-blue-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {/* TODO: Backend API — patient photo URL if available */}
                  <span className="text-2xl font-bold text-violet-600">
                    {patient.name?.charAt(0)?.toUpperCase() ?? '?'}
                  </span>
                </div>

                {/* Name + meta */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl font-bold text-gray-900">{patient.name}</h1>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                      Active
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
                    <span className="font-medium text-gray-700">{patient.patientId}</span>
                    {patient.age && <span>{patient.age} Y</span>}
                    {patient.gender && <span className="capitalize">{patient.gender}</span>}
                    {patient.dateOfBirth && <span>DOB: {formatDate(patient.dateOfBirth)}</span>}
                    {patient.mobile && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" /> {patient.mobile}
                      </span>
                    )}
                  </div>
                  {parentDisplay !== 'N/A' && (
                    <p className="mt-1 text-sm text-gray-500">
                      Parent: <span className="font-medium text-gray-700">{parentDisplay}</span>
                    </p>
                  )}
                </div>

                {/* 3 Summary cards */}
                <div className="flex flex-wrap gap-3">
                  {/* Next Appointment */}
                  <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 min-w-[140px]">
                    <p className="text-xs text-violet-500 font-semibold mb-1 flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> Next Appointment
                    </p>
                    {/* TODO: Backend API — connect next appointment date */}
                    {upcomingAppts[0] ? (
                      <>
                        <p className="font-bold text-gray-900 text-sm">{formatDate(upcomingAppts[0].appointmentDate)}</p>
                        <p className="text-xs text-gray-400">{upcomingAppts[0].appointmentTime}</p>
                      </>
                    ) : (
                      <p className="text-sm text-gray-400">None scheduled</p>
                    )}
                  </div>

                  {/* Primary Therapist */}
                  <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 min-w-[140px]">
                    <p className="text-xs text-blue-500 font-semibold mb-1 flex items-center gap-1">
                      <User className="h-3 w-3" /> Primary Therapist
                    </p>
                    {/* TODO: Backend API — connect primary therapist field */}
                    <p className="font-bold text-gray-900 text-sm">
                      {appointments[0]?.therapistName || 'Not assigned'}
                    </p>
                    <p className="text-xs text-gray-400">Speech Therapist</p>
                  </div>

                  {/* Current Package */}
                  <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 min-w-[140px]">
                    <p className="text-xs text-red-400 font-semibold mb-1 flex items-center gap-1">
                      <Package className="h-3 w-3" /> Current Package
                    </p>
                    {/* TODO: Backend API — connect current package name */}
                    <p className="font-bold text-gray-900 text-sm">
                      {patient.diagnosis || 'Speech Therapy'}
                    </p>
                    <p className="text-xs text-gray-400">{sessionsCompleted} / {sessionsPurchased} Sessions</p>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Navigation Tabs ── */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="border-b border-gray-100 px-2 flex overflow-x-auto scrollbar-hide">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-shrink-0 px-4 py-3.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
                      activeTab === tab.id
                        ? 'border-violet-600 text-violet-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-5 space-y-6">

                {/* ── OVERVIEW TAB ── */}
                {activeTab === 'overview' && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <InfoBlock label="Patient ID" value={patient.patientId} />
                    <InfoBlock label="Age" value={patient.age ? `${patient.age} years` : 'N/A'} />
                    <InfoBlock label="Gender" value={patient.gender || 'N/A'} />
                    <InfoBlock label="Date of Birth" value={formatDate(patient.dateOfBirth)} />
                    <InfoBlock label="Mobile" value={patient.mobile || 'N/A'} />
                    <InfoBlock label="Parent / Guardian" value={parentDisplay} />
                    <InfoBlock label="Diagnosis" value={patient.diagnosis || 'N/A'} />
                    <InfoBlock label="Address" value={patient.address || 'N/A'} />
                    <InfoBlock label="Total Package" value={formatCurrency(summary?.totalPackageAmount)} />
                    <InfoBlock label="Total Paid" value={formatCurrency(summary?.totalPaidAmount)} />
                    <InfoBlock label="Outstanding" value={formatCurrency(summary?.pendingAmount)} />
                    <InfoBlock label="Total Appointments" value={String(summary?.totalAppointments ?? 0)} />
                  </div>
                )}

                {/* ── APPOINTMENT HISTORY TAB ── */}
                {activeTab === 'appointments' && (
                  <div className="space-y-6">
                    {/* UPCOMING */}
                    <div>
                      <h3 className="text-sm font-semibold text-teal-600 uppercase tracking-wide flex items-center gap-2 mb-3">
                        <Calendar className="h-4 w-4" /> Upcoming Appointments
                      </h3>
                      <div className="rounded-xl border border-gray-100 overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                              {['Date', 'Time', 'Therapy Type', 'Therapist', 'Location / Room', 'Status', 'Action'].map((h) => (
                                <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3 whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {upcomingAppts.length === 0 ? (
                              <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-400">No upcoming appointments</td></tr>
                            ) : (
                              upcomingAppts.map((a) => <AppointmentRow key={a.id} appt={a} onWhatsApp={handleWhatsApp} />)
                            )}
                          </tbody>
                        </table>
                        {upcomingAppts.length > 0 && (
                          <div className="px-4 py-3 border-t border-gray-50 flex items-center justify-between text-xs text-gray-400 bg-gray-50/50">
                            <span>Showing 1 to {upcomingAppts.length} of {upcomingAppts.length} upcoming appointments</span>
                            <button className="text-violet-600 font-medium hover:underline flex items-center gap-1">
                              View All Upcoming <ChevronRight className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* COMPLETED */}
                    <div>
                      <h3 className="text-sm font-semibold text-green-600 uppercase tracking-wide flex items-center gap-2 mb-3">
                        <CheckCircle2 className="h-4 w-4" /> Completed Appointments
                      </h3>
                      <div className="rounded-xl border border-gray-100 overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                              {['Date', 'Time', 'Therapy Type', 'Therapist', 'Location / Room', 'Status', 'Action'].map((h) => (
                                <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3 whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {completedAppts.length === 0 ? (
                              <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-400">No completed appointments</td></tr>
                            ) : (
                              completedAppts.map((a) => <AppointmentRow key={a.id} appt={a} onWhatsApp={handleWhatsApp} />)
                            )}
                          </tbody>
                        </table>
                        {completedAppts.length > 0 && (
                          <div className="px-4 py-3 border-t border-gray-50 flex items-center justify-between text-xs text-gray-400 bg-gray-50/50">
                            <span>Showing 1 to {Math.min(completedAppts.length, 5)} of {completedAppts.length} completed appointments</span>
                            <button className="text-violet-600 font-medium hover:underline flex items-center gap-1">
                              View All Completed <ChevronRight className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── SESSION HISTORY TAB ── */}
                {activeTab === 'sessions' && (
                  <div className="rounded-xl border border-gray-100 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          {['Date', 'Time', 'Therapist', 'Status'].map((h) => (
                            <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {therapySessions.length === 0 ? (
                          <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-400">No sessions found.</td></tr>
                        ) : therapySessions.map((s) => {
                          const st = statusStyle(s.status)
                          return (
                            <tr key={s.id} className="hover:bg-gray-50/60">
                              <td className="px-4 py-3 font-medium text-gray-800">{formatDate(s.sessionDate)}</td>
                              <td className="px-4 py-3 text-gray-600">{s.sessionTime || 'N/A'}</td>
                              <td className="px-4 py-3 text-gray-700">{s.therapistName || 'N/A'}</td>
                              <td className="px-4 py-3"><span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${st.badge}`}>{s.status || 'N/A'}</span></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* ── ASSESSMENT HISTORY TAB ── */}
                {activeTab === 'assessments' && (
                  <div className="rounded-xl border border-gray-100 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          {['Date', 'Type', 'Therapist', 'Status'].map((h) => (
                            <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {assessments.length === 0 ? (
                          <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-400">No assessments found.</td></tr>
                        ) : assessments.map((a) => {
                          const st = statusStyle(a.status)
                          return (
                            <tr key={a.id} className="hover:bg-gray-50/60">
                              <td className="px-4 py-3 font-medium text-gray-800">{formatDate(a.assessmentDate)}</td>
                              <td className="px-4 py-3 text-gray-700">{a.assessmentType || 'N/A'}</td>
                              <td className="px-4 py-3 text-gray-700">{a.therapistName || 'N/A'}</td>
                              <td className="px-4 py-3"><span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${st.badge}`}>{a.status || 'N/A'}</span></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* ── DOCUMENTS TAB ── */}
                {activeTab === 'documents' && (
                  <div className="py-12 text-center">
                    {/* TODO: Backend API integration required — documents list */}
                    <FileText className="h-10 w-10 text-gray-200 mx-auto mb-3" />
                    <p className="text-sm text-gray-400 font-medium">No documents uploaded yet</p>
                  </div>
                )}

                {/* ── NOTES TAB ── */}
                {activeTab === 'notes' && (
                  <div className="py-12 text-center">
                    {/* TODO: Backend API integration required — session notes */}
                    <ClipboardList className="h-10 w-10 text-gray-200 mx-auto mb-3" />
                    <p className="text-sm text-gray-400 font-medium">No notes added yet</p>
                  </div>
                )}

                {/* ── INVOICES & PAYMENTS TAB ── */}
                {activeTab === 'invoices' && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 mb-3">Invoices</h3>
                      <div className="rounded-xl border border-gray-100 overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                              {['Invoice No.', 'Date', 'Amount', 'Status'].map((h) => (
                                <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {invoices.length === 0 ? (
                              <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-400">No invoices found.</td></tr>
                            ) : invoices.map((inv) => {
                              const st = statusStyle(inv.status)
                              return (
                                <tr key={inv.id} className="hover:bg-gray-50/60">
                                  <td className="px-4 py-3 text-violet-600 font-medium">{inv.invoiceNumber || inv.id}</td>
                                  <td className="px-4 py-3 text-gray-700">{formatDate(inv.invoiceDate)}</td>
                                  <td className="px-4 py-3 font-medium text-gray-800">{formatCurrency(inv.totalAmount)}</td>
                                  <td className="px-4 py-3"><span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${st.badge}`}>{inv.status || 'N/A'}</span></td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 mb-3">Payment Transactions</h3>
                      <div className="rounded-xl border border-gray-100 overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                              {['Date', 'Method', 'Amount', 'Reference'].map((h) => (
                                <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {payments.length === 0 ? (
                              <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-400">No payments found.</td></tr>
                            ) : payments.map((p) => (
                              <tr key={p.id} className="hover:bg-gray-50/60">
                                <td className="px-4 py-3 text-gray-700">{formatDate(p.paymentDate)}</td>
                                <td className="px-4 py-3 text-gray-600">{p.paymentMethod || 'N/A'}</td>
                                <td className="px-4 py-3 font-medium text-green-700">{formatCurrency(p.amount)}</td>
                                <td className="px-4 py-3 text-gray-500">{p.referenceNumber || 'N/A'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>

            {/* ── WhatsApp footer hint ── */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-3 flex flex-wrap gap-6 text-xs text-gray-500">
              <span className="flex items-center gap-2">
                💡 You will receive WhatsApp reminders 1 day before the appointment.
              </span>
              <span className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-green-500 flex-shrink-0">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.554 4.118 1.523 5.847L.057 23.49a.5.5 0 0 0 .625.596l5.763-1.514A11.942 11.942 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.9a9.894 9.894 0 0 1-5.045-1.381l-.362-.215-3.75.985.999-3.648-.236-.374A9.86 9.86 0 0 1 2.1 12C2.1 6.534 6.534 2.1 12 2.1S21.9 6.534 21.9 12 17.466 21.9 12 21.9z"/>
                </svg>
                Click on WhatsApp icon to send appointment details to parent.
              </span>
            </div>

          </div>

          {/* ══ RIGHT SIDEBAR ════════════════════════════════════════════════ */}
          <div className="w-72 flex-shrink-0 space-y-4">

            {/* Session Package Summary */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-violet-100 flex items-center justify-center">
                  <Layers className="h-4 w-4 text-violet-600" />
                </div>
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide">Session Package Summary</h3>
              </div>

              {/* TODO: Backend API integration required — package details API */}
              <p className="font-bold text-gray-900 text-base">{patient.diagnosis || 'Speech Therapy'}</p>
              <p className="text-xs text-gray-400 mb-3">{sessionsPurchased} Sessions Package</p>

              {/* Progress bar */}
              <div className="mb-1">
                <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 rounded-full transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs mt-2">
                <span className="text-gray-600 font-medium">{sessionsCompleted} / {sessionsPurchased} Sessions Completed</span>
                <span className="text-gray-500 font-bold">{sessionsRemaining} <span className="font-normal">Remaining</span></span>
              </div>

              {/* TODO: Backend API integration required — package validity dates */}
              <div className="mt-4 pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-400 mb-0.5">Validity</p>
                <p className="text-xs font-medium text-gray-700">01 Jan 2025 – 01 Jul 2025</p>
              </div>

              <button className="mt-3 w-full py-2 rounded-lg border border-violet-200 text-violet-600 text-xs font-medium hover:bg-violet-50 transition-colors">
                View Package Details
              </button>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center">
                  <BarChart2 className="h-4 w-4 text-amber-600" />
                </div>
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide">Quick Actions</h3>
              </div>
              <div className="space-y-2">
                <QuickActionBtn icon={<Calendar className="h-4 w-4" />} label="Book Appointment" />
                <QuickActionBtn icon={<Plus className="h-4 w-4" />} label="Add Session Note" />
                <QuickActionBtn icon={<ClipboardList className="h-4 w-4" />} label="View Session History" onClick={() => setActiveTab('sessions')} />
              </div>

              {/* WhatsApp */}
              <div className="mt-3 pt-3 border-t border-gray-100">
                <button
                  onClick={handleWhatsApp}
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-green-50 border border-green-100 text-green-700 text-sm font-medium hover:bg-green-100 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-green-600">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.554 4.118 1.523 5.847L.057 23.49a.5.5 0 0 0 .625.596l5.763-1.514A11.942 11.942 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.9a9.894 9.894 0 0 1-5.045-1.381l-.362-.215-3.75.985.999-3.648-.236-.374A9.86 9.86 0 0 1 2.1 12C2.1 6.534 6.534 2.1 12 2.1S21.9 6.534 21.9 12 17.466 21.9 12 21.9z"/>
                    </svg>
                    Send Message on WhatsApp
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Appointment Summary */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-blue-600" />
                </div>
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide">Appointment Summary</h3>
              </div>
              {/* TODO: Backend API integration required — appointment summary counts */}
              <div className="space-y-3">
                <SummaryRow label="Total Appointments" value={summary?.totalAppointments ?? appointments.length} />
                <SummaryRow label="Completed" value={completedAppts.length} color="text-green-600" />
                <SummaryRow label="Upcoming" value={upcomingAppts.length} color="text-blue-600" />
                <SummaryRow label="Cancelled / No Show" value={appointments.filter(a => a.status?.toLowerCase().includes('cancel') || a.status?.toLowerCase().includes('no show')).length} color="text-red-500" />
              </div>
              <button className="mt-4 w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors">
                <BarChart2 className="h-3.5 w-3.5" /> View Full Report
              </button>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleExportDetails}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-600 shadow-sm hover:bg-gray-50 transition-colors"
              >
                <Download className="h-3.5 w-3.5" /> Export PDF
              </button>
              <button
                onClick={handlePrintDetails}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-600 shadow-sm hover:bg-gray-50 transition-colors"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
              <button
                onClick={handleBack}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-600 shadow-sm hover:bg-gray-50 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Small Helper Components ──────────────────────────────────────────────────

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-gray-400 font-medium">{label}</p>
      <p className="text-sm text-gray-800 font-medium">{value}</p>
    </div>
  )
}

function QuickActionBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-700 font-medium hover:bg-violet-50 hover:border-violet-100 hover:text-violet-700 transition-colors"
    >
      <span className="text-gray-400">{icon}</span>
      {label}
    </button>
  )
}

function SummaryRow({ label, value, color = 'text-gray-900' }: { label: string; value: number; color?: string }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-sm text-gray-500">{label}</span>
      <span className={`text-sm font-bold ${color}`}>{value}</span>
    </div>
  )
}