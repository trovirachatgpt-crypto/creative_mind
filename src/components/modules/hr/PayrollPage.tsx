'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import {
  Wallet,
  Plus,
  Printer,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Banknote,
  TrendingDown,
  TrendingUp,
  FileText,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { toast } from 'sonner'
import { useAppStore } from '@/store/app-store'

// Types
interface Employee {
  id: string
  employeeId: string
  name: string
  designation: string | null
  department: string | null
  basicSalary: number
  hra: number
  allowances: number
}

interface PayrollRecord {
  id: string
  employeeId: string
  month: number
  year: number
  basicSalary: number
  hra: number
  allowances: number
  incentives: number
  bonus: number
  totalEarnings: number
  leaveDeduction: number
  pf: number
  esi: number
  professionalTax: number
  advanceRecovery: number
  totalDeductions: number
  netSalary: number
  status: string
  paidDate: string | null
  notes: string | null
  createdAt: string
  employee: Employee
}

// Month names
const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// Currency formatter
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

// Payroll status badge
function getPayrollStatusBadge(status: string) {
  switch (status) {
    case 'draft':
      return <Badge variant="secondary">Draft</Badge>
    case 'processed':
      return <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">Processed</Badge>
    case 'paid':
      return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">Paid</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

export default function PayrollPage() {
  const navigate = useAppStore((s) => s.navigate)
  const [records, setRecords] = useState<PayrollRecord[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)

  // Month/Year selector
  const now = new Date()
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(now.getFullYear())

  // Summary
  const [summary, setSummary] = useState({
    totalEarnings: 0,
    totalDeductions: 0,
    totalNetSalary: 0,
  })

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [slipDialogOpen, setSlipDialogOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<PayrollRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Form
  const [formData, setFormData] = useState({
    employeeId: '',
    basicSalary: 0,
    hra: 0,
    allowances: 0,
    incentives: 0,
    bonus: 0,
    leaveDeduction: 0,
    pf: 0,
    esi: 0,
    professionalTax: 200,
    advanceRecovery: 0,
    status: 'draft',
  })

  // Fetch employees
  const fetchEmployees = useCallback(async () => {
    try {
      const res = await fetch('/api/employees?limit=100&status=active')
      if (res.ok) {
        const json = await res.json()
        setEmployees(json.employees || [])
      }
    } catch (err) {
      console.error('Failed to fetch employees:', err)
    }
  }, [])

  // Fetch payroll records
  const fetchPayroll = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/payroll?month=${selectedMonth}&year=${selectedYear}`)
      if (res.ok) {
        const json = await res.json()
        setRecords(json.records || [])
        setSummary(json.summary || { totalEarnings: 0, totalDeductions: 0, totalNetSalary: 0 })
      }
    } catch (err) {
      console.error('Failed to fetch payroll:', err)
    } finally {
      setLoading(false)
    }
  }, [selectedMonth, selectedYear])

  useEffect(() => {
    fetchEmployees()
  }, [fetchEmployees])

  useEffect(() => {
    fetchPayroll()
  }, [fetchPayroll])

  // Auto-calculate totals when form changes
  const totalEarnings = formData.basicSalary + formData.hra + formData.allowances + formData.incentives + formData.bonus
  const totalDeductions = formData.leaveDeduction + formData.pf + formData.esi + formData.professionalTax + formData.advanceRecovery
  const netSalary = totalEarnings - totalDeductions

  // Open dialog to process payroll
  const handleProcessPayroll = () => {
    setFormData({
      employeeId: '',
      basicSalary: 0,
      hra: 0,
      allowances: 0,
      incentives: 0,
      bonus: 0,
      leaveDeduction: 0,
      pf: 0,
      esi: 0,
      professionalTax: 200,
      advanceRecovery: 0,
      status: 'draft',
    })
    setDialogOpen(true)
  }

  // Auto-fill salary when employee selected
  const handleEmployeeSelect = (empId: string) => {
    const emp = employees.find((e) => e.id === empId)
    if (emp) {
      setFormData((prev) => ({
        ...prev,
        employeeId: empId,
        basicSalary: emp.basicSalary,
        hra: emp.hra,
        allowances: emp.allowances,
        pf: Math.round(emp.basicSalary * 0.12),
        esi: Math.round((emp.basicSalary + emp.hra) * 0.0075),
      }))
    }
  }

  // Submit payroll
  const handleSubmit = async () => {
    if (!formData.employeeId) {
      toast.error('Please select an employee')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          month: selectedMonth,
          year: selectedYear,
        }),
      })

      if (res.ok) {
        toast.success('Payroll processed successfully')
        setDialogOpen(false)
        fetchPayroll()
      } else {
        toast.error('Failed to process payroll')
      }
    } catch {
      toast.error('Failed to process payroll')
    } finally {
      setSubmitting(false)
    }
  }

  // Mark as processed/paid
  const handleStatusUpdate = async (recordId: string, status: string) => {
    try {
      const res = await fetch('/api/payroll', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: recordId, status }),
      })
      if (res.ok) {
        toast.success(`Payroll marked as ${status}`)
        fetchPayroll()
      } else {
        toast.error('Failed to update status')
      }
    } catch {
      toast.error('Failed to update status')
    }
  }

  // View salary slip
  const handleViewSlip = (record: PayrollRecord) => {
    setSelectedRecord(record)
    setSlipDialogOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payroll Management</h1>
          <p className="text-muted-foreground text-sm">Process and manage employee salaries</p>
        </div>
        <Button onClick={handleProcessPayroll}>
          <Plus className="h-4 w-4 mr-2" />
          Process Payroll
        </Button>
      </div>

      {/* Month/Year Selector */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">Period:</span>
          </div>
          <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m, i) => (
                <SelectItem key={i + 1} value={(i + 1).toString()}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
            <SelectTrigger className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[now.getFullYear(), now.getFullYear() - 1, now.getFullYear() + 1].map((y) => (
                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="p-4 gap-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Total Earnings</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(summary.totalEarnings)}</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
              <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
        </Card>
        <Card className="p-4 gap-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Total Deductions</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{formatCurrency(summary.totalDeductions)}</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/40">
              <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </Card>
        <Card className="p-4 gap-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Net Salary (Total)</p>
              <p className="text-2xl font-bold">{formatCurrency(summary.totalNetSalary)}</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Banknote className="h-5 w-5 text-primary" />
            </div>
          </div>
        </Card>
      </div>

      {/* Payroll Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payroll - {months[selectedMonth - 1]} {selectedYear}</CardTitle>
          <CardDescription>{records.length} employees</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <Wallet className="h-10 w-10 text-muted-foreground/50" />
              <p className="text-muted-foreground text-sm">No payroll records for {months[selectedMonth - 1]} {selectedYear}</p>
              <Button variant="outline" size="sm" onClick={handleProcessPayroll} className="mt-2">
                <Plus className="h-4 w-4 mr-1" />
                Process Payroll
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead className="hidden lg:table-cell">Designation</TableHead>
                    {/* Earnings */}
                    <TableHead className="text-right hidden xl:table-cell">Basic</TableHead>
                    <TableHead className="text-right hidden xl:table-cell">HRA</TableHead>
                    <TableHead className="text-right hidden xl:table-cell">Allow.</TableHead>
                    <TableHead className="text-right hidden lg:table-cell">Incentive</TableHead>
                    <TableHead className="text-right hidden lg:table-cell">Bonus</TableHead>
                    {/* Deductions */}
                    <TableHead className="text-right hidden xl:table-cell">Leave Ded.</TableHead>
                    <TableHead className="text-right hidden xl:table-cell">PF</TableHead>
                    <TableHead className="text-right hidden xl:table-cell">ESI</TableHead>
                    <TableHead className="text-right hidden xl:table-cell">Prof Tax</TableHead>
                    <TableHead className="text-right hidden xl:table-cell">Advance</TableHead>
                    {/* Net */}
                    <TableHead className="text-right">Net Salary</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{record.employee.name}</p>
                          <p className="text-xs text-muted-foreground">{record.employee.employeeId}</p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">{record.employee.designation || '-'}</TableCell>
                      {/* Earnings */}
                      <TableCell className="text-right hidden xl:table-cell text-sm">{formatCurrency(record.basicSalary)}</TableCell>
                      <TableCell className="text-right hidden xl:table-cell text-sm">{formatCurrency(record.hra)}</TableCell>
                      <TableCell className="text-right hidden xl:table-cell text-sm">{formatCurrency(record.allowances)}</TableCell>
                      <TableCell className="text-right hidden lg:table-cell text-sm">{formatCurrency(record.incentives)}</TableCell>
                      <TableCell className="text-right hidden lg:table-cell text-sm">{formatCurrency(record.bonus)}</TableCell>
                      {/* Deductions */}
                      <TableCell className="text-right hidden xl:table-cell text-sm text-red-600 dark:text-red-400">-{formatCurrency(record.leaveDeduction)}</TableCell>
                      <TableCell className="text-right hidden xl:table-cell text-sm text-red-600 dark:text-red-400">-{formatCurrency(record.pf)}</TableCell>
                      <TableCell className="text-right hidden xl:table-cell text-sm text-red-600 dark:text-red-400">-{formatCurrency(record.esi)}</TableCell>
                      <TableCell className="text-right hidden xl:table-cell text-sm text-red-600 dark:text-red-400">-{formatCurrency(record.professionalTax)}</TableCell>
                      <TableCell className="text-right hidden xl:table-cell text-sm text-red-600 dark:text-red-400">-{formatCurrency(record.advanceRecovery)}</TableCell>
                      {/* Net */}
                      <TableCell className="text-right font-semibold">{formatCurrency(record.netSalary)}</TableCell>
                      <TableCell>{getPayrollStatusBadge(record.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleViewSlip(record)} title="Salary Slip">
                            <Printer className="h-4 w-4" />
                          </Button>
                          {record.status === 'draft' && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20" onClick={() => handleStatusUpdate(record.id, 'processed')} title="Mark Processed">
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                          )}
                          {record.status === 'processed' && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20" onClick={() => handleStatusUpdate(record.id, 'paid')} title="Mark Paid">
                              <Banknote className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {/* Summary Row */}
                  <TableRow className="bg-muted/50 font-semibold">
                    <TableCell colSpan={2}>Summary</TableCell>
                    <TableCell className="text-right hidden xl:table-cell text-emerald-600 dark:text-emerald-400" colSpan={5}>
                      {formatCurrency(summary.totalEarnings)}
                    </TableCell>
                    <TableCell className="text-right hidden xl:table-cell text-red-600 dark:text-red-400" colSpan={5}>
                      -{formatCurrency(summary.totalDeductions)}
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(summary.totalNetSalary)}</TableCell>
                    <TableCell colSpan={2} />
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Process Payroll Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Process Payroll</DialogTitle>
            <DialogDescription>
              {months[selectedMonth - 1]} {selectedYear} - Select employee and fill salary details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Employee *</Label>
              <Select value={formData.employeeId} onValueChange={handleEmployeeSelect}>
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

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Basic Salary</Label>
                <Input
                  type="number"
                  min={0}
                value={formData.basicSalary === 0 ? '' : formData.basicSalary}
                  onChange={(e) => setFormData((prev) => ({ ...prev, basicSalary: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>HRA</Label>
                <Input
                  type="number"
                  min={0}
                 value={formData.hra === 0 ? '' : formData.hra}
                  onChange={(e) => setFormData((prev) => ({ ...prev, hra: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Allowances</Label>
                <Input
                  type="number"
                  min={0}
                  value={formData.allowances === 0 ? '' : formData.allowances}
                  onChange={(e) => setFormData((prev) => ({ ...prev, allowances: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Incentives</Label>
                <Input
                  type="number"
                  min={0}
                  value={formData.incentives === 0 ? '' : formData.incentives}
                  onChange={(e) => setFormData((prev) => ({ ...prev, incentives: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Bonus</Label>
                <Input
                  type="number"
                  min={0}
                  value={formData.bonus === 0 ? '' : formData.bonus}
                  onChange={(e) => setFormData((prev) => ({ ...prev, bonus: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                />
              </div>
            </div>

            <div className="border-t pt-4">
              <p className="text-sm font-medium mb-3 text-muted-foreground">Deductions</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Leave Deduction</Label>
                  <Input
                    type="number"
                    min={0}
                    value={formData.leaveDeduction === 0 ? '' : formData.leaveDeduction}
                    onChange={(e) => setFormData((prev) => ({ ...prev, leaveDeduction: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>PF (12%)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={formData.pf === 0 ? '' : formData.pf}
                    onChange={(e) => setFormData((prev) => ({ ...prev, pf: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>ESI (0.75%)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={formData.esi === 0 ? '' : formData.esi}
                    onChange={(e) => setFormData((prev) => ({ ...prev, esi: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Professional Tax</Label>
                  <Input
                    type="number"
                    min={0}
                    value={formData.professionalTax}
                    onChange={(e) => setFormData((prev) => ({ ...prev, professionalTax: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Advance Recovery</Label>
                  <Input
                    type="number"
                    min={0}
                    value={formData.advanceRecovery === 0 ? '' : formData.advanceRecovery}
                    onChange={(e) => setFormData((prev) => ({ ...prev, advanceRecovery: Math.max(parseFloat(e.target.value) || 0, 0) }))}
                  />
                </div>
              </div>
            </div>

            {/* Auto Calculated Summary */}
            <div className="rounded-lg border p-4 space-y-2 bg-muted/30">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Earnings</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(totalEarnings)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Deductions</span>
                <span className="font-medium text-red-600 dark:text-red-400">{formatCurrency(totalDeductions)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-semibold">
                <span>Net Salary</span>
                <span>{formatCurrency(netSalary)}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Processing...' : 'Save Payroll'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Salary Slip Dialog */}
      <Dialog open={slipDialogOpen} onOpenChange={setSlipDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Salary Slip</DialogTitle>
            <DialogDescription>
              {selectedRecord && `${months[selectedMonth - 1]} ${selectedYear}`}
            </DialogDescription>
          </DialogHeader>
          {selectedRecord && (
            <div className="space-y-4 py-2">
              {/* Employee Info */}
              <div className="rounded-lg border p-4 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Employee</span>
                  <span className="font-medium">{selectedRecord.employee.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">ID</span>
                  <span>{selectedRecord.employee.employeeId}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Designation</span>
                  <span>{selectedRecord.employee.designation || '-'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status</span>
                  {getPayrollStatusBadge(selectedRecord.status)}
                </div>
              </div>

              {/* Earnings */}
              <div>
                <p className="text-sm font-medium mb-2 text-emerald-600 dark:text-emerald-400">Earnings</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm"><span>Basic Salary</span><span>{formatCurrency(selectedRecord.basicSalary)}</span></div>
                  <div className="flex justify-between text-sm"><span>HRA</span><span>{formatCurrency(selectedRecord.hra)}</span></div>
                  <div className="flex justify-between text-sm"><span>Allowances</span><span>{formatCurrency(selectedRecord.allowances)}</span></div>
                  <div className="flex justify-between text-sm"><span>Incentives</span><span>{formatCurrency(selectedRecord.incentives)}</span></div>
                  <div className="flex justify-between text-sm"><span>Bonus</span><span>{formatCurrency(selectedRecord.bonus)}</span></div>
                  <div className="flex justify-between text-sm font-semibold border-t pt-1 mt-1"><span>Total Earnings</span><span className="text-emerald-600 dark:text-emerald-400">{formatCurrency(selectedRecord.totalEarnings)}</span></div>
                </div>
              </div>

              {/* Deductions */}
              <div>
                <p className="text-sm font-medium mb-2 text-red-600 dark:text-red-400">Deductions</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm"><span>Leave Deduction</span><span>{formatCurrency(selectedRecord.leaveDeduction)}</span></div>
                  <div className="flex justify-between text-sm"><span>PF</span><span>{formatCurrency(selectedRecord.pf)}</span></div>
                  <div className="flex justify-between text-sm"><span>ESI</span><span>{formatCurrency(selectedRecord.esi)}</span></div>
                  <div className="flex justify-between text-sm"><span>Professional Tax</span><span>{formatCurrency(selectedRecord.professionalTax)}</span></div>
                  <div className="flex justify-between text-sm"><span>Advance Recovery</span><span>{formatCurrency(selectedRecord.advanceRecovery)}</span></div>
                  <div className="flex justify-between text-sm font-semibold border-t pt-1 mt-1"><span>Total Deductions</span><span className="text-red-600 dark:text-red-400">{formatCurrency(selectedRecord.totalDeductions)}</span></div>
                </div>
              </div>

              {/* Net */}
              <div className="rounded-lg bg-primary/5 p-3 flex justify-between font-bold text-lg">
                <span>Net Salary</span>
                <span>{formatCurrency(selectedRecord.netSalary)}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSlipDialogOpen(false)}>Close</Button>
            <Button onClick={() => {
              toast.success('Salary slip sent for printing')
              setSlipDialogOpen(false)
            }}>
              <Printer className="h-4 w-4 mr-2" />
              Print Slip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
