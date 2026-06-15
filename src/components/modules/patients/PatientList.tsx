'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, differenceInYears, differenceInMonths, differenceInDays } from 'date-fns'
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Users,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAppStore } from '@/store/app-store'
import { authFetch } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'

// Types
interface Patient {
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
  city: string | null
  schoolName: string | null
  class: string | null
  referredBy: string | null
  diagnosis: string | null
  medicalHistory: string | null
  birthHistory: string | null
  photo: string | null
  isActive: boolean
  status: string
  createdAt: string
}

function calculateAge(dateOfBirth: string): string {
  const dob = new Date(dateOfBirth)
  const now = new Date()
  const years = differenceInYears(now, dob)
  const months = differenceInMonths(now, dob)
  const days = differenceInDays(now, dob)

  if (years > 0) return `${years}y ${months % 12}m`
  if (months > 0) return `${months}m ${days % 30}d`
  return `${days}d`
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'active':
      return (
        <Badge variant="default" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
          Active
        </Badge>
      )
    case 'inactive':
      return <Badge variant="secondary">Inactive</Badge>
    case 'discharged':
      return <Badge variant="outline">Discharged</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

export default function PatientList() {
  const { navigate, setSelectedPatient } = useAppStore()
  const { toast } = useToast()

  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null)
  const [deleting, setDeleting] = useState(false)
  const limit = 10

  const fetchPatients = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        search: search,
        status: statusFilter === 'all' ? '' : statusFilter,
        page: page.toString(),
        limit: limit.toString(),
      })
      const res = await authFetch(`/api/patients?${params}`)
      if (res.ok) {
        const json = await res.json()
        setPatients(json.patients || [])
        setTotal(json.total || 0)
      }
    } catch (err) {
      console.error('Failed to fetch patients:', err)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, page])

  useEffect(() => {
    fetchPatients()
  }, [fetchPatients])

  const totalPages = Math.ceil(total / limit)

  // Reset page on filter change
  useEffect(() => {
    setPage(1)
  }, [search, statusFilter])

  const handleViewProfile = (patient: Patient) => {
    setSelectedPatient(patient.id)
    navigate('patient-profile')
  }

  const handleEdit = (patient: Patient) => {
    setSelectedPatient(patient.id)
    navigate('patient-form')
  }

  const handleDeleteClick = (patient: Patient) => {
    setDeleteTarget(patient)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await authFetch(`/api/patients?id=${deleteTarget.id}`, { method: 'DELETE' })
      if (res.ok) {
        toast({
          title: 'Patient deleted',
          description: `${deleteTarget.childName} has been removed successfully.`,
        })
        fetchPatients()
      } else {
        toast({
          title: 'Error',
          description: 'Failed to delete patient. Please try again.',
          variant: 'destructive',
        })
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
      setDeleteDialogOpen(false)
      setDeleteTarget(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Patient Management</h1>
          <p className="text-sm text-muted-foreground">
            {total} patient{total !== 1 ? 's' : ''} registered
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchPatients}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={() => {
              setSelectedPatient(null)
              navigate('patient-form')
            }}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add New Patient
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, ID, mobile, father/mother name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="discharged">Discharged</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Patient Table */}
      <Card>
        <CardContent className="p-0">
          <div className="max-h-[calc(100vh-340px)] overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead className="w-[100px]">Patient ID</TableHead>
                  <TableHead className="min-w-[150px]">Child Name</TableHead>
                  <TableHead className="hidden sm:table-cell w-[80px]">Gender</TableHead>
                  <TableHead className="hidden md:table-cell w-[80px]">Age</TableHead>
                  <TableHead className="hidden lg:table-cell min-w-[140px]">Parent Name</TableHead>
                  <TableHead className="hidden md:table-cell w-[120px]">Mobile</TableHead>
                  <TableHead className="hidden xl:table-cell min-w-[140px]">Diagnosis</TableHead>
                  <TableHead className="w-[90px]">Status</TableHead>
                  <TableHead className="text-right w-[140px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell className="hidden xl:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : patients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9}>
                      <div className="flex flex-col items-center justify-center py-12 gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                          <Users className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <div className="text-center">
                          <p className="font-medium">No patients found</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            {search || statusFilter !== 'all'
                              ? 'Try adjusting your search or filter.'
                              : 'Get started by adding your first patient.'}
                          </p>
                        </div>
                        {!search && statusFilter === 'all' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedPatient(null)
                              navigate('patient-form')
                            }}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Add Patient
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  patients.map((patient) => (
                    <TableRow key={patient.id}>
                      <TableCell className="font-mono text-xs font-medium">
                        {patient.patientId}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-xs">
                            {patient.childName?.charAt(0)?.toUpperCase() || '?'}
                          </div>
                          <span className="font-medium">{patient.childName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell capitalize">
                        {patient.gender}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {calculateAge(patient.dateOfBirth)}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                        {patient.parentName || patient.fatherName || patient.motherName || '-'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm font-mono">
                        {patient.mobile}
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        <span className="text-sm text-muted-foreground truncate block max-w-[160px]">
                          {patient.diagnosis || '-'}
                        </span>
                      </TableCell>
                      <TableCell>{getStatusBadge(patient.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleViewProfile(patient)}
                            title="View Profile"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(patient)}
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDeleteClick(patient)}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {!loading && patients.length > 0 && totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total}
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    // Show first, last, current, and neighbors
                    return (
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - page) <= 1
                    )
                  })
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1]
                    const showEllipsis = prev && p - prev > 1
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && (
                          <span className="px-1 text-muted-foreground text-xs">...</span>
                        )}
                        <Button
                          variant={page === p ? 'default' : 'outline'}
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setPage(p)}
                        >
                          {p}
                        </Button>
                      </React.Fragment>
                    )
                  })}
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Patient</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-foreground">{deleteTarget?.childName}</span>
              ? This action will permanently remove the patient and all associated data. This cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false)
                setDeleteTarget(null)
              }}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm} disabled={deleting}>
              {deleting ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-1.5" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
