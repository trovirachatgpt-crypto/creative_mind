'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { format } from 'date-fns'
import {
  Plus,
  Package,
  Search,
  Filter,
  User,
  Layers,
  ChevronDown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select as ShadcnSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { authFetch } from '@/lib/api-client'
import { useAppStore } from '@/store/app-store'

interface TherapyPackage {
  id: string
  name: string
  therapyType: string
  sessionCount: number
  sessionDuration: number
  amount: number
  discount: number
  validityDays: number
  isActive: boolean
}

interface Patient {
  id: string
  patientId: string
  childName: string
  mobile: string
}

const THERAPY_TYPES = [
  'Speech Therapy',
  'Occupational Therapy',
  'Behavioral Therapy',
  'Special Education',
  'ABA Therapy',
  'Physiotherapy',
  'Counseling',
  'Remedial Therapy',
]

function formatCurrency(amount: number): string {
  return `₹${new Intl.NumberFormat('en-IN').format(amount)}`
}

const THERAPY_STYLES: Record<string, { bg: string; text: string; border: string; icon: string }> = {
  'Speech Therapy':       { bg: 'bg-blue-50',    text: 'text-blue-700',       border: 'border-blue-200',     icon: '💬' },
  'Occupational Therapy': { bg: 'bg-emerald-50', text: 'text-emerald-700',    border: 'border-emerald-200',  icon: '🤝' },
  'Behavioral Therapy':   { bg: 'bg-purple-50',  text: 'text-purple-700',     border: 'border-purple-200',   icon: '🧠' },
  'Special Education':    { bg: 'bg-amber-50',   text: 'text-amber-700',      border: 'border-amber-200',    icon: '📚' },
  'ABA Therapy':          { bg: 'bg-pink-50',    text: 'text-pink-700',       border: 'border-pink-200',     icon: '🎯' },
  'Physiotherapy':        { bg: 'bg-orange-50',  text: 'text-orange-700',     border: 'border-orange-200',   icon: '💪' },
  'Counseling':           { bg: 'bg-teal-50',    text: 'text-teal-700',       border: 'border-teal-200',     icon: '🫂' },
  'Remedial Therapy':     { bg: 'bg-red-50',     text: 'text-red-700',        border: 'border-red-200',      icon: '📖' },
}

function getTherapyStyle(type: string) {
  return THERAPY_STYLES[type] ?? { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200', icon: '📦' }
}

function PackageStatusBadge({ status }: { status: string }) {
  const norm = (status || 'active').toLowerCase()
  if (norm === 'active')
    return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 shadow-none font-semibold">Active</Badge>
  if (norm === 'expiring soon')
    return <Badge className="bg-amber-50 text-amber-700 border-amber-200 shadow-none font-semibold">Expiring Soon</Badge>
  return <Badge variant="secondary" className="shadow-none font-semibold">Completed</Badge>
}

export default function PackagesPage() {
  const { navigate } = useAppStore()
  const [packages, setPackages] = useState<TherapyPackage[]>([])
  const [assignedPackages, setAssignedPackages] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [patients, setPatients] = useState<Patient[]>([])
  const { toast } = useToast()

  const [patientSearchQuery, setPatientSearchQuery] = useState('')
  const [filterTherapy, setFilterTherapy] = useState('all')

  const [isDropdownVisible, setIsDropdownVisible] = useState(false)
  const [isAssignDropdownVisible, setIsAssignDropdownOpen] = useState(false)
  
  const searchContainerRef = useRef<HTMLDivElement>(null)
  const assignContainerRef = useRef<HTMLDivElement>(null)

  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [form, setForm] = useState({
    name: '', therapyType: 'Speech Therapy', sessionCount: 10, sessionDuration: 30, amount: 0, discount: 0, validityDays: 30
  })

  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [assignForm, setAssignForm] = useState({
    patientId: '', packageId: '', startDate: format(new Date(), 'yyyy-MM-dd')
  })

  const [assignSearch, setAssignSearch] = useState('')

  const fetchPackages = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/packages`)
      if (res.ok) {
        const json = await res.json()
        setPackages(json.packages || [])
        setAssignedPackages(json.assignedPackages || [])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchPatients = useCallback(async () => {
    try {
      const res = await authFetch('/api/patients?limit=200')
      if (res.ok) {
        const json = await res.json()
        setPatients(json.patients || [])
      }
    } catch { /* fallback */ }
  }, [])

  useEffect(() => {
    fetchPackages()
    fetchPatients()

    const handleOutsideClick = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsDropdownVisible(false)
      }
      if (assignContainerRef.current && !assignContainerRef.current.contains(event.target as Node)) {
        setIsAssignDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [fetchPackages, fetchPatients])

  const handleSave = async () => {
    if (!form.name) return
    try {
      const res = await fetch('/api/packages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      if (res.ok) {
        toast({ title: 'Success', description: 'Template created successfully' })
        setCreateDialogOpen(false)
        fetchPackages()
      }
    } catch { /* fallback */ }
  }

  const handleAssign = async () => {
    if (!assignForm.patientId || !assignForm.packageId) {
      toast({ title: 'Validation Error', description: 'Please choose both a patient and a template structure.', variant: 'destructive' })
      return
    }
    try {
      const res = await fetch('/api/packages', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assignForm)
      })
      if (res.ok) {
        toast({ title: 'Success', description: 'Package Assigned successfully!' })
        setAssignDialogOpen(false)
        setAssignSearch('')
        fetchPackages()
      }
    } catch { /* fallback */ }
  }

  const displayAssignedRows = useMemo(() => {
    return assignedPackages.filter(row => {
      const childNameStr = row.patient?.childName || ''
      const patientIdStr = row.patient?.patientId || ''
      const therapyTypeStr = row.package?.therapyType || ''

      const nameMatch = childNameStr.toLowerCase().includes(patientSearchQuery.toLowerCase())
      const idMatch = patientIdStr.toLowerCase().includes(patientSearchQuery.toLowerCase())
      
      if (patientSearchQuery && !nameMatch && !idMatch) return false
      if (filterTherapy !== 'all' && therapyTypeStr !== filterTherapy) return false
      return true
    })
  }, [assignedPackages, patientSearchQuery, filterTherapy])

  const activeCount = assignedPackages.filter(p => (p.status || 'Active') === 'Active').length
  const totalSessions = assignedPackages.reduce((acc, p) => acc + (p.sessionsPurchased || 0), 0)
  const completedSessions = assignedPackages.reduce((acc, p) => acc + (p.sessionsCompleted || 0), 0)
  const rate = totalSessions ? ((completedSessions / totalSessions) * 100).toFixed(1) : '0.0'

  const formatTableDate = (dateStr: string) => {
    if (!dateStr || dateStr === '—') return '—'
    try { return format(new Date(dateStr), 'dd MMM yyyy') } catch { return dateStr }
  }

  const suggestionPatientsList = useMemo(() => {
    if (!patientSearchQuery) return patients.slice(0, 5)
    return patients.filter(p => p.childName.toLowerCase().includes(patientSearchQuery.toLowerCase())).slice(0, 5)
  }, [patients, patientSearchQuery])

  const assignSuggestionsList = useMemo(() => {
    if (!assignSearch) return patients.slice(0, 5)
    return patients.filter(p => p.childName.toLowerCase().includes(assignSearch.toLowerCase())).slice(0, 5)
  }, [patients, assignSearch])

  if (loading) return <div className="p-8 space-y-6"><Skeleton className="h-45 w-full rounded-2xl" /></div>

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50 p-6 sm:p-8 space-y-8 max-w-[1600px] mx-auto">
      
      {/* Upper Headline Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6 border-gray-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <Package className="h-6 w-6 text-blue-600" /> Session Packages
          </h1>
          <p className="text-sm text-gray-500 font-medium tracking-wide">
            Manage master template definitions and active client session contracts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="h-10 text-xs font-semibold px-4 border-gray-300 bg-white hover:bg-gray-50 text-gray-700" onClick={() => setAssignDialogOpen(true)}>
            Assign to Patient
          </Button>
          <Button onClick={() => setCreateDialogOpen(true)} className="h-10 text-xs font-bold px-4 bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
            <Plus className="h-4 w-4 mr-1.5" /> Add Template
          </Button>
        </div>
      </div>

      {/* KPI Cards Row Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="bg-white border shadow-sm rounded-xl p-5">
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Active Templates</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-2">{packages.length}</p>
        </Card>
        <Card className="bg-white border border-green-100 shadow-sm rounded-xl p-5">
          <p className="text-xs text-green-600 font-semibold uppercase tracking-wider">Active Assignments</p>
          <p className="text-3xl font-extrabold text-green-700 mt-2">{activeCount}</p>
        </Card>
        <Card className="bg-white border shadow-sm rounded-xl p-5">
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Total Sessions Logged</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-2">{completedSessions} <span className="text-sm font-medium text-gray-400">/ {totalSessions}</span></p>
        </Card>
        <Card className="bg-white border shadow-sm rounded-xl p-5">
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Closure Metric</p>
          <p className="text-3xl font-extrabold text-blue-600 mt-2">{rate}%</p>
        </Card>
      </div>

      {/* Spaced Filter Bar */}
      <div className="bg-white border rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center relative">
        <div className="flex-1 w-full relative" ref={searchContainerRef}>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input 
              placeholder="Click here to search patient names..." 
              value={patientSearchQuery} 
              onFocus={() => setIsDropdownVisible(true)}
              onChange={(e) => {
                setPatientSearchQuery(e.target.value)
                setIsDropdownVisible(true)
              }}
              className="pl-10 h-10 text-sm focus-visible:ring-1 focus-visible:ring-blue-500 focus:outline-none bg-gray-50/40 border-gray-200 focus:bg-white transition-all rounded-lg"
            />
          </div>
          {isDropdownVisible && suggestionPatientsList.length > 0 && (
            <div className="absolute left-0 right-0 top-11 bg-white border border-gray-200 rounded-lg shadow-xl z-50 overflow-hidden divide-y text-xs max-h-60 overflow-y-auto">
              {suggestionPatientsList.map(p => (
                <div 
                  key={p.id} 
                  onClick={() => {
                    setPatientSearchQuery(p.childName)
                    setIsDropdownVisible(false)
                  }}
                  className="p-3 hover:bg-blue-50/60 cursor-pointer font-semibold text-gray-700 flex justify-between transition-colors items-center"
                >
                  <span className="flex items-center gap-2"><User className="h-3.5 w-3.5 text-gray-400" /> {p.childName}</span>
                  <Badge variant="secondary" className="font-mono text-[10px] rounded-md shadow-none">{p.patientId}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="w-full md:w-64 relative">
          <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          {/* FIXED: Formatted the select element value state bindings to use filterTherapy */}
          <select value={filterTherapy} onChange={(e) => setFilterTherapy(e.target.value)} className="pl-10 pr-4 h-10 border rounded-lg text-sm bg-gray-50/40 border-gray-200 focus:outline-none focus:bg-white w-full transition-all cursor-pointer font-medium text-gray-700">
            <option value="all">All Modalities</option>
            {THERAPY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        {patientSearchQuery && (
          <Button variant="ghost" size="sm" className="h-10 px-4 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors" onClick={() => { setPatientSearchQuery(''); setIsDropdownVisible(false); }}>Reset</Button>
        )}
      </div>

      {/* Main Table Ledger Layout Sheet */}
      <Card className="bg-white border shadow-sm rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm divide-y divide-gray-100">
            <thead>
              <tr className="bg-gray-50 border-b text-gray-500 font-semibold text-xs tracking-wider uppercase">
                <th className="text-left px-6 py-4.5 h-12">Child Profile</th>
                <th className="text-left px-6 py-4.5 h-12">Modality</th>
                <th className="text-left px-6 py-4.5 h-12">Contract Plan</th>
                <th className="text-left px-6 py-4.5 h-12">Sessions Logged</th>
                <th className="text-left px-6 py-4.5 h-12">Time Windows</th>
                <th className="text-left px-6 py-4.5 h-12">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 font-medium">
              {displayAssignedRows.map((row) => {
                const ts = getTherapyStyle(row.package?.therapyType)
                return (
                  <tr key={row.id} className="hover:bg-blue-50/20 transition-colors group">
                    <td className="px-6 py-4.5 font-bold text-blue-600 whitespace-nowrap">{row.patient?.childName || 'Active Case'}</td>
                    <td className="px-6 py-4.5 whitespace-nowrap">
                      <Badge className={`${ts.bg} ${ts.text} ${ts.border} shadow-none border px-2.5 py-0.5 rounded-md font-semibold text-xs`}>
                        <span className="mr-1">{ts.icon}</span> {row.package?.therapyType || 'Therapy'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4.5 font-semibold text-gray-800 whitespace-nowrap">{row.package?.name || 'Standard Allotment'}</td>
                    <td className="px-6 py-4.5 font-mono font-bold text-gray-900 whitespace-nowrap">{row.sessionsCompleted} <span className="text-gray-400 font-medium">/ {row.sessionsPurchased}</span></td>
                    <td className="px-6 py-4.5 text-xs font-semibold text-gray-600 whitespace-nowrap">
                      {formatTableDate(row.startDate)} to {formatTableDate(row.endDate)}
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap"><PackageStatusBadge status={row.status} /></td>
                  </tr>
                )
              })}
              {packages.map((pkg) => (
                <tr key={pkg.id} className="bg-gray-50/30 text-gray-400 border-t">
                  <td className="px-6 py-4 font-semibold text-gray-400 italic">Blueprint Template</td>
                  <td className="px-6 py-4 text-xs font-medium">{pkg.therapyType}</td>
                  <td className="px-6 py-4 font-bold text-gray-600">{pkg.name}</td>
                  <td className="px-6 py-4 font-mono">— / {pkg.sessionCount}</td>
                  <td className="px-6 py-4 text-xs font-semibold">{pkg.validityDays} Days Validity</td>
                  <td className="px-6 py-4"><span className="text-[10px] bg-blue-100 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md font-extrabold tracking-wider">TEMPLATE</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Assignment Dialog Modal Configuration */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-gray-900 flex items-center gap-2"><Layers className="h-5 w-5 text-blue-600" /> Assign Package contract</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-3 text-xs">
            
            <div className="space-y-1.5 relative" ref={assignContainerRef}>
              <Label className="font-semibold text-gray-700">Search Patient Target</Label>
              <div className="relative">
                <Input 
                  placeholder="Click here or type name to filter patient profiles..." 
                  value={assignSearch} 
                  onFocus={() => setIsAssignDropdownOpen(true)}
                  onChange={(e) => {
                    setAssignSearch(e.target.value)
                    setIsAssignDropdownOpen(true)
                  }} 
                  className="text-sm bg-white h-10 border-gray-200"
                />
                <ChevronDown className="absolute right-3 top-3 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
              
              {isAssignDropdownVisible && assignSuggestionsList.length > 0 && (
                <div className="absolute left-0 right-0 top-[66px] bg-white border border-gray-200 rounded-lg shadow-xl z-50 max-h-40 overflow-y-auto divide-y">
                  {assignSuggestionsList.map(p => (
                    <div 
                      key={p.id}
                      onClick={() => {
                        setAssignForm(prev => ({ ...prev, patientId: p.id }))
                        setAssignSearch(p.childName)
                        setIsAssignDropdownOpen(false)
                      }}
                      className={`p-3 hover:bg-blue-50 cursor-pointer text-sm font-semibold flex justify-between items-center transition-colors ${assignForm.patientId === p.id ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`}
                    >
                      <span>{p.childName}</span>
                      <span className="text-[10px] text-gray-400 font-mono bg-gray-100 px-2 py-0.5 rounded-md">{p.patientId}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="font-semibold text-gray-700">Target Blueprint Plan</Label>
              <select value={assignForm.packageId} onChange={e => setAssignForm(p => ({ ...p, packageId: e.target.value }))} className="w-full border p-2 rounded-lg text-sm bg-white focus:outline-none border-gray-200 h-10 font-medium text-gray-700 cursor-pointer">
                <option value="">Select template rule package</option>
                {packages.map(pkg => <option key={pkg.id} value={pkg.id}>{pkg.name} ({formatCurrency(pkg.amount)})</option>)}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="font-semibold text-gray-700">Contract Start Date</Label>
              <Input type="date" value={assignForm.startDate} onChange={e => setAssignForm(p => ({ ...p, startDate: e.target.value }))} className="h-10 text-sm" />
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button variant="outline" className="border-gray-300" onClick={() => { setAssignDialogOpen(false); setAssignSearch(''); }}>Cancel</Button>
            <Button onClick={handleAssign} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5">Assign Structure Plan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Template Creator Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Package Blueprint Template</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Template Label Title</Label>
              <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. 10 Session Speech Core" className="h-10 text-sm" />
            </div>
            <div className="space-y-1">
              <Label>Specialty Category</Label>
              <ShadcnSelect value={form.therapyType} onValueChange={v => setForm(p => ({ ...p, therapyType: v }))}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{THERAPY_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </ShadcnSelect>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Total Sessions</Label>
                <Input type="number" value={form.sessionCount} onChange={e => setForm(p => ({ ...p, sessionCount: parseInt(e.target.value) || 0 }))} className="h-10" />
              </div>
              <div>
                <Label>Cost Amount (₹)</Label>
                <Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: parseInt(e.target.value) || 0 }))} className="h-10" />
              </div>
            </div>
          </div>
          <DialogFooter className="pt-2"><Button onClick={handleSave} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 shadow-sm">Save Blueprint</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}