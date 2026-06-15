'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, differenceInDays, parseISO } from 'date-fns'
import {
  CalendarOff,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Filter,
  ChevronLeft,
  ChevronRight,
  UserMinus,
  UserCheck,
  AlertCircle,
  Ban,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { authFetch } from '@/lib/api-client'
import { toast } from 'sonner'
import { useAppStore } from '@/store/app-store'

// Types
interface Employee {
  id: string
  employeeId: string
  name: string
  designation: string | null
}

interface LeaveRecord {
  id: string
  employeeId: string
  leaveType: string
  startDate: string
  endDate: string
  totalDays: number
  reason: string | null
  status: string
  approvedBy: string | null
  approvedAt: string | null
  createdAt: string
  employee: Employee
}

interface LeaveBalance {
  casual: number
  sick: number
  earned: number
  maternity: number
  unpaid: number
  totalTaken: number
}

// Leave type options
const leaveTypes = [
  { value: 'casual', label: 'Casual Leave' },
  { value: 'sick', label: 'Sick Leave' },
  { value: 'earned', label: 'Earned Leave' },
  { value: 'maternity', label: 'Maternity Leave' },
  { value: 'unpaid', label: 'Unpaid Leave' },
]

// Leave status badge
function getLeaveStatusBadge(status: string) {
  switch (status) {
    case 'pending':
      return <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400">Pending</Badge>
    case 'approved':
      return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">Approved</Badge>
    case 'rejected':
      return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400">Rejected</Badge>
    case 'cancelled':
      return <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-900/40 dark:text-gray-400">Cancelled</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

// Leave type badge
function getLeaveTypeBadge(type: string) {
  switch (type) {
    case 'casual':
      return <Badge variant="secondary">Casual</Badge>
    case 'sick':
      return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400">Sick</Badge>
    case 'earned':
      return <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">Earned</Badge>
    case 'maternity':
      return <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400">Maternity</Badge>
    case 'unpaid':
      return <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-900/40 dark:text-gray-400">Unpaid</Badge>
    default:
      return <Badge variant="outline">{type}</Badge>
  }
}

// Currency formatter
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export default function LeavesPage() {
  const navigate = useAppStore((s) => s.navigate)
  const [leaves, setLeaves] = useState<LeaveRecord[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const limit = 20

  // Filters
  const [filterEmployee, setFilterEmployee] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingLeave, setEditingLeave] = useState<LeaveRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Form
  const [formData, setFormData] = useState({
    employeeId: '',
    leaveType: 'casual',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    totalDays: 1,
    reason: '',
    status: 'pending',
  })

  // Leave balance for selected employee
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null)

  // Fetch employees
  const fetchEmployees = useCallback(async () => {
    try {
      const res = await fetch('/api/employees?limit=100')
      if (res.ok) {
        const json = await res.json()
        setEmployees(json.employees || [])
      }
    } catch (err) {
      console.error('Failed to fetch employees:', err)
    }
  }, [])

  // Fetch leaves
  const fetchLeaves = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', page.toString())
      params.set('limit', limit.toString())
      if (filterEmployee) params.set('employeeId', filterEmployee)
      if (filterStatus) params.set('status', filterStatus)

      const res = await authFetch(`/api/leaves?${params.toString()}`)
      if (res.ok) {
        const json = await res.json()
        setLeaves(
          filterType
            ? json.leaves.filter((l: LeaveRecord) => l.leaveType === filterType)
            : json.leaves
        )
        setTotal(json.total)
      }
    } catch (err) {
      console.error('Failed to fetch leaves:', err)
    } finally {
      setLoading(false)
    }
  }, [page, filterEmployee, filterStatus, filterType])

  // Fetch leave balance for selected employee
  const fetchLeaveBalance = useCallback(async (employeeId: string) => {
    if (!employeeId) {
      setLeaveBalance(null)
      return
    }
    try {
      const res = await authFetch(`/api/leaves?employeeId=${employeeId}&limit=100`)
      if (res.ok) {
        const json = await res.json()
        const allLeaves = json.leaves || []
        const approved = allLeaves.filter(
          (l: LeaveRecord) => l.status === 'approved'
        )
        const balance: LeaveBalance = {
          casual: 12 - approved.filter((l: LeaveRecord) => l.leaveType === 'casual').reduce((s: number, l: LeaveRecord) => s + l.totalDays, 0),
          sick: 10 - approved.filter((l: LeaveRecord) => l.leaveType === 'sick').reduce((s: number, l: LeaveRecord) => s + l.totalDays, 0),
          earned: 15 - approved.filter((l: LeaveRecord) => l.leaveType === 'earned').reduce((s: number, l: LeaveRecord) => s + l.totalDays, 0),
          maternity: 180 - approved.filter((l: LeaveRecord) => l.leaveType === 'maternity').reduce((s: number, l: LeaveRecord) => s + l.totalDays, 0),
          unpaid: 999,
          totalTaken: approved.reduce((s: number, l: LeaveRecord) => s + l.totalDays, 0),
        }
        setLeaveBalance(balance)
      }
    } catch (err) {
      console.error('Failed to fetch leave balance:', err)
    }
  }, [])

  useEffect(() => {
    fetchEmployees()
  }, [fetchEmployees])

  useEffect(() => {
    fetchLeaves()
  }, [fetchLeaves])

  useEffect(() => {
    fetchLeaveBalance(filterEmployee)
  }, [filterEmployee, fetchLeaveBalance])

  // Calculate total days
  useEffect(() => {
    if (formData.startDate && formData.endDate) {
      const start = parseISO(formData.startDate)
      const end = parseISO(formData.endDate)
      const days = differenceInDays(end, start) + 1
      setFormData((prev) => ({ ...prev, totalDays: Math.max(1, days) }))
    }
  }, [formData.startDate, formData.endDate])

  // Open dialog for new leave
  const handleNewLeave = () => {
    setEditingLeave(null)
    setFormData({
      employeeId: filterEmployee || '',
      leaveType: 'casual',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(new Date(), 'yyyy-MM-dd'),
      totalDays: 1,
      reason: '',
      status: 'pending',
    })
    setDialogOpen(true)
  }

  // Open dialog for editing
  const handleEditLeave = (leave: LeaveRecord) => {
    setEditingLeave(leave)
    setFormData({
      employeeId: leave.employeeId,
      leaveType: leave.leaveType,
      startDate: format(parseISO(leave.startDate), 'yyyy-MM-dd'),
      endDate: format(parseISO(leave.endDate), 'yyyy-MM-dd'),
      totalDays: leave.totalDays,
      reason: leave.reason || '',
      status: leave.status,
    })
    setDialogOpen(true)
  }

  // Handle approve/reject
  const handleStatusUpdate = async (leaveId: string, status: string) => {
    try {
      const res = await authFetch('/api/leaves', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: leaveId, status }),
      })
      if (res.ok) {
        toast.success(`Leave ${status} successfully`)
        fetchLeaves()
      } else {
        toast.error('Failed to update leave status')
      }
    } catch {
      toast.error('Failed to update leave status')
    }
  }

  // Submit form
  const handleSubmit = async () => {
    if (!formData.employeeId) {
      toast.error('Please select an employee')
      return
    }
    if (!formData.reason.trim()) {
      toast.error('Please provide a reason')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        ...(editingLeave ? { id: editingLeave.id } : {}),
        employeeId: formData.employeeId,
        leaveType: formData.leaveType,
        startDate: formData.startDate,
        endDate: formData.endDate,
        totalDays: formData.totalDays,
        reason: formData.reason,
        status: formData.status,
      }

      const res = await authFetch('/api/leaves', {
        method: editingLeave ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        toast.success(editingLeave ? 'Leave updated successfully' : 'Leave applied successfully')
        setDialogOpen(false)
        fetchLeaves()
      } else {
        toast.error('Failed to save leave')
      }
    } catch {
      toast.error('Failed to save leave')
    } finally {
      setSubmitting(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leave Management</h1>
          <p className="text-muted-foreground text-sm">Manage employee leave requests and balances</p>
        </div>
        <Button onClick={handleNewLeave}>
          <Plus className="h-4 w-4 mr-2" />
          Apply Leave
        </Button>
      </div>

      {/* Leave Balance Summary */}
      {leaveBalance && filterEmployee && (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          <Card className="p-4 gap-0">
            <p className="text-xs text-muted-foreground font-medium">Casual</p>
            <p className="text-lg font-bold">{leaveBalance.casual} days</p>
          </Card>
          <Card className="p-4 gap-0">
            <p className="text-xs text-muted-foreground font-medium">Sick</p>
            <p className="text-lg font-bold">{leaveBalance.sick} days</p>
          </Card>
          <Card className="p-4 gap-0">
            <p className="text-xs text-muted-foreground font-medium">Earned</p>
            <p className="text-lg font-bold">{leaveBalance.earned} days</p>
          </Card>
          <Card className="p-4 gap-0">
            <p className="text-xs text-muted-foreground font-medium">Maternity</p>
            <p className="text-lg font-bold">{leaveBalance.maternity} days</p>
          </Card>
          <Card className="p-4 gap-0">
            <p className="text-xs text-muted-foreground font-medium">Unpaid</p>
            <p className="text-lg font-bold">Unlimited</p>
          </Card>
          <Card className="p-4 gap-0 border-orange-200 dark:border-orange-900/40">
            <p className="text-xs text-orange-600 dark:text-orange-400 font-medium">Total Used</p>
            <p className="text-lg font-bold text-orange-600 dark:text-orange-400">{leaveBalance.totalTaken} days</p>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">Filters:</span>
          </div>
          <Select value={filterEmployee} onValueChange={(v) => { setFilterEmployee(v === 'all' ? '' : v); setPage(1) }}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Employees" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Employees</SelectItem>
              {employees.map((emp) => (
                <SelectItem key={emp.id} value={emp.id}>
                  {emp.name} ({emp.employeeId})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v === 'all' ? '' : v); setPage(1) }}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={(v) => { setFilterType(v === 'all' ? '' : v); setPage(1) }}>
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {leaveTypes.map((lt) => (
                <SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Leaves Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Leave Records</CardTitle>
          <CardDescription>{total} total leave records</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : leaves.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <CalendarOff className="h-10 w-10 text-muted-foreground/50" />
              <p className="text-muted-foreground text-sm">No leave records found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Leave Type</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead className="text-center">Days</TableHead>
                      <TableHead className="hidden md:table-cell">Reason</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaves.map((leave) => (
                      <TableRow key={leave.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{leave.employee.name}</p>
                            <p className="text-xs text-muted-foreground">{leave.employee.employeeId}</p>
                          </div>
                        </TableCell>
                        <TableCell>{getLeaveTypeBadge(leave.leaveType)}</TableCell>
                        <TableCell className="text-sm">{format(parseISO(leave.startDate), 'dd MMM yyyy')}</TableCell>
                        <TableCell className="text-sm">{format(parseISO(leave.endDate), 'dd MMM yyyy')}</TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium">
                            {leave.totalDays}
                          </span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell max-w-[180px] truncate text-sm text-muted-foreground">
                          {leave.reason || '-'}
                        </TableCell>
                        <TableCell>{getLeaveStatusBadge(leave.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditLeave(leave)} title="View/Edit">
                              <Eye className="h-4 w-4" />
                            </Button>
                            {leave.status === 'pending' && (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20" onClick={() => handleStatusUpdate(leave.id, 'approved')} title="Approve">
                                  <CheckCircle2 className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => handleStatusUpdate(leave.id, 'rejected')} title="Reject">
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages} ({total} records)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Leave Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingLeave ? 'Edit Leave' : 'Apply Leave'}</DialogTitle>
            <DialogDescription>
              {editingLeave ? 'Update leave details below' : 'Fill in the leave application details'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Employee *</Label>
              <Select
                value={formData.employeeId}
                onValueChange={(v) => setFormData((prev) => ({ ...prev, employeeId: v }))}
                disabled={!!editingLeave}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employeeId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Leave Type *</Label>
                <Select
                  value={formData.leaveType}
                  onValueChange={(v) => setFormData((prev) => ({ ...prev, leaveType: v }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {leaveTypes.map((lt) => (
                      <SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Total Days</Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.totalDays}
                  readOnly
                  className="bg-muted"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date *</Label>
                <Input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>End Date *</Label>
                <Input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Reason *</Label>
              <Textarea
                value={formData.reason}
                onChange={(e) => setFormData((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="Enter reason for leave"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Saving...' : editingLeave ? 'Update Leave' : 'Apply Leave'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
