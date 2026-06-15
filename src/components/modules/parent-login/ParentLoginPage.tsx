'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, Loader2, Search, Trash2, Key, UserCheck, ShieldAlert } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { authFetch } from '@/lib/api-client'

interface Patient {
  id: string
  patientId: string
  childName: string
  parentName?: string | null
  mobile: string
  email?: string | null
}

interface User {
  id: string
  email: string
  name: string
  role: string
  patientId?: string | null
}

export default function ParentLoginPage() {
  const { toast } = useToast()
  const [patients, setPatients] = useState<Patient[]>([])
  const [patientsLoading, setPatientsLoading] = useState(true)
  const [users, setUsers] = useState<User[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  // Modal Dialog States
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' })
  const [submitting, setSubmitting] = useState(false)

  const fetchPatients = useCallback(async () => {
    setPatientsLoading(true)
    try {
      const res = await authFetch('/api/patients?limit=200')
      if (res.ok) {
        const json = await res.json()
        setPatients(json.patients || [])
      }
    } catch (error) {
      console.error(error)
      toast({ title: 'Error', description: 'Unable to load patients', variant: 'destructive' })
    } finally {
      setPatientsLoading(false)
    }
  }, [toast])

  const fetchParentUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams({ role: 'parent' })
      const res = await fetch(`/api/users?${params.toString()}`)
      if (res.ok) {
        const json = await res.json()
        setUsers(Array.isArray(json) ? json : [])
      }
    } catch (error) {
      console.error(error)
      toast({ title: 'Error', description: 'Unable to load parent credentials', variant: 'destructive' })
    }
  }, [toast])

  useEffect(() => {
    fetchPatients()
    fetchParentUsers()
  }, [fetchPatients, fetchParentUsers])

  // Locate matching credentials helper
  const getAssociatedUser = (patient: Patient) => {
    return users.find(user => user.patientId === patient.id || user.email === (patient.email || ''))
  }

  const openCreateDialog = (patient: Patient) => {
    setSelectedPatient(patient)
    setForm({ email: patient.email || '', password: '', confirmPassword: '' })
    setDialogOpen(true)
  }

  const handleCreate = async () => {
    if (!selectedPatient) return
    if (!form.email || !form.password) {
      toast({ title: 'Error', description: 'Email and password fields are required.', variant: 'destructive' })
      return
    }
    if (form.password !== form.confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match.', variant: 'destructive' })
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: selectedPatient.parentName || `${selectedPatient.childName} Parent`,
          email: form.email.toLowerCase().trim(),
          password: form.password,
          role: 'parent',
          phone: selectedPatient.mobile,
          patientId: selectedPatient.id,
        }),
      })

      if (res.ok) {
        toast({ title: 'Success', description: 'Parent authorization access profile recorded.' })
        setDialogOpen(false)
        fetchParentUsers()
      } else {
        const json = await res.json().catch(() => ({}))
        toast({ title: 'Error', description: json.error || 'Failed to create credentials', variant: 'destructive' })
      }
    } catch (error) {
      console.error(error)
      toast({ title: 'Error', description: 'Failed to complete registration loop', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteCredentials = async (userId: string) => {
    if (!confirm('Are you sure you want to completely revoke and delete access credentials for this parent portal profile?')) return
    try {
      const res = await fetch(`/api/users?id=${userId}`, { method: 'DELETE' })
      if (res.ok) {
        toast({ title: 'Credentials Revoked', description: 'Portal login successfully removed.' })
        fetchParentUsers()
      } else {
        toast({ title: 'Error', description: 'Failed to clear user record credentials.', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error', description: 'Network transaction dropped.', variant: 'destructive' })
    }
  }

  // Filter client rosters directly on-press based on multiple parameter variations
  const filteredPatients = useMemo(() => {
    return patients.filter(p => {
      const query = searchQuery.toLowerCase()
      return (
        p.childName.toLowerCase().includes(query) ||
        (p.parentName || '').toLowerCase().includes(query) ||
        p.patientId.toLowerCase().includes(query)
      )
    })
  }, [patients, searchQuery])

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto p-4">
      
      {/* Upper Title Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-blue-600" /> Parent Portal Provisioning
          </h1>
          <p className="text-sm text-gray-500 font-medium mt-1">
            Generate, supervise, and revoke secure login access rules for family guardians
          </p>
        </div>
      </div>

      {/* Dynamic Search Filtering Bar Input field */}
      <div className="bg-white border rounded-xl p-4 shadow-sm relative flex items-center">
        <Search className="absolute left-7 h-4 w-4 text-gray-400 pointer-events-none" />
        <Input 
          placeholder="Search by child name, parent name or custom Patient internal ID code..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 h-11 text-sm bg-gray-50/40 border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-blue-500"
        />
      </div>

      {/* Data Presentation Sheet Card */}
      <Card className="bg-white border border-gray-200 shadow-sm rounded-xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50/70 uppercase tracking-wider font-semibold text-xs text-gray-500">
                <TableRow>
                  <TableHead className="px-6 py-4">Patient ID</TableHead>
                  <TableHead className="px-6 py-4">Child Profile</TableHead>
                  <TableHead className="px-6 py-4 hidden lg:table-cell">Parent/Guardian</TableHead>
                  <TableHead className="px-6 py-4 hidden md:table-cell">Mobile Contact</TableHead>
                  <TableHead className="px-6 py-4 hidden xl:table-cell">Login Username</TableHead>
                  <TableHead className="px-6 py-4">Portal Status</TableHead>
                  <TableHead className="px-6 py-4 text-right">Access Controls</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-sm text-gray-700 font-medium divide-y divide-gray-100">
                {patientsLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-gray-400">
                      <Loader2 className="animate-spin h-6 w-6 mx-auto mb-2 text-blue-600" />
                      Loading child client directories...
                    </TableCell>
                  </TableRow>
                ) : filteredPatients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-gray-400">
                      No records match the active search criteria filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPatients.map(patient => {
                    const matchedUser = getAssociatedUser(patient)
                    return (
                      <TableRow key={patient.id} className="hover:bg-gray-50/40 transition-colors">
                        <TableCell className="px-6 font-mono text-xs font-bold text-gray-500">{patient.patientId}</TableCell>
                        <TableCell className="px-6 font-semibold text-blue-600">{patient.childName}</TableCell>
                        <TableCell className="px-6 hidden lg:table-cell text-gray-600">{patient.parentName || '—'}</TableCell>
                        <TableCell className="px-6 hidden md:table-cell font-mono text-xs text-gray-600">{patient.mobile}</TableCell>
                        <TableCell className="px-6 hidden xl:table-cell text-gray-500 font-mono text-xs">{matchedUser ? matchedUser.email : (patient.email || '—')}</TableCell>
                        <TableCell className="px-6">
                          {matchedUser ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 shadow-none font-semibold text-xs rounded-md">Active Portal</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-gray-100 text-gray-500 shadow-none font-semibold text-xs rounded-md">Not Provisioned</Badge>
                          )}
                        </TableCell>
                        <TableCell className="px-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {!matchedUser ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs font-semibold px-2.5 text-blue-600 hover:text-blue-700 border-blue-200 bg-blue-50/20 hover:bg-blue-50"
                                onClick={() => openCreateDialog(patient)}
                              >
                                <Plus className="h-3.5 w-3.5 mr-1" /> Create Login
                              </Button>
                            ) : (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                                onClick={() => handleDeleteCredentials(matchedUser.id)}
                                title="Revoke Login Account"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Creation Modal Container Screen layout */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-gray-900">
              <Key className="h-5 w-5 text-blue-600" /> Provision Account Credentials
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure encrypted login data profiles for the target patient guardian.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs font-semibold text-gray-700">
            <div className="space-y-1.5">
              <Label>Parent Login Username (Email Address) *</Label>
              <Input
                value={form.email}
                onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                placeholder="parent@example.com"
                className="h-10 text-sm font-medium"
              />
            </div>
            <div className="grid gap-3 grid-cols-2">
              <div className="space-y-1.5">
                <Label>Portal Password *</Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Confirm Value *</Label>
                <Input
                  type="password"
                  value={form.confirmPassword}
                  onChange={e => setForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  className="h-10 text-sm"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting} className="text-xs h-10">
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={submitting} className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold h-10 px-4 shadow-sm">
              {submitting ? 'Encrypting fields...' : 'Authorize Login Profile'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}