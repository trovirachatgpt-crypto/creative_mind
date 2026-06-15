'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { format, addDays, subDays } from 'date-fns'
import {
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { authFetch } from '@/lib/api-client'
import { useAppStore } from '@/store/app-store' // FIXED: Added missing store hook definition

interface Patient {
  id: string
  patientId: string
  childName: string
  mobile: string
}

interface TherapySession {
  id: string
  patientId: string
  patientPackageId: string | null
  therapistName: string | null
  therapyType: string | null
  date: string
  startTime: string | null
  endTime: string | null
  status: string
  subjective: string | null
  objective: string | null
  assessment: string | null
  plan: string | null
  notes: string | null
  createdAt: string
  patient?: { childName: string; patientId: string }
}

const STATUS_COLORS: Record<string, { dot: string; text: string; bg: string; border: string }> = {
  completed:   { dot: '#22c55e', text: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' },
  upcoming:    { dot: '#f59e0b', text: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  planned:     { dot: '#f59e0b', text: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  in_progress: { dot: '#3b82f6', text: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
  cancelled:   { dot: '#ef4444', text: '#b91c1c', bg: '#fef2f2', border: '#fecaca' },
  no_show:     { dot: '#ef4444', text: '#b91c1c', bg: '#fef2f2', border: '#fecaca' },
}

function StatusPill({ status }: { status: string }) {
  const c = STATUS_COLORS[status] || { dot: '#6b7280', text: '#374151', bg: '#f9fafb', border: '#e5e7eb' }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: c.bg, color: c.text, border: `1px solid ${c.border}` }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: c.dot, flexShrink: 0 }} />
      {status.replace('_', ' ').toUpperCase()}
    </span>
  )
}

export default function SessionsPage() {
  const { navigate } = useAppStore()
  const [sessions, setSessions] = useState<TherapySession[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [therapyFilter, setTherapyFilter] = useState<string>('all')
  const [therapistFilter, setTherapistFilter] = useState<string>('all')
  const [roomFilter, setRoomFilter] = useState<string>('All Rooms')
  
  const [patients, setPatients] = useState<Patient[]>([])
  const [therapists, setTherapists] = useState<{ id: string; name: string; role: string }[]>([])
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [headerSearch, setHeaderSearch] = useState('')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [viewSession, setViewSession] = useState<TherapySession | null>(null)
  
  const [formPatientSearch, setFormPatientSearch] = useState('')
  const [isFormDropdownOpen, setIsFormDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const [form, setForm] = useState({
    patientId: '', patientPackageId: '', therapistName: '', therapyType: 'Speech Therapy',
    date: format(new Date(), 'yyyy-MM-dd'), startTime: '09:00', endTime: '10:00',
    status: 'planned', subjective: '', objective: '', assessment: '', plan: '', notes: '',
  })
  
  const { toast } = useToast()

  const fetchSessions = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '200' })
      const res = await fetch(`/api/sessions?${params.toString()}`)
      if (res.ok) {
        const json = await res.json()
        setSessions(json.sessions || [])
      }
    } catch { console.error('Failed to parse sessions layer') }
    finally { setLoading(false) }
  }, [])

  const fetchBaseRoster = useCallback(async () => {
    try {
      const res = await fetch('/api/users')
      if (res.ok) {
        const json = await res.json()
        const activeStaff = Array.isArray(json) ? json.filter(u => u?.name) : []
        setTherapists(activeStaff)
      }
      
      const patRes = await authFetch('/api/patients?limit=200')
      if (patRes.ok) {
        const json = await patRes.json()
        setPatients(json.patients || [])
      }
    } catch { /* silent */ }
  }, [])

  useEffect(() => { 
    fetchSessions()
    fetchBaseRoster() 

    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsFormDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [fetchSessions, fetchBaseRoster])

  const handleCreate = async () => {
    if (!form.patientId || !form.therapistName) { 
      toast({ title: 'Validation Error', description: 'Please assign a verified patient and clinician structure.', variant: 'destructive' })
      return 
    }
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        toast({ title: 'Success', description: 'Session details successfully recorded.' })
        setDialogOpen(false)
        setFormPatientSearch('')
        setForm({
          patientId: '', patientPackageId: '', therapistName: '', therapyType: 'Speech Therapy',
          date: format(new Date(), 'yyyy-MM-dd'), startTime: '09:00', endTime: '10:00',
          status: 'planned', subjective: '', objective: '', assessment: '', plan: '', notes: '',
        })
        fetchSessions()
      }
    } catch { toast({ title: 'Execution Fault', variant: 'destructive' }) }
  }

  const dateStr = format(currentDate, 'yyyy-MM-dd')
  
  const processedDisplayList = useMemo(() => {
    return sessions.filter(s => {
      if (viewMode === 'day' && s.date !== dateStr) return false
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (therapyFilter !== 'all' && s.therapyType !== therapyFilter) return false
      if (therapistFilter !== 'all' && s.therapistName !== therapistFilter) return false
      if (headerSearch) {
        const q = headerSearch.toLowerCase()
        return (s.patient?.childName || '').toLowerCase().includes(q) || (s.therapistName || '').toLowerCase().includes(q)
      }
      return true
    })
  }, [sessions, viewMode, dateStr, statusFilter, therapyFilter, therapistFilter, headerSearch])

  const filteredPatientsList = useMemo(() => {
    if (!formPatientSearch) return patients.slice(0, 6)
    return patients.filter(p => 
      p.childName.toLowerCase().includes(formPatientSearch.toLowerCase()) ||
      p.patientId.toLowerCase().includes(formPatientSearch.toLowerCase())
    )
  }, [patients, formPatientSearch])

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '24px' }}>
      <div className="flex justify-between items-center mb-6 bg-white p-4 rounded-xl border">
        <div>
          <h1 className="text-xl font-bold">Clinical Case Sessions</h1>
          <p className="text-xs text-gray-500 font-medium">Review history parameters and update dynamic progress charts</p>
        </div>
        <div className="flex gap-2">
          <select value={therapyFilter} onChange={e => setTherapyFilter(e.target.value)} className="border p-2 rounded text-sm bg-white border-gray-200 focus:outline-none h-10">
            <option value="all">All Specialties</option>
            <option value="Speech Therapy">Speech Therapy</option>
            <option value="Occupational Therapy">Occupational Therapy</option>
            <option value="Behavioral Therapy">Behavioral Therapy</option>
          </select>
          <select value={therapistFilter} onChange={e => setTherapistFilter(e.target.value)} className="border p-2 rounded text-sm bg-white border-gray-200 focus:outline-none h-10">
            <option value="all">All Clinicians</option>
            {therapists.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
          </select>
          <select value={roomFilter} onChange={e => setRoomFilter(e.target.value)} className="border p-2 rounded text-sm bg-white border-gray-200 focus:outline-none h-10">
            <option value="All Rooms">All Roster Rooms</option>
            <option value="Room 1">Room Zone 1</option>
            <option value="Room 2">Room Zone 2</option>
          </select>
          <Button onClick={() => setDialogOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white text-sm h-10">Add Session Entry</Button>
        </div>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
        <div className="p-4 flex gap-4 items-center bg-gray-50/70 border-b">
          <Button variant="outline" size="sm" className="h-9 w-9 border-gray-300" onClick={() => setCurrentDate(p => subDays(p, 1))}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="font-bold text-sm min-w-[200px] text-center text-gray-800">{format(currentDate, 'dd MMMM yyyy (EEEE)')}</span>
          <Button variant="outline" size="sm" className="h-9 w-9 border-gray-300" onClick={() => setCurrentDate(p => addDays(p, 1))}><ChevronRight className="h-4 w-4" /></Button>
          <Input placeholder="Filter view scope targets..." value={headerSearch} onChange={e => setHeaderSearch(e.target.value)} className="max-w-xs ml-auto bg-white" />
        </div>

        {loading ? (
          <div className="p-12"><Skeleton className="h-40 w-full" /></div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/40">
                <TableHead>Child Client</TableHead>
                <TableHead>Assigned Professional</TableHead>
                <TableHead>Modality Type</TableHead>
                <TableHead>Interval Window</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {processedDisplayList.map(session => (
                <TableRow key={session.id} className="hover:bg-gray-50/50 cursor-pointer transition-colors" onClick={() => { setViewSession(session); setViewDialogOpen(true) }}>
                  <TableCell className="font-semibold text-blue-600">{session.patient?.childName || 'Unassigned Root Record'}</TableCell>
                  <TableCell className="font-medium text-gray-700">{session.therapistName || 'Pending Allocation'}</TableCell>
                  <TableCell><Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 shadow-none font-medium">{session.therapyType || 'General Consultation'}</Badge></TableCell>
                  <TableCell className="text-gray-600 font-mono text-xs">{session.startTime || '—'} - {session.endTime || '—'}</TableCell>
                  <TableCell><StatusPill status={session.status} /></TableCell>
                </TableRow>
              ))}
              {processedDisplayList.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center py-12 text-gray-400 font-medium">No session records mapped on this day query parameter line.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Register New Session Log</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2 text-xs">
            
            <div className="space-y-1 relative" ref={dropdownRef}>
              <Label className="text-xs font-semibold text-gray-700">Target Client Profile Reference</Label>
              <div className="relative">
                <Input 
                  placeholder="Click here or type name to view patient choices..." 
                  value={formPatientSearch} 
                  onFocus={() => setIsFormDropdownOpen(true)}
                  onChange={e => {
                    setFormPatientSearch(e.target.value)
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
                        setFormPatientSearch(p.childName)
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

            <div className="space-y-1">
              <Label className="font-semibold text-gray-700">Clinician On Duty</Label>
              <select value={form.therapistName} onChange={e => setForm(p => ({ ...p, therapistName: e.target.value }))} className="w-full border p-2 rounded text-sm bg-white focus:outline-none border-gray-200 h-10">
                <option value="">Select registered clinician execution scope</option>
                {therapists.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="font-semibold text-gray-700">Start Clock</Label>
                <Input type="time" value={form.startTime} onChange={e => setForm(p => ({ ...p, startTime: e.target.value }))} className="h-10" />
              </div>
              <div>
                <Label className="font-semibold text-gray-700">End Clock</Label>
                <Input type="time" value={form.endTime} onChange={e => setForm(p => ({ ...p, endTime: e.target.value }))} className="h-10" />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="font-semibold text-gray-700">SOAP Subjective Assessment Criteria</Label>
              <Textarea placeholder="Type observation updates..." value={form.subjective} onChange={e => setForm(p => ({ ...p, subjective: e.target.value }))} rows={3} />
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button onClick={handleCreate} className="bg-blue-600 hover:bg-blue-700 text-white w-full h-10 font-bold">Commit Session Entry</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Core Evaluation Summary</DialogTitle></DialogHeader>
          {viewSession && (
            <div className="space-y-3 text-sm">
              <p><strong>Child Profile:</strong> {viewSession.patient?.childName}</p>
              <p><strong>Medical Professional:</strong> {viewSession.therapistName}</p>
              <div className="border-t pt-2 mt-2">
                <p className="font-bold mb-1 text-xs text-gray-500">SOAP Records Matrix:</p>
                <p className="bg-gray-50 p-2 rounded text-xs italic text-gray-600 border">Subjective: {viewSession.subjective || 'No clinical data logged.'}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}