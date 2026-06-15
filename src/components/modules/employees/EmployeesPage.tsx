'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { format } from 'date-fns'
import {
  Plus, Search, UserCog, Eye, Pencil, Trash2, Phone, Mail, MapPin,
  Building2, ChevronLeft, ChevronRight, Loader2, Briefcase, IndianRupee,
  Calendar, FileText, Shield, Lock, EyeOff, Eye as EyeIcon, KeyRound,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { useAppStore, type UserRole, roleLabels } from '@/store/app-store'
import { toast } from 'sonner'

// Roles that super_admin can assign via Login Credentials
const SUPER_ADMIN_LOGIN_ROLES: UserRole[] = [
  'admin', 'receptionist', 'therapist_speech', 'therapist_ot',
  'therapist_behavioral', 'therapist_remedial', 'psychologist', 'parent',
]

// Roles that admin can assign via Login Credentials
const ADMIN_LOGIN_ROLES: UserRole[] = [
  'receptionist', 'therapist_speech', 'therapist_ot',
  'therapist_behavioral', 'therapist_remedial', 'psychologist', 'parent',
]

interface Employee {
  id: string
  employeeId: string
  name: string
  designation?: string
  department?: string
  mobile: string
  email?: string
  joinDate?: string
  basicSalary: number
  hra: number
  allowances: number
  status: string
  photo?: string
  aadhaar?: string
  pan?: string
  address?: string
  bankName?: string
  bankAccount?: string
  bankIfsc?: string
  createdAt: string
  updatedAt: string
}

const statusColors: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  inactive: 'bg-slate-100 text-slate-800 border-slate-200',
  resigned: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  terminated: 'bg-red-100 text-red-800 border-red-200',
  notice_period: 'bg-blue-100 text-blue-800 border-blue-200',
}

const departmentLabels: Record<string, string> = {
  therapy: 'Therapy',
  admin: 'Admin',
  hr: 'HR',
  accounts: 'Accounts',
  clinical: 'Clinical',
  finance: 'Finance',
  marketing: 'Marketing',
  operations: 'Operations',
}

const predefinedDesignations = ['Therapist', 'Receptionist', 'Manager', 'Admin']

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount)

const emptyForm = {
  name: '', designation: '', designationType: '', otherDesignation: '', department: 'therapy', mobile: '', email: '',
  joinDate: '', basicSalary: '', hra: '', allowances: '',
  address: '', bankName: '', bankAccount: '', bankIfsc: '', pan: '', aadhaar: '', status: 'active',
  loginRole: '' as string,
  loginPassword: '',
  createLogin: false,
}

export default function EmployeesPage() {
  const { user, setSelectedEmployee } = useAppStore()

  // Dynamic login role options based on current user's role
  const availableLoginRoles = useMemo(() => {
    if (!user) return ADMIN_LOGIN_ROLES
    if (user.role === 'super_admin') return SUPER_ADMIN_LOGIN_ROLES
    return ADMIN_LOGIN_ROLES
  }, [user])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [filterDepartment, setFilterDepartment] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  // Pagination
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 20

  // Dialogs
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [statusConfirmOpen, setStatusConfirmOpen] = useState(false)
  const [pendingStatus, setPendingStatus] = useState('')

  const fetchEmployees = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (search) params.set('search', search)
      if (filterDepartment) params.set('department', filterDepartment)
      if (filterStatus) params.set('status', filterStatus)
      const res = await fetch(`/api/employees?${params}`)
      const data = await res.json()
      setEmployees(data.employees || [])
      setTotal(data.total || 0)
    } catch {
      toast.error('Failed to fetch employees')
    } finally {
      setLoading(false)
    }
  }, [page, search, filterDepartment, filterStatus])

  useEffect(() => { fetchEmployees() }, [fetchEmployees])

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error('Employee name is required'); return }
    if (!form.mobile.trim()) { toast.error('Mobile number is required'); return }
    if (form.createLogin && !form.email.trim()) { toast.error('Email is required to create a login account'); return }
    if (form.createLogin && !form.loginRole) { toast.error('Please select a login role'); return }
    if (form.createLogin && !form.loginPassword.trim()) { toast.error('Password is required to create a login account'); return }
    if (form.createLogin && form.loginPassword.trim().length < 4) { toast.error('Password must be at least 4 characters'); return }

    setSubmitting(true)
    try {
      const designationValue = form.designationType === 'other' ? form.otherDesignation : form.designation
      const payload = {
        name: form.name,
        designation: designationValue,
        department: form.department,
        mobile: form.mobile,
        email: form.email,
        joinDate: form.joinDate || undefined,
        basicSalary: Number(form.basicSalary) || 0,
        hra: Number(form.hra) || 0,
        allowances: Number(form.allowances) || 0,
        address: form.address,
        bankName: form.bankName,
        bankAccount: form.bankAccount,
        bankIfsc: form.bankIfsc,
        pan: form.pan,
        aadhaar: form.aadhaar,
        status: form.status,
      }

      if (editing && selectedEmp) {
        const res = await fetch('/api/employees', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: selectedEmp.id, ...payload }),
        })
        if (!res.ok) throw new Error()
        toast.success('Employee updated successfully')
      } else {
        const res = await fetch('/api/employees', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error()

        // Also create a User login account if requested
        if (form.createLogin) {
          try {
            const userRes = await fetch('/api/users', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: form.name,
                email: form.email,
                password: form.loginPassword,
                role: form.loginRole,
                phone: form.mobile,
              }),
            })
            if (!userRes.ok) {
              const err = await userRes.json().catch(() => ({}))
              toast.error(`Login account creation failed: ${err.error || 'Unknown error'}`)
            } else {
              toast.success('Login account created successfully')
            }
          } catch {
            toast.error('Failed to create login account')
          }
        }

        toast.success('Employee added successfully')
      }

      setFormDialogOpen(false)
      setEditing(false)
      setForm(emptyForm)
      fetchEmployees()
    } catch {
      toast.error(editing ? 'Failed to update employee' : 'Failed to add employee')
    } finally {
      setSubmitting(false)
    }
  }

  const openAdd = () => {
    setForm(emptyForm)
    setEditing(false)
    setFormDialogOpen(true)
  }

  const openEdit = (emp: Employee) => {
    const isKnown = emp.designation ? predefinedDesignations.includes(emp.designation) : false
    setForm({
      name: emp.name,
      designation: isKnown ? emp.designation : '',
      designationType: isKnown ? emp.designation : 'other',
      otherDesignation: isKnown ? '' : (emp.designation || ''),
      department: emp.department || 'therapy',
      mobile: emp.mobile,
      email: emp.email || '',
      joinDate: emp.joinDate ? format(new Date(emp.joinDate), 'yyyy-MM-dd') : '',
      basicSalary: String(emp.basicSalary),
      hra: String(emp.hra),
      allowances: String(emp.allowances),
      address: emp.address || '',
      bankName: emp.bankName || '',
      bankAccount: emp.bankAccount || '',
      bankIfsc: emp.bankIfsc || '',
      pan: emp.pan || '',
      aadhaar: emp.aadhaar || '',
      status: emp.status,
    })
    setEditing(true)
    setSelectedEmp(emp)
    setFormDialogOpen(true)
  }

  const openDetail = (emp: Employee) => {
    setSelectedEmp(emp)
    setSelectedEmployee(emp.id)
    setDetailDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this employee?')) return
    try {
      await fetch(`/api/employees?id=${id}`, { method: 'DELETE' })
      toast.success('Employee deleted')
      fetchEmployees()
    } catch {
      toast.error('Failed to delete employee')
    }
  }

  const totalPages = Math.ceil(total / limit)

  const totalSalary = (emp: Employee) => emp.basicSalary + emp.hra + emp.allowances

  const handleFormStatusChange = (newStatus: string) => {
    if (!editing || !selectedEmp) {
      setForm({ ...form, status: newStatus })
      return
    }

    if ((form.status === 'active' && newStatus === 'inactive') || (form.status === 'inactive' && newStatus === 'active')) {
      setPendingStatus(newStatus)
      setStatusConfirmOpen(true)
      return
    }

    setForm({ ...form, status: newStatus })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Employees</h1>
          <p className="text-muted-foreground text-sm">Manage employee records, salary details, and documents</p>
        </div>
        <Button onClick={openAdd} className="gap-2">
          <Plus className="size-4" /> Add Employee
        </Button>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, ID, or mobile..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="pl-9"
              />
            </div>
            <Select value={filterDepartment} onValueChange={(v) => { setFilterDepartment(v === 'all' ? '' : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-36 [&_svg]:hidden">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="therapy">Therapy</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="hr">HR</SelectItem>
                <SelectItem value="accounts">Accounts</SelectItem>
                <SelectItem value="clinical">Clinical</SelectItem>
                <SelectItem value="finance">Finance</SelectItem>
                <SelectItem value="marketing">Marketing</SelectItem>
                <SelectItem value="operations">Operations</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v === 'all' ? '' : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-36 [&_svg]:hidden">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="resigned">Resigned</SelectItem>
                <SelectItem value="terminated">Terminated</SelectItem>
                <SelectItem value="notice_period">Notice Period</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Employee Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Designation</TableHead>
                  <TableHead className="hidden md:table-cell">Department</TableHead>
                  <TableHead className="hidden lg:table-cell">Mobile</TableHead>
                  <TableHead className="hidden xl:table-cell">Email</TableHead>
                  <TableHead className="hidden lg:table-cell">Join Date</TableHead>
                  <TableHead className="hidden sm:table-cell">Salary</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={10}><Skeleton className="h-10 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : employees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-12 text-muted-foreground">
                      <UserCog className="size-10 mx-auto mb-2 opacity-40" />
                      <p>No employees found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  employees.map((emp) => (
                    <TableRow key={emp.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openDetail(emp)}>
                      <TableCell className="font-medium">{emp.employeeId}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                            {emp.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium">{emp.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{emp.designation || '-'}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant="secondary">{departmentLabels[emp.department || ''] || emp.department || '-'}</Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">{emp.mobile}</TableCell>
                      <TableCell className="hidden xl:table-cell text-muted-foreground text-sm truncate max-w-[180px]">{emp.email || '-'}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {emp.joinDate ? format(new Date(emp.joinDate), 'dd MMM yyyy') : '-'}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell font-medium">{formatCurrency(totalSalary(emp))}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusColors[emp.status] || ''}>
                          {emp.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="size-8" onClick={() => openDetail(emp)} title="View">
                            <Eye className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="size-8" onClick={() => openEdit(emp)} title="Edit">
                            <Pencil className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => handleDelete(emp.id)} title="Delete">
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm">Page {page} of {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Add/Edit Employee Dialog */}
      <Dialog open={formDialogOpen} onOpenChange={(open) => { setFormDialogOpen(open); if (!open) setEditing(false) }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Employee' : 'Add Employee'}</DialogTitle>
            <DialogDescription>{editing ? 'Update employee information' : 'Enter new employee details'}</DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Personal Info */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Personal Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input placeholder="Employee name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Designation</Label>
                  <Select value={form.designationType} onValueChange={(v) => {
                    if (v === 'other') {
                      setForm({ ...form, designationType: 'other', designation: '', otherDesignation: '' })
                    } else {
                      setForm({ ...form, designationType: v, designation: v, otherDesignation: '' })
                    }
                  }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select designation" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Therapist">Therapist</SelectItem>
                      <SelectItem value="Receptionist">Receptionist</SelectItem>
                      <SelectItem value="Manager">Manager</SelectItem>
                      <SelectItem value="Admin">Admin</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.designationType === 'other' && (
                    <Input
                      placeholder="Enter custom designation"
                      value={form.otherDesignation}
                      onChange={(e) => setForm({ ...form, otherDesignation: e.target.value, designation: e.target.value })}
                    />
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Select value={form.department} onValueChange={v => setForm({ ...form, department: v })}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="therapy">Therapy</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="hr">HR</SelectItem>
                      <SelectItem value="accounts">Accounts</SelectItem>
                      <SelectItem value="clinical">Clinical</SelectItem>
                      <SelectItem value="finance">Finance</SelectItem>
                      <SelectItem value="marketing">Marketing</SelectItem>
                      <SelectItem value="operations">Operations</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Mobile *</Label>
                  <Input placeholder="Mobile number" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Join Date</Label>
                  <Input type="date" value={form.joinDate} onChange={(e) => setForm({ ...form, joinDate: e.target.value })} />
                </div>
                {editing && (
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={form.status} onValueChange={handleFormStatusChange}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="resigned">Resigned</SelectItem>
                        <SelectItem value="terminated">Terminated</SelectItem>
                        <SelectItem value="notice_period">Notice Period</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Textarea placeholder="Full address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} />
              </div>
            </div>

            <Separator />

            {/* Salary Structure */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Salary Structure</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Basic Salary (₹)</Label>
                  <Input type="number" min={0} placeholder="0" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>HRA (₹)</Label>
                  <Input type="number" min={0} placeholder="0" value={form.hra} onChange={(e) => setForm({ ...form, hra: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Allowances (₹)</Label>
                  <Input type="number" min={0} placeholder="0" value={form.allowances} onChange={(e) => setForm({ ...form, allowances: e.target.value })} />
                </div>
              </div>
              <div className="rounded-lg bg-muted/50 p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">Total Monthly Salary</span>
                <span className="font-bold text-lg">
                  {formatCurrency((Number(form.basicSalary) || 0) + (Number(form.hra) || 0) + (Number(form.allowances) || 0))}
                </span>
              </div>
            </div>

            <Separator />

            {/* Login Credentials */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-[#0080FF]" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Login Credentials</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Create login account</span>
                  <Switch
                    checked={form.createLogin}
                    onCheckedChange={(checked) => setForm({ ...form, createLogin: checked, loginRole: checked ? (form.loginRole || 'receptionist') : '', loginPassword: checked ? form.loginPassword : '' })}
                  />
                </div>
              </div>

              {form.createLogin && (
                <div className="rounded-xl border border-[#0080FF]/20 bg-[#0080FF]/[0.03] p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Login Role *</Label>
                      <Select value={form.loginRole} onValueChange={(v) => setForm({ ...form, loginRole: v })}>
                        <SelectTrigger className="w-full h-10">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableLoginRoles.map((role) => (
                            <SelectItem key={role} value={role}>{roleLabels[role]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Password *</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Set login password"
                          value={form.loginPassword}
                          onChange={(e) => setForm({ ...form, loginPassword: e.target.value })}
                          className="h-10 pl-9 pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 -translate-y-1/2 size-7"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff className="size-3.5" /> : <EyeIcon className="size-3.5" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3">
                    <Shield className="size-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                      A login account will be created with email <span className="font-semibold">{form.email || '(enter email above)'}</span> so this employee can sign in. Share the password securely.
                    </p>
                  </div>
                </div>
              )}

              {!form.createLogin && (
                <div className="flex items-start gap-2 rounded-lg bg-muted/50 border border-dashed p-3">
                  <KeyRound className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Enable the toggle above to create a login account for this employee. You can also create one later from <span className="font-semibold">User Management</span>.
                  </p>
                </div>
              )}
            </div>

            <Separator />

            {/* Bank & Documents */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Bank & Documents</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Bank Name</Label>
                  <Input placeholder="Bank name" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Account Number</Label>
                  <Input placeholder="Bank account number" value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>IFSC Code</Label>
                  <Input placeholder="IFSC code" value={form.bankIfsc} onChange={(e) => setForm({ ...form, bankIfsc: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>PAN Number</Label>
                  <Input placeholder="PAN number" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Aadhaar Number</Label>
                  <Input placeholder="Aadhaar number" value={form.aadhaar} onChange={(e) => setForm({ ...form, aadhaar: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting} className="gap-2">
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <UserCog className="size-4" />}
              {submitting ? 'Saving...' : editing ? 'Update Employee' : 'Add Employee'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={statusConfirmOpen} onOpenChange={(open) => { if (!open) { setStatusConfirmOpen(false); setPendingStatus('') } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Status Change</DialogTitle>
            <DialogDescription>
              {pendingStatus === 'inactive'
                ? 'Do you want to inactive this employee?'
                : 'Do you want to activate this employee?'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusConfirmOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              setForm({ ...form, status: pendingStatus })
              setStatusConfirmOpen(false)
              setPendingStatus('')
            }}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Employee Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Employee Details</DialogTitle>
            <DialogDescription>{selectedEmp?.employeeId} — {selectedEmp?.name}</DialogDescription>
          </DialogHeader>

          {selectedEmp && (
            <Tabs defaultValue="personal" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="personal">Personal</TabsTrigger>
                <TabsTrigger value="salary">Salary</TabsTrigger>
                <TabsTrigger value="documents">Documents</TabsTrigger>
                <TabsTrigger value="summary">Summary</TabsTrigger>
              </TabsList>

              <TabsContent value="personal" className="space-y-4 mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary text-lg font-bold">
                      {selectedEmp.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-lg">{selectedEmp.name}</p>
                      <Badge variant="outline" className={statusColors[selectedEmp.status]}>{selectedEmp.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Briefcase className="size-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Designation:</span>
                      <span className="font-medium">{selectedEmp.designation || '-'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Building2 className="size-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Department:</span>
                      <span className="font-medium">{departmentLabels[selectedEmp.department || ''] || selectedEmp.department || '-'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="size-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Mobile:</span>
                      <span className="font-medium">{selectedEmp.mobile}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="size-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Email:</span>
                      <span className="font-medium">{selectedEmp.email || '-'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="size-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Join Date:</span>
                      <span className="font-medium">{selectedEmp.joinDate ? format(new Date(selectedEmp.joinDate), 'dd MMM yyyy') : '-'}</span>
                    </div>
                    {selectedEmp.address && (
                      <div className="flex items-start gap-2 text-sm">
                        <MapPin className="size-4 text-muted-foreground mt-0.5" />
                        <span className="text-muted-foreground">Address:</span>
                        <span className="font-medium">{selectedEmp.address}</span>
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="salary" className="space-y-4 mt-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Monthly Salary Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Basic Salary</span>
                      <span className="font-medium">{formatCurrency(selectedEmp.basicSalary)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">HRA</span>
                      <span className="font-medium">{formatCurrency(selectedEmp.hra)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Allowances</span>
                      <span className="font-medium">{formatCurrency(selectedEmp.allowances)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold">
                      <span>Total Monthly Salary</span>
                      <span className="text-lg">{formatCurrency(totalSalary(selectedEmp))}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Annual Salary</span>
                      <span className="font-medium">{formatCurrency(totalSalary(selectedEmp) * 12)}</span>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="documents" className="space-y-4 mt-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Bank Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Bank Name</span>
                      <span className="font-medium">{selectedEmp.bankName || 'Not provided'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Account Number</span>
                      <span className="font-medium">{selectedEmp.bankAccount ? `XXXX${selectedEmp.bankAccount.slice(-4)}` : 'Not provided'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">IFSC Code</span>
                      <span className="font-medium">{selectedEmp.bankIfsc || 'Not provided'}</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Identity Documents</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">PAN Number</span>
                      <span className="font-medium">{selectedEmp.pan || 'Not provided'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Aadhaar Number</span>
                      <span className="font-medium">{selectedEmp.aadhaar ? `XXXX${selectedEmp.aadhaar.slice(-4)}` : 'Not provided'}</span>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="summary" className="space-y-4 mt-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Leave Balance Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {[
                        { label: 'Casual Leave', value: 12, used: 0, color: 'text-emerald-600' },
                        { label: 'Sick Leave', value: 6, used: 0, color: 'text-orange-600' },
                        { label: 'Earned Leave', value: 15, used: 0, color: 'text-blue-600' },
                        { label: 'Total Work Days', value: 0, used: 0, color: 'text-purple-600' },
                      ].map((item) => (
                        <div key={item.label} className="text-center p-3 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground">{item.label}</p>
                          <p className={`text-xl font-bold ${item.color}`}>{item.value}</p>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground text-center mt-3">
                      Leave details will be populated from leave management module
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => openEdit(selectedEmp!)} className="gap-2">
              <Pencil className="size-4" /> Edit
            </Button>
            <Button onClick={() => setDetailDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
