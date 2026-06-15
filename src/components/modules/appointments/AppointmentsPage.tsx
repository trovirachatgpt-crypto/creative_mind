'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { format, addDays } from 'date-fns'
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Bell,
  MessageCircle,
  CalendarDays,
  X,
  Phone,
  Plus,
  RotateCcw,
  ChevronDown,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Dialog,
  DialogContent,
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
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { authFetch } from '@/lib/api-client'

interface Patient {
  id: string
  patientId: string
  childName: string
  mobile: string
}

interface Appointment {
  id: string
  patientId: string
  title: string
  date: string
  startTime: string
  endTime: string
  therapistId: string | null
  status: string
  type: string | null
  notes: string | null
  patient?: Patient
  childName?: string
}

const MOCK_THERAPISTS = [
  { id: 't1', name: 'Anjali OT', role: 'Occupational Therapist' },
  { id: 't2', name: 'Rohit ST',  role: 'Speech Therapist' },
  { id: 't3', name: 'Pooja BT',  role: 'Behavioral Therapist' },
  { id: 't4', name: 'Neha RT',   role: 'Remedial Therapist' },
]

interface UnifiedApt {
  id: string
  name: string
  start: string
  end: string
  status: string
  therapistId: string
  isDatabaseRecord?: boolean
}

const MOCK_APTS: UnifiedApt[] = [
  { id: 'm1',  name: 'Viraj Singh',     start: '09:00 AM', end: '10:00 AM', status: 'confirmed', therapistId: 't1' },
  { id: 'm2',  name: 'Ayush Sharma',    start: '09:00 AM', end: '10:00 AM', status: 'confirmed', therapistId: 't2' },
  { id: 'm3',  name: 'Riya Patel',      start: '09:00 AM', end: '10:00 AM', status: 'confirmed', therapistId: 't3' },
  { id: 'm4',  name: 'Kabir Verma',     start: '09:00 AM', end: '10:00 AM', status: 'confirmed', therapistId: 't4' },
]

const TIME_ROWS = [
  '09:00 AM', '10:00 AM', '11:00 AM',
  'BREAK',
  '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM',
]

function getStatusCfg(status: string) {
  switch (status?.toLowerCase()) {
    case 'confirmed':
      return { dot: 'bg-green-500', text: 'text-green-600', label: 'Confirmed',      badge: 'bg-green-100 text-green-700',   cardBorder: 'border-l-2 border-l-green-400 bg-white',           icon: <CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> }
    case 'pending':
      return { dot: 'bg-amber-400', text: 'text-amber-600', label: 'Pending',        badge: 'bg-amber-100 text-amber-700',   cardBorder: 'border-l-2 border-l-amber-400 bg-amber-50/70',    icon: <Clock className="w-3.5 h-3.5 text-amber-400" /> }
    case 'cancelled':
      return { dot: 'bg-red-500',   text: 'text-red-500',   label: 'Cancelled',      badge: 'bg-red-100 text-red-700',       cardBorder: 'border-l-2 border-l-red-400 bg-red-50/70',        icon: <XCircle className="w-3.5 h-3.5 text-red-400" /> }
    case 'completed':
      return { dot: 'bg-blue-500',  text: 'text-blue-600',  label: 'Completed',      badge: 'bg-blue-100 text-blue-700',     cardBorder: 'border-l-2 border-l-blue-400 bg-blue-50/70',      icon: <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" /> }
    case 'scheduled':
      return { dot: 'bg-blue-400',  text: 'text-blue-600',  label: 'Scheduled',      badge: 'bg-blue-100 text-blue-700',     cardBorder: 'border-l-2 border-l-blue-300 bg-white',            icon: <Clock className="w-3.5 h-3.5 text-blue-400" /> }
    default:
      return { dot: 'bg-gray-400',  text: 'text-gray-600',  label: status,           badge: 'bg-gray-100 text-gray-700',     cardBorder: 'border-l-2 border-l-gray-300 bg-white',           icon: <Clock className="w-3.5 h-3.5 text-gray-400" /> }
  }
}

function TherapistAvatar({ name }: { name: string }) {
  const initials = name.split(' ').slice(0, 2).map((n) => n[0]).join('')
  return (
    <div className="w-7 h-7 text-[10px] rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold shrink-0">
      {initials}
    </div>
  )
}

function AptCard({ name, start, end, status, selected, onClick }: { name: string; start: string; end: string; status: string; selected?: boolean; onClick: () => void }) {
  const cfg = getStatusCfg(status)
  return (
    <div
      onClick={onClick}
      className={`rounded-lg px-2.5 py-2 mb-1 cursor-pointer transition-all shadow-sm ${cfg.cardBorder} ${selected ? 'ring-2 ring-blue-400' : 'hover:shadow-md'}`}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-gray-800 truncate leading-tight">{name}</p>
          <p className="text-[10px] text-gray-500 mt-0.5">{start} - {end}</p>
          <span className={`text-[10px] font-medium ${cfg.text}`}>{cfg.label}</span>
        </div>
        <div className="shrink-0 mt-0.5">{cfg.icon}</div>
      </div>
    </div>
  )
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 py-0.5 text-sm">
      <span className="w-4 shrink-0 flex items-center justify-center text-blue-500">{icon}</span>
      <span className="text-[11px] text-gray-500 w-20 shrink-0">{label}</span>
      <span className="text-[11px] text-gray-800 font-semibold flex-1">{value}</span>
    </div>
  )
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [patients, setPatients] = useState<Patient[]>([])
  const [calendarOpen, setCalendarOpen] = useState(false)
  const { toast } = useToast()

  const [unifiedProfileSearch, setUnifiedProfileSearch] = useState('')
  const [isFormDropdownOpen, setIsFormDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const [form, setForm] = useState({
    patientId: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    startTime: '09:00',
    endTime: '10:00',
    therapist: 't1',
    type: 'consultation',
    notes: '',
  })

  const [selectedUnifiedApt, setSelectedUnifiedApt] = useState<UnifiedApt | null>(MOCK_APTS[0])
  const [localMockApts, setLocalMockApts] = useState<UnifiedApt[]>(MOCK_APTS)

  const fetchAppointments = useCallback(async () => {
    setLoading(true)
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd')
      const params = new URLSearchParams()
      params.set('date', dateStr)
      if (statusFilter !== 'all') params.set('status', statusFilter)
      params.set('limit', '100')
      const res = await authFetch(`/api/appointments?${params.toString()}`)
      if (res.ok) {
        const json = await res.json()
        setAppointments(json.appointments || json || [])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [selectedDate, statusFilter])

  const fetchPatients = useCallback(async () => {
    try {
      const res = await authFetch('/api/patients?limit=200')
      if (res.ok) {
        const json = await res.json()
        setPatients(json.patients || [])
      }
    } catch (err) {
      console.error(err)
    }
  }, [])

  useEffect(() => { 
    fetchAppointments() 
    fetchPatients()

    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsFormDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [fetchAppointments, fetchPatients])

  const convertTimeTo12Hour = (timeStr: string): string => {
    if (!timeStr) return '09:00 AM'
    try {
      const [hourStr, minStr] = timeStr.split(':')
      let hours = parseInt(hourStr, 10)
      const ampm = hours >= 12 ? 'PM' : 'AM'
      hours = hours % 12
      hours = hours ? hours : 12
      return `${hours.toString().padStart(2, '0')}:${minStr} ${ampm}`
    } catch {
      return timeStr
    }
  }

  const mergedAppointmentsList = useMemo(() => {
    const formattedDbRecords: UnifiedApt[] = appointments.map((apt) => {
      const associatedPatient = patients.find(p => p.id === apt.patientId)
      return {
        id: apt.id,
        name: associatedPatient?.childName || apt.childName || 'Registered Child Node',
        start: convertTimeTo12Hour(apt.startTime),
        end: convertTimeTo12Hour(apt.endTime),
        status: apt.status || 'scheduled',
        therapistId: apt.therapistId || 't1',
        isDatabaseRecord: true
      }
    })

    return [...formattedDbRecords, ...localMockApts]
  }, [appointments, localMockApts, patients])

  const handleCreate = async () => {
    if (!form.patientId) {
      toast({ title: 'Error', description: 'Please select a patient', variant: 'destructive' })
      return
    }

    const selectedTherapistObject = MOCK_THERAPISTS.find(t => t.id === form.therapist)
    const activeTherapistName = selectedTherapistObject ? selectedTherapistObject.name : 'Unassigned Clinician'

    try {
      const res = await authFetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: form.patientId,
          date: form.date,
          startTime: form.startTime,
          endTime: form.endTime,
          therapistId: form.therapist || null,
          therapistName: activeTherapistName, 
          therapyType: form.type === 'therapy' ? 'Therapy Session' : form.type === 'assessment' ? 'Intake Evaluation' : 'Consultation',
          title: `Appointment - ${form.type}`,
          notes: form.notes || ''
        }),
      })

      if (res.ok) {
        toast({ title: 'Success', description: 'Appointment scheduled successfully' })
        setDialogOpen(false)
        setUnifiedProfileSearch('')
        setForm({ 
          patientId: '', 
          date: format(selectedDate, 'yyyy-MM-dd'), 
          startTime: '09:00', 
          endTime: '10:00', 
          therapist: 't1', 
          type: 'consultation', 
          notes: '' 
        })
        fetchAppointments() 
      }
    } catch { /* error fallback */ }
  }

  const updateMockStatus = (id: string, status: string) => {
    setLocalMockApts(prev => prev.map(a => a.id === id ? { ...a, status } : a))
    if (selectedUnifiedApt?.id === id) {
      setSelectedUnifiedApt(prev => prev ? { ...prev, status } : null)
    }
  }

  const appointmentsFilteredForGrid = (therapistId: string, timeLabel: string) =>
    mergedAppointmentsList.filter(a => a.therapistId === therapistId && a.start === timeLabel)

  const filteredPatientsList = useMemo(() => {
    if (!unifiedProfileSearch) return patients.slice(0, 6)
    return patients.filter(p => 
      p.childName.toLowerCase().includes(unifiedProfileSearch.toLowerCase()) ||
      p.patientId.toLowerCase().includes(unifiedProfileSearch.toLowerCase())
    )
  }, [patients, unifiedProfileSearch])

  if (loading) return <div className="p-12"><Skeleton className="h-40 w-full" /></div>

  return (
    <div className="flex flex-col h-screen bg-gray-50 overflow-hidden">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <CalendarDays className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 leading-tight">Appointments Matrix</h1>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto px-6 py-4 space-y-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-3 flex items-center gap-3 flex-wrap">
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <button className="text-sm font-semibold text-gray-800 hover:text-blue-600 transition-colors">
                📅 {format(selectedDate, 'd MMMM yyyy, EEEE')}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={selectedDate} onSelect={d => { if (d) { setSelectedDate(d); setCalendarOpen(false) } }} initialFocus />
            </PopoverContent>
          </Popover>
          <Button onClick={() => setSelectedDate(new Date())} variant="outline" size="sm">Today</Button>
          <div className="flex-1" />
          <Button onClick={() => setDialogOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold">
            <Plus className="w-4 h-4 mr-1" /> New Appointment
          </Button>
        </div>

        <div className="flex gap-4 min-h-0" style={{ height: 'calc(100vh - 220px)' }}>
          <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="grid border-b border-gray-100 bg-gray-50/80 shrink-0" style={{ gridTemplateColumns: '95px repeat(4, 1fr)' }}>
              <div className="py-3 px-3 text-xs font-bold text-gray-500 border-r">Time Slot</div>
              {MOCK_THERAPISTS.map(th => (
                <div key={th.id} className="py-3 px-3 border-r flex items-center gap-2">
                  <TherapistAvatar name={th.name} />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-800 truncate">{th.name}</p>
                    <p className="text-[10px] text-gray-400 truncate">{th.role}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="overflow-y-auto flex-1 divide-y">
              {TIME_ROWS.map(timeRow => {
                if (timeRow === 'BREAK') {
                  return (
                    <div key="break" className="grid bg-orange-50/50 border-b min-h-[48px]" style={{ gridTemplateColumns: '95px repeat(4, 1fr)' }}>
                      <div className="px-3 py-3 text-xs font-semibold text-orange-500 border-r flex items-center justify-end">12:00 PM</div>
                      <div className="col-span-4 px-4 flex items-center text-xs text-orange-600 font-medium">🍽️ Break Interval Window</div>
                    </div>
                  )
                }

                return (
                  <div key={timeRow} className="grid min-h-[72px]" style={{ gridTemplateColumns: '95px repeat(4, 1fr)' }}>
                    <div className="px-3 py-3 text-xs text-gray-400 font-bold border-r flex items-start justify-end pt-4">{timeRow}</div>
                    {MOCK_THERAPISTS.map(th => {
                      const colApts = appointmentsFilteredForGrid(th.id, timeRow)
                      return (
                        <div key={th.id} className="border-r border-gray-100 p-1.5 min-w-0 bg-gray-50/10">
                          {colApts.map(apt => (
                            <AptCard
                              key={apt.id}
                              name={apt.name}
                              start={apt.start}
                              end={apt.end}
                              status={apt.status}
                              selected={selectedUnifiedApt?.id === apt.id}
                              onClick={() => setSelectedUnifiedApt(apt)}
                            />
                          ))}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="w-80 shrink-0 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col p-4">
            {selectedUnifiedApt ? (
              <div className="space-y-4">
                <h3 className="text-sm font-bold border-b pb-2">Appointment Specifications</h3>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">{selectedUnifiedApt.name[0]}</div>
                  <div>
                    <p className="text-xs font-bold text-gray-900">{selectedUnifiedApt.name}</p>
                    <p className="text-[10px] text-gray-400">Dynamic Schedule Target Node</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t text-xs font-medium text-gray-600">
                  <DetailRow icon="📅" label="Selected Date" value={format(selectedDate, 'dd MMM yyyy')} />
                  <DetailRow icon="⏰" label="Time Scope" value={`${selectedUnifiedApt.start} - ${selectedUnifiedApt.end}`} />
                  <DetailRow icon="🚦" label="Current State" value={<span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusCfg(selectedUnifiedApt.status).badge}`}>{selectedUnifiedApt.status}</span>} />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-4">
                  <Button size="sm" variant="outline" className="text-xs" onClick={() => updateMockStatus(selectedUnifiedApt.id, 'cancelled')}>Cancel</Button>
                  <Button size="sm" className="bg-blue-600 text-white text-xs" onClick={() => updateMockStatus(selectedUnifiedApt.id, 'completed')}>Complete</Button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 text-xs text-center">
                <CalendarDays className="h-8 w-8 mb-2 text-gray-300" /> Select any slot card to inspect tracking nodes.
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          {/* FIXED HEADER: Removed the DialogDescription sublabel element row completely */}
          <DialogHeader>
            <DialogTitle>Schedule Appointment</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-2 text-xs">
            {/* FIXED INPUT AND DROPDOWN: Native combobox interface element layer */}
            <div className="space-y-1.5 relative" ref={dropdownRef}>
              <Label className="text-xs font-semibold text-gray-700">Patient Profile</Label>
              <div className="relative">
                <Input 
                  placeholder="Click to filter registered patients list..." 
                  value={unifiedProfileSearch} 
                  onFocus={() => setIsFormDropdownOpen(true)}
                  onChange={e => {
                    setUnifiedProfileSearch(e.target.value)
                    setIsFormDropdownOpen(true)
                  }} 
                  className="text-sm bg-white h-10 border-gray-200"
                />
                <ChevronDown className="absolute right-3 top-3 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>

              {isFormDropdownOpen && filteredPatientsList.length > 0 && (
                <div className="absolute left-0 right-0 top-[66px] bg-white border border-gray-200 rounded-lg shadow-xl z-50 max-h-48 overflow-y-auto divide-y">
                  {filteredPatientsList.map(p => (
                    <div 
                      key={p.id}
                      onClick={() => {
                        setForm(prev => ({ ...prev, patientId: p.id }))
                        setUnifiedProfileSearch(p.childName)
                        setIsFormDropdownOpen(false)
                      }}
                      className={`p-3 hover:bg-blue-50 cursor-pointer text-sm font-medium flex justify-between items-center transition-colors ${form.patientId === p.id ? 'bg-blue-50/50 text-blue-700' : 'text-gray-700'}`}
                    >
                      <span>{p.childName}</span>
                      <span className="text-[10px] text-gray-400 font-mono bg-gray-100 px-2 py-0.5 rounded-full">{p.patientId}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Start Time (24hr)</Label>
                <Input type="time" value={form.startTime} onChange={e => setForm(prev => ({ ...prev, startTime: e.target.value }))} />
              </div>
              <div>
                <Label>End Time (24hr)</Label>
                <Input type="time" value={form.endTime} onChange={e => setForm(prev => ({ ...prev, endTime: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Assigned Clinician</Label>
              <select value={form.therapist} onChange={e => setForm(prev => ({ ...prev, therapist: e.target.value }))} className="w-full border p-2 rounded text-sm bg-white focus:outline-none border-gray-200 h-10">
                {MOCK_THERAPISTS.map(t => <option key={t.id} value={t.id}>{t.name} ({t.role})</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Modality Type Tag</Label>
              <select value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value }))} className="w-full border p-2 rounded text-sm bg-white focus:outline-none border-gray-200 h-10">
                <option value="consultation">Consultation</option>
                <option value="therapy">Therapy Session</option>
                <option value="assessment">Intake Evaluation</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Case History Summary Notes</Label>
              <Textarea placeholder="Additional clinical insights..." value={form.notes} onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))} rows={2} />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} className="bg-blue-600 text-white hover:bg-blue-700">Schedule Slot Entry</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}