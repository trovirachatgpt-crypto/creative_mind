'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import {
  Plus,
  Eye,
  CheckCircle2,
  ClipboardCheck,
  Filter,
  User,
  Search,
  Stethoscope,
  Calendar,
  FileText,
  ChevronDown,
  ChevronUp,
  Clock,
  UserX,
  XCircle,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { authFetch } from '@/lib/api-client'

// Types
interface Patient {
  id: string
  patientId: string
  childName: string
  mobile: string
}

interface Assessment {
  id: string
  patientId: string
  type: string
  scheduledDate: string
  completedDate: string | null
  status: string
  therapistName: string | null
  findings: string | null
  recommendations: string | null
  notes: string | null
  createdAt: string
  patient?: { childName: string; patientId: string }
}

const ASSESSMENT_TYPES = [
  'Doctor Consultation',
  'Speech Assessment',
  'Occupational Therapy Assessment',
  'Autism Assessment',
  'ADHD Assessment',
  'IQ Assessment',
  'DP3 Assessment',
  'Learning Disability Assessment',
]

function getStatusBadge(status: string) {
  const map: Record<string, { label: string; className: string }> = {
    scheduled: { label: 'Scheduled', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400' },
    // in_progress: { label: 'In Progress', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' },
    completed: { label: 'Completed', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' },
    cancelled: { label: 'Cancelled', className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' },
    confirmed: { label: 'Confirmed', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' },
    rescheduled: { label: 'Rescheduled', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' },
    no_show: { label: 'No Show', className: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400' },
  }
  const s = map[status] || { label: status, className: '' }
  return <Badge className={s.className}>{s.label}</Badge>
}

function getTypeBadge(type: string) {
  const colors: Record<string, string> = {
    'Doctor Consultation': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400',
    'Speech Assessment': 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400',
    'Occupational Therapy Assessment': 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
    'Autism Assessment': 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-400',
    'ADHD Assessment': 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-400',
    'IQ Assessment': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400',
    'DP3 Assessment': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
    'Learning Disability Assessment': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  }
  return (
    <Badge className={colors[type] || ''}>
      {type.replace(' Assessment', '').replace(' Consultation', '')}
    </Badge>
  )
}

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [patients, setPatients] = useState<Patient[]>([])
  const [patientSearch, setPatientSearch] = useState('')
  const [therapists, setTherapists] = useState<{ id: string; name: string; role: string }[]>([])
  const [therapistSearch, setTherapistSearch] = useState('')
  const [therapistsLoading, setTherapistsLoading] = useState(true)
  const { toast } = useToast()

  // Dialogs
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false)
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null)

  // Action dialog (Accept/Reschedule/No Show/Cancel)
  const [actionDialogOpen, setActionDialogOpen] = useState(false)
  const [actionAssessment, setActionAssessment] = useState<Assessment | null>(null)
  const [actionType, setActionType] = useState<'accept' | 'reschedule' | 'no_show' | 'cancel' | null>(null)
  const [actionNote, setActionNote] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionSubmitting, setActionSubmitting] = useState(false)
  const [actionNotes, setActionNotes] = useState<Record<string, { action: string; note: string }>>({})

  // Schedule form
  const [form, setForm] = useState({
    patientId: '',
    type: 'Doctor Consultation',
    scheduledDate: format(new Date(), 'yyyy-MM-dd'),
    therapistName: '',
    status: 'scheduled',
    findings: '',
    recommendations: '',
    notes: '',
  })

  // Complete form
  const [completeForm, setCompleteForm] = useState({
    findings: '',
    recommendations: '',
    notes: '',
  })

  const fetchAssessments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '100' })
      if (typeFilter !== 'all') params.set('type', typeFilter)
      if (statusFilter !== 'all') params.set('status', statusFilter)
      const res = await fetch(`/api/assessments?${params.toString()}`)
      if (res.ok) {
        const json = await res.json()
        setAssessments(json.assessments || [])
      }
    } catch {
      console.error('Failed to fetch assessments')
    } finally {
      setLoading(false)
    }
  }, [typeFilter, statusFilter])

  const fetchPatients = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: '200', search: patientSearch })
      const res = await authFetch(`/api/patients?${params.toString()}`)
      if (res.ok) {
        const json = await res.json()
        setPatients(json.patients || [])
      }
    } catch {
      // silent
    }
  }, [patientSearch])

  const fetchTherapists = useCallback(async () => {
    setTherapistsLoading(true)
    try {
      const res = await fetch('/api/users')
      if (res.ok) {
        const json = await res.json()
        const therapistRoles = new Set([
          'therapist_speech',
          'therapist_ot',
          'therapist_behavioral',
          'therapist_remedial',
        ])
        const loaded = Array.isArray(json) ? json.filter((u: any) => u?.name && therapistRoles.has(u.role)) : []
        setTherapists(loaded)
      }
    } catch {
      // silent
    } finally {
      setTherapistsLoading(false)
    }
  }, [])

  useEffect(() => { fetchAssessments() }, [fetchAssessments])
  useEffect(() => { fetchPatients() }, [fetchPatients])
  useEffect(() => {
    if (scheduleDialogOpen || addDialogOpen) fetchTherapists()
  }, [scheduleDialogOpen, addDialogOpen, fetchTherapists])

  const filteredTherapists = therapists.filter((t) => t.name.toLowerCase().includes(therapistSearch.toLowerCase()))

  const handleSchedule = async () => {
    if (!form.patientId) {
      toast({ title: 'Error', description: 'Please select a patient', variant: 'destructive' })
      return
    }
    try {
      const res = await fetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          scheduledDate: new Date(form.scheduledDate).toISOString(),
        }),
      })
      if (res.ok) {
        toast({ title: 'Success', description: 'Assessment scheduled successfully' })
        setScheduleDialogOpen(false)
          setForm({
            patientId: '', type: 'Doctor Consultation', scheduledDate: format(new Date(), 'yyyy-MM-dd'),
            therapistName: '', status: 'scheduled', findings: '', recommendations: '', notes: '',
          })
          fetchAssessments()
      } else {
        const json = await res.json()
        toast({ title: 'Error', description: json.error || 'Failed to schedule assessment', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to schedule assessment', variant: 'destructive' })
    }
  }

  const handleAddAssessment = async () => {
    // Reuse schedule flow for Add Assessment (frontend-only change uses same API)
    await handleSchedule()
  }

  const openComplete = (assessment: Assessment) => {
    setSelectedAssessment(assessment)
    setCompleteForm({
      findings: assessment.findings || '',
      recommendations: assessment.recommendations || '',
      notes: assessment.notes || '',
    })
    setCompleteDialogOpen(true)
  }

  const handleComplete = async () => {
    if (!selectedAssessment) return
    try {
      const res = await fetch('/api/assessments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedAssessment.id,
          status: 'completed',
          findings: completeForm.findings,
          recommendations: completeForm.recommendations,
          notes: completeForm.notes,
        }),
      })
      if (res.ok) {
        toast({ title: 'Success', description: 'Assessment completed with findings' })
        setCompleteDialogOpen(false)
        setSelectedAssessment(null)
        fetchAssessments()
      } else {
        toast({ title: 'Error', description: 'Failed to complete assessment', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to complete assessment', variant: 'destructive' })
    }
  }

  const cancelAssessment = async (id: string) => {
    // Deprecated - use action dialog flow instead. Keep for compatibility.
    try {
      const res = await fetch('/api/assessments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'cancelled' }),
      })
      if (res.ok) {
        toast({ title: 'Success', description: 'Assessment cancelled' })
        fetchAssessments()
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to cancel assessment', variant: 'destructive' })
    }
  }

  const updateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch('/api/assessments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      })
      if (res.ok) {
        toast({ title: 'Success', description: `Assessment marked as ${status.replace('_', ' ')}` })
        await fetchAssessments()
        return true
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update assessment', variant: 'destructive' })
    }
    return false
  }

  const openActionDialog = (assessment: Assessment, type: 'accept' | 'reschedule' | 'no_show' | 'cancel') => {
    setActionAssessment(assessment)
    setActionType(type)
    setActionNote('')
    setActionError('')
    setActionDialogOpen(true)
  }

  const submitAction = async () => {
    if (!actionAssessment || !actionType) return
    if (!actionNote.trim()) {
      setActionError('Reason is required')
      return
    }
    setActionSubmitting(true)
    const id = actionAssessment.id
    const map: Record<string, string> = {
      accept: 'confirmed',
      reschedule: 'rescheduled',
      no_show: 'no_show',
      cancel: 'cancelled',
    }
    const newStatus = map[actionType]
    try {
      const ok = await updateStatus(id, newStatus)
      if (ok) {
        if (actionType === 'cancel') {
          setAssessments(prev => prev.map(a => a.id === id ? { ...a, status: newStatus, notes: actionNote } : a))
        } else {
          setAssessments(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a))
          setActionNotes(prev => ({ ...prev, [id]: { action: actionType, note: actionNote } }))
        }
      }
    } finally {
      setActionSubmitting(false)
      setActionDialogOpen(false)
      setActionAssessment(null)
      setActionType(null)
      setActionNote('')
      setActionError('')
    }
  }

  const openView = (assessment: Assessment) => {
    setSelectedAssessment(assessment)
    setViewDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Card>
          <CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent>
        </Card>
      </div>
    )
  }

  // Stats
  const scheduled = assessments.filter(a => a.status === 'scheduled').length
  const inProgress = assessments.filter(a => a.status === 'in_progress').length
  const completed = assessments.filter(a => a.status === 'completed').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assessments</h1>
          <p className="text-muted-foreground text-sm">Schedule and track patient assessments</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setAddDialogOpen(true)} variant="ghost" className="gap-2">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add Assessment</span>
            <span className="sm:hidden">Add</span>
          </Button>
          <Button onClick={() => setScheduleDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Schedule Assessment</span>
            <span className="sm:hidden">Schedule</span>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/40">
              <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Scheduled</p>
              <p className="text-xl font-bold">{scheduled}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40">
              <Stethoscope className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            {/* <div>
              <p className="text-sm text-muted-foreground">In Progress</p>
              <p className="text-xl font-bold">{inProgress}</p>
            </div> */}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
              <ClipboardCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Completed</p>
              <p className="text-xl font-bold">{completed}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Filter className="h-4 w-4" />
            Filters:
          </div>
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[200px] h-9">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {ASSESSMENT_TYPES.map(t => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px] h-9">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                {/* <SelectItem value="in_progress">In Progress</SelectItem> */}
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="text-sm text-muted-foreground">
            {assessments.length} assessment{assessments.length !== 1 ? 's' : ''}
          </div>
        </div>
      </Card>

      {/* Assessment Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8" />
                <TableHead>Patient</TableHead>
                <TableHead className="hidden sm:table-cell">Type</TableHead>
                <TableHead className="hidden md:table-cell">Scheduled</TableHead>
                <TableHead className="hidden lg:table-cell">Completed</TableHead>
                <TableHead className="hidden xl:table-cell">Therapist</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assessments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No assessments found. Schedule your first assessment.
                  </TableCell>
                </TableRow>
              ) : (
                assessments.map(assessment => (
                  <React.Fragment key={assessment.id}>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => setExpandedRow(expandedRow === assessment.id ? null : assessment.id)}
                        >
                          {expandedRow === assessment.id
                            ? <ChevronUp className="h-4 w-4" />
                            : <ChevronDown className="h-4 w-4" />}
                        </Button>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{assessment.patient?.childName || 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground">{assessment.patient?.patientId}</p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {getTypeBadge(assessment.type)}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {format(new Date(assessment.scheduledDate), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">
                        {assessment.completedDate
                          ? format(new Date(assessment.completedDate), 'dd MMM yyyy')
                          : <span className="text-muted-foreground">-</span>}
                      </TableCell>
                      <TableCell className="hidden xl:table-cell text-sm">
                        {assessment.therapistName || <span className="text-muted-foreground">-</span>}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(assessment.status)}
                        {assessment.status === 'cancelled' && assessment.notes && (
                          <div className="text-xs text-muted-foreground mt-1">Reason: {assessment.notes}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openView(assessment)}
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {(assessment.status === 'scheduled' || assessment.status === 'in_progress') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openComplete(assessment)}
                              title="Complete Assessment"
                            >
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            </Button>
                          )}
                          {assessment.status !== 'completed' && assessment.status !== 'cancelled' && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openActionDialog(assessment, 'accept')}
                                title="Accept Assessment"
                              >
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openActionDialog(assessment, 'reschedule')}
                                title="Reschedule Assessment"
                              >
                                <Clock className="h-4 w-4 text-amber-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openActionDialog(assessment, 'no_show')}
                                title="Mark No Show"
                              >
                                <UserX className="h-4 w-4 text-amber-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openActionDialog(assessment, 'cancel')}
                                title="Cancel Assessment"
                              >
                                <XCircle className="h-4 w-4 text-red-500" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                    {/* Expanded row showing quick details */}
                    {expandedRow === assessment.id && (
                      <TableRow className="bg-muted/30">
                        <TableCell colSpan={8}>
                          <div className="py-3 px-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Type</p>
                                <p>{assessment.type}</p>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Scheduled Date</p>
                                <p>{format(new Date(assessment.scheduledDate), 'dd MMM yyyy')}</p>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Therapist</p>
                                <p>{assessment.therapistName || 'Not assigned'}</p>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Status</p>
                                <div className="mt-0.5">{getStatusBadge(assessment.status)}</div>
                              </div>
                            </div>
                            {assessment.findings && (
                              <div className="mt-3 pt-3 border-t">
                                <p className="text-xs font-medium text-muted-foreground mb-1">Findings</p>
                                <p className="text-sm">{assessment.findings}</p>
                              </div>
                            )}
                            {assessment.recommendations && (
                              <div className="mt-2">
                                <p className="text-xs font-medium text-muted-foreground mb-1">Recommendations</p>
                                <p className="text-sm">{assessment.recommendations}</p>
                              </div>
                            )}
                            {(!assessment.findings && !assessment.recommendations) && (
                              <p className="mt-2 text-sm text-muted-foreground italic">No findings or recommendations recorded yet.</p>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Schedule Assessment Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Schedule Assessment</DialogTitle>
            <DialogDescription>Schedule a new assessment for a patient.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Patient *</Label>
              <div className="space-y-2">
                <Input
                  placeholder="Search patients..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                />
                <Select value={form.patientId} onValueChange={(v) => setForm(prev => ({ ...prev, patientId: v }))}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a patient" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {patients.map(p => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.patientId} - {p.childName} ({p.mobile})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Assessment Type *</Label>
              <Select value={form.type} onValueChange={(v) => setForm(prev => ({ ...prev, type: v }))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSESSMENT_TYPES.map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Assessment Date *</Label>
              <Input
                type="date"
                value={form.scheduledDate}
                onChange={(e) => setForm(prev => ({ ...prev, scheduledDate: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Therapist</Label>
              <Select value={form.therapistName || ''} onValueChange={(value) => setForm(prev => ({ ...prev, therapistName: value }))}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select therapist" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <div className="px-3 py-2">
                    <Input
                      placeholder="Search therapists..."
                      value={therapistSearch}
                      onChange={(e) => setTherapistSearch(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  {therapistsLoading ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">Loading therapists...</div>
                  ) : filteredTherapists.length === 0 ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">No therapists found</div>
                  ) : (
                    filteredTherapists.map(t => (
                      <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm(prev => ({ ...prev, status: v }))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  {/* <SelectItem value="in_progress">In Progress</SelectItem> */}
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Findings</Label>
              <Textarea
                placeholder="Assessment findings..."
                value={form.findings}
                onChange={(e) => setForm(prev => ({ ...prev, findings: e.target.value }))}
                rows={3}
              />
            </div>
{/* 
            <div className="space-y-2">
              <Label>Recommendations</Label>
              <Textarea
                placeholder="Recommendations based on findings..."
                value={form.recommendations}
                onChange={(e) => setForm(prev => ({ ...prev, recommendations: e.target.value }))}
                rows={3}
              />
            </div> */}

            {/* <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                placeholder="Additional notes..."
                value={form.notes}
                onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                rows={2}
              />
            </div> */}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSchedule}>Schedule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Assessment Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Assessment</DialogTitle>
            <DialogDescription>Create a new assessment entry for a patient.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Patient *</Label>
              <div className="space-y-2">
                <Input
                  placeholder="Search patients..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                />
                <Select value={form.patientId} onValueChange={(v) => setForm(prev => ({ ...prev, patientId: v }))}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a patient" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {patients.map(p => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.patientId} - {p.childName} ({p.mobile})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Assessment Type *</Label>
              <Select value={form.type} onValueChange={(v) => setForm(prev => ({ ...prev, type: v }))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSESSMENT_TYPES.map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Assessment Date *</Label>
              <Input
                type="date"
                value={form.scheduledDate}
                onChange={(e) => setForm(prev => ({ ...prev, scheduledDate: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Therapist</Label>
              <Select value={form.therapistName || ''} onValueChange={(value) => setForm(prev => ({ ...prev, therapistName: value }))}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select therapist" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <div className="px-3 py-2">
                    <Input
                      placeholder="Search therapists..."
                      value={therapistSearch}
                      onChange={(e) => setTherapistSearch(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  {therapistsLoading ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">Loading therapists...</div>
                  ) : filteredTherapists.length === 0 ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">No therapists found</div>
                  ) : (
                    filteredTherapists.map(t => (
                      <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Findings</Label>
              <Textarea
                placeholder="Assessment findings..."
                value={form.findings}
                onChange={(e) => setForm(prev => ({ ...prev, findings: e.target.value }))}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleAddAssessment(); setAddDialogOpen(false) }}>Add Assessment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Action Confirmation Dialog (Accept/Reschedule/No Show/Cancel) */}
      <Dialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {actionType === 'accept' && 'Accept Assessment'}
              {actionType === 'reschedule' && 'Reschedule Assessment'}
              {actionType === 'no_show' && 'Mark No Show'}
              {actionType === 'cancel' && 'Cancel Assessment'}
            </DialogTitle>
            <DialogDescription>
              {actionAssessment ? `${actionAssessment.patient?.childName} — ${actionAssessment.type}` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Reason / Notes *</Label>
            <Textarea value={actionNote} onChange={(e) => setActionNote(e.target.value)} rows={5} />
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialogOpen(false)} disabled={actionSubmitting}>Cancel</Button>
            <Button onClick={submitAction} disabled={actionSubmitting}>{actionSubmitting ? 'Saving...' : 'Submit'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Assessment Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Assessment Details</DialogTitle>
            <DialogDescription>
              {selectedAssessment?.type} - {selectedAssessment?.patient?.childName}
            </DialogDescription>
          </DialogHeader>
          {selectedAssessment && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Patient</p>
                  <p className="text-sm font-medium">{selectedAssessment.patient?.childName}</p>
                  <p className="text-xs text-muted-foreground">{selectedAssessment.patient?.patientId}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <div className="mt-0.5">{getStatusBadge(selectedAssessment.status)}</div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Type</p>
                  <div className="mt-0.5">{getTypeBadge(selectedAssessment.type)}</div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Therapist</p>
                  <p className="text-sm">{selectedAssessment.therapistName || 'Not assigned'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Scheduled Date</p>
                  <p className="text-sm">{format(new Date(selectedAssessment.scheduledDate), 'dd MMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Completed Date</p>
                  <p className="text-sm">
                    {selectedAssessment.completedDate
                      ? format(new Date(selectedAssessment.completedDate), 'dd MMM yyyy')
                      : 'Not completed'}
                  </p>
                </div>
              </div>

              {selectedAssessment.findings && (
                <div className="pt-3 border-t">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="h-4 w-4 text-primary" />
                    <p className="text-xs font-medium">Findings</p>
                  </div>
                  <div className="rounded-md border p-3">
                    <p className="text-sm whitespace-pre-wrap">{selectedAssessment.findings}</p>
                  </div>
                </div>
              )}

              {selectedAssessment.recommendations && (
                <div className="pt-2">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="h-4 w-4 text-primary" />
                    <p className="text-xs font-medium">Recommendations</p>
                  </div>
                  <div className="rounded-md border p-3">
                    <p className="text-sm whitespace-pre-wrap">{selectedAssessment.recommendations}</p>
                  </div>
                </div>
              )}

              {selectedAssessment.notes && (
                <div className="pt-2 border-t">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Notes</p>
                  <div className="rounded-md border p-3">
                    <p className="text-sm whitespace-pre-wrap">{selectedAssessment.notes}</p>
                  </div>
                </div>
              )}

              {(!selectedAssessment.findings && !selectedAssessment.recommendations && !selectedAssessment.notes) && (
                <div className="pt-3 border-t text-center">
                  <p className="text-sm text-muted-foreground italic">No details recorded for this assessment.</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewDialogOpen(false)}>Close</Button>
            {(selectedAssessment?.status === 'scheduled' || selectedAssessment?.status === 'in_progress') && (
              <Button onClick={() => { setViewDialogOpen(false); openComplete(selectedAssessment!) }}>
                <CheckCircle2 className="h-4 w-4 mr-2" />Complete Assessment
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Complete Assessment Dialog */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Complete Assessment</DialogTitle>
            <DialogDescription>
              Record findings and recommendations for {selectedAssessment?.patient?.childName}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 rounded-lg bg-muted/50 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-xs text-muted-foreground">Type</p>
                  <p className="font-medium">{selectedAssessment?.type}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Scheduled</p>
                  <p className="font-medium">
                    {selectedAssessment && format(new Date(selectedAssessment.scheduledDate), 'dd MMM yyyy')}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Findings *</Label>
              <Textarea
                placeholder="Enter assessment findings..."
                value={completeForm.findings}
                onChange={(e) => setCompleteForm(prev => ({ ...prev, findings: e.target.value }))}
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label>Recommendations *</Label>
              <Textarea
                placeholder="Enter recommendations..."
                value={completeForm.recommendations}
                onChange={(e) => setCompleteForm(prev => ({ ...prev, recommendations: e.target.value }))}
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                placeholder="Additional notes..."
                value={completeForm.notes}
                onChange={(e) => setCompleteForm(prev => ({ ...prev, notes: e.target.value }))}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompleteDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleComplete}>Complete Assessment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
