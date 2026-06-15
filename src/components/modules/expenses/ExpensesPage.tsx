'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns'
import {
  Receipt,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  Edit3,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  IndianRupee,
  Building2,
  Upload,
  Printer, // 👈 Added printer icon reference mapping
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
import { toast } from 'sonner'
import { useAppStore } from '@/store/app-store'

// Types
interface ExpenseRecord {
  id: string
  date: string
  category: string
  vendor: string | null
  description: string | null
  amount: number
  gst: number
  totalAmount: number
  paymentMode: string | null
  approvedBy?: string | null
  billUrl: string | null
  status: string
  approvedAt: string | null
  createdAt: string
}

// Category options
const categories = [
  'Rent', 'Electricity', 'Internet', 'Salary', 'Marketing',
  'Therapy Equipment', 'Stationery', 'Housekeeping', 'Maintenance',
  'Travel', 'Training', 'Miscellaneous', 'Other',
]

const categoryColors: Record<string, string> = {
  Rent: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
  Electricity: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400',
  Internet: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-400',
  Salary: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  Marketing: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-400',
  'Therapy Equipment': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400',
  Stationery: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
  Housekeeping: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400',
  Maintenance: 'bg-gray-100 text-gray-700 dark:bg-gray-900/40 dark:text-gray-400',
  Travel: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400',
  Training: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400',
  Miscellaneous: 'bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-400',
  Other: 'bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-400',
}

const paymentModes = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Cheque']
const expenseByOptions = ['Person 1', 'Person 2']

// Currency formatter
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

// Expense status badge
function getExpenseStatusBadge(status: string) {
  switch (status) {
    case 'pending':
      return <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400">Pending</Badge>
    case 'approved':
      return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">Approved</Badge>
    case 'rejected':
      return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400">Rejected</Badge>
    case 'modified':
      return <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">Modified</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

export default function ExpensesPage() {
  const navigate = useAppStore((s) => s.navigate)
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const limit = 20

  // Filters
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  // Summary
  const [totalExpense, setTotalExpense] = useState(0)
  const [thisMonthExpense, setThisMonthExpense] = useState(0)
  const [totalGst, setTotalGst] = useState(0)

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'add' | 'view' | 'modified'>('add')
  const [currentExpense, setCurrentExpense] = useState<ExpenseRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Confirm dialog
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'approve' | 'reject' | null>(null)
  const [confirmExpense, setConfirmExpense] = useState<ExpenseRecord | null>(null)
  const [confirmSubmitting, setConfirmSubmitting] = useState(false)

  // Form
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    category: 'Rent',
    customCategory: '',
    expenseBy: '',
    vendor: '',
    description: '',
    amount: 0,
    gst: 0,
    paymentMode: 'Cash',
    billUrl: '',
    status: 'pending',
  })

  // Fetch expenses
  const fetchExpenses = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', page.toString())
      params.set('limit', limit.toString())
      if (filterCategory) params.set('category', filterCategory)
      if (filterStatus) params.set('status', filterStatus)

      const res = await fetch(`/api/expenses?${params.toString()}`)
      if (res.ok) {
        const json = await res.json()
        setExpenses(json.expenses || [])
        setTotal(json.total)
        setTotalExpense(json.totalExpense || 0)
        setTotalGst(json.totalGst || 0)
      }
    } catch (err) {
      console.error('Failed to fetch expenses:', err)
    } finally {
      setLoading(false)
    }
  }, [page, filterCategory, filterStatus])

  // Fetch this month expenses for summary
  const fetchThisMonth = useCallback(async () => {
    try {
      const res = await fetch('/api/expenses?limit=100')
      if (res.ok) {
        const json = await res.json()
        const now = new Date()
        const monthStart = startOfMonth(now)
        const monthEnd = endOfMonth(now)
        const thisMonth = (json.expenses || []).filter((e: ExpenseRecord) =>
          isWithinInterval(parseISO(e.date), { start: monthStart, end: monthEnd })
        )
        setThisMonthExpense(thisMonth.reduce((sum: number, e: ExpenseRecord) => sum + e.totalAmount, 0))
      }
    } catch (err) {
      console.error('Failed to fetch this month expenses:', err)
    }
  }, [])

  useEffect(() => {
    fetchExpenses()
  }, [fetchExpenses])

  useEffect(() => {
    fetchThisMonth()
  }, [fetchThisMonth])

  // Auto calculate total
  const formTotal = formData.amount + formData.gst

  // Open dialog for new expense
  const resetForm = () => {
    setFormData({
      date: format(new Date(), 'yyyy-MM-dd'),
      category: 'Rent',
      customCategory: '',
      expenseBy: '',
      vendor: '',
      description: '',
      amount: 0,
      gst: 0,
      paymentMode: 'Cash',
      billUrl: '',
      status: 'pending',
    })
  }

  const populateForm = (expense: ExpenseRecord) => {
    const isDefaultCategory = categories.includes(expense.category)
    setFormData({
      date: format(parseISO(expense.date), 'yyyy-MM-dd'),
      category: isDefaultCategory ? expense.category : 'Other',
      customCategory: isDefaultCategory ? '' : expense.category,
      expenseBy: expense.approvedBy || '',
      vendor: expense.vendor || '',
      description: expense.description || '',
      amount: expense.amount,
      gst: expense.gst,
      paymentMode: expense.paymentMode || 'Cash',
      billUrl: expense.billUrl || '',
      status: expense.status,
    })
  }

  const handleNewExpense = () => {
    setCurrentExpense(null)
    setDialogMode('add')
    resetForm()
    setDialogOpen(true)
  }

  const handleEditExpense = (expense: ExpenseRecord) => {
    setCurrentExpense(expense)
    setDialogMode('modified')
    populateForm(expense)
    setDialogOpen(true)
  }

  const handleViewExpense = (expense: ExpenseRecord) => {
    setCurrentExpense(expense)
    setDialogMode('view')
    populateForm(expense)
    setDialogOpen(true)
  }

  // ── FEATURE: INDIVIDUAL SINGLE EXPENSE VOUCHER PRINTING ──
  const handlePrintExpense = (expense: ExpenseRecord) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    
    const dateStr = format(parseISO(expense.date), 'dd-MM-yyyy')
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Expense Voucher - ${expense.id.substring(0,6)}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #333; max-width: 650px; margin: auto; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #333; padding-bottom: 12px; margin-bottom: 20px; }
            .header h1 { color: #e11d48; font-size: 22px; margin:0; }
            .header p { margin: 4px 0; font-size: 13px; color: #666; }
            .voucher-title { text-align: center; font-size: 18px; font-weight: bold; text-transform: uppercase; margin: 20px 0; background: #f8f9fa; padding: 8px; border: 1px solid #eee; }
            table { width: 100%; border-collapse: collapse; margin: 25px 0; }
            th, td { border: 1px solid #ccc; padding: 10px; text-align: left; font-size: 14px; }
            th { background: #f5f5f5; }
            .text-right { text-align: right; }
            .sig-space { margin-top: 60px; display: flex; justify-content: space-between; padding: 0 20px; }
            .sig-line { border-top: 1px solid #333; width: 150px; text-align: center; padding-top: 5px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div><h1>Creative Mind</h1><p>Internal Expense Ledger</p></div>
            <div style="text-align:right;"><p><strong>Date:</strong> ${dateStr}</p><p><strong>Status:</strong> ${expense.status.toUpperCase()}</p></div>
          </div>
          
          <div class="voucher-title">Expense Debit Voucher</div>
          
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Vendor / Payee</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${expense.category}</td>
                <td>${expense.vendor || 'N/A'}</td>
                <td>${expense.description || '—'}</td>
              </tr>
            </tbody>
          </table>

          <table style="width: 250px; margin-left: auto; margin-top: 10px;">
            <tr><td>Base Amount:</td><td class="text-right">${formatCurrency(expense.amount)}</td></tr>
            <tr><td>GST Value:</td><td class="text-right">${formatCurrency(expense.gst)}</td></tr>
            <tr style="font-weight:bold; background:#fafafa;"><td>Total Debit:</td><td class="text-right">${formatCurrency(expense.totalAmount)}</td></tr>
          </table>

          <div style="font-size:13px; margin-top:15px; color:#555;">
            <strong>Payment Mode:</strong> ${expense.paymentMode || 'Cash'}
          </div>

          <div class="sig-space">
            <div class="sig-line">Prepared By</div>
            <div class="sig-line">Verified/Approved By</div>
          </div>
          
          <script>window.print();</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  // ── FEATURE: MACRO BULK ENTIRE EXPENSE STATEMENT LEDGER PRINTING ──
  const handlePrintEntireExpenseLedger = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const totalBase = expenses.reduce((sum, e) => sum + (e.amount || 0), 0)
    const totalGstPaid = expenses.reduce((sum, e) => sum + (e.gst || 0), 0)
    const totalGrand = expenses.reduce((sum, e) => sum + (e.totalAmount || 0), 0)

    printWindow.document.write(`
      <html>
        <head>
          <title>Expense Ledger Summary Statement</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #333; max-width: 850px; margin: auto; }
            .header { border-bottom: 2px solid #333; padding-bottom: 12px; margin-bottom: 20px; }
            .header h1 { color: #e11d48; font-size: 24px; margin: 0; }
            .title { text-align: center; font-size: 16px; font-weight: bold; text-transform: uppercase; margin: 25px 0; letter-spacing: 1px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 13px; }
            th { background: #f8f9fa; font-weight: 600; }
            .text-right { text-align: right; }
            .summary-table { width: 300px; margin-left: auto; border: none; }
            .summary-table td { border: none; padding: 5px 10px; }
            .bold { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Creative Mind Child Development Center</h1>
            <p>Generated Statement Summary | Date: ${new Date().toLocaleDateString('en-IN')}</p>
          </div>
          
          <div class="title">Internal Financial Expense Statement Ledger</div>
          
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Vendor</th>
                <th>Description</th>
                <th class="text-right">Base Amount</th>
                <th class="text-right">GST</th>
                <th class="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              ${expenses.map(e => `
                <tr>
                  <td>${new Date(e.date).toLocaleDateString('en-IN')}</td>
                  <td>${e.category}</td>
                  <td>${e.vendor || '—'}</td>
                  <td>${e.description || '—'}</td>
                  <td class="text-right">${formatCurrency(e.amount)}</td>
                  <td class="text-right">${formatCurrency(e.gst)}</td>
                  <td class="text-right"><strong>${formatCurrency(e.totalAmount)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <table class="summary-table">
            <tr><td>Total Base Amount:</td><td class="text-right">${formatCurrency(totalBase)}</td></tr>
            <tr><td>Total GST Paid:</td><td class="text-right">${formatCurrency(totalGstPaid)}</td></tr>
            <tr class="bold" style="font-size: 15px; border-top: 2px solid #333;">
              <td>Grand Total Debit:</td>
              <td class="text-right">${formatCurrency(totalGrand)}</td>
            </tr>
          </table>
          
          <script>window.print();</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  // Handle approve/reject
  const handleStatusUpdateDirect = async (expenseId: string, status: string) => {
    try {
      const res = await fetch('/api/expenses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: expenseId, status }),
      })
      if (res.ok) {
        toast.success(`Expense ${status} successfully`)
        fetchExpenses()
      } else {
        toast.error('Failed to update expense status')
      }
    } catch {
      toast.error('Failed to update expense status')
    }
  }

  const submitConfirmAction = async () => {
    if (!confirmExpense || !confirmAction) return
    setConfirmSubmitting(true)
    const status = confirmAction === 'approve' ? 'approved' : 'rejected'
    try {
      const res = await fetch('/api/expenses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: confirmExpense.id, status }),
      })
      if (res.ok) {
        toast.success(`Expense ${status} successfully`)
        fetchExpenses()
      } else {
        toast.error(`Failed to ${confirmAction} expense`)
      }
    } catch {
      toast.error(`Failed to ${confirmAction} expense`)
    } finally {
      setConfirmSubmitting(false)
      setConfirmOpen(false)
      setConfirmAction(null)
      setConfirmExpense(null)
    }
  }

  // Submit form
  const handleSubmit = async () => {
    if (formData.category === 'Other' && !formData.customCategory.trim()) {
      toast.error('Custom category is required when Category is Other')
      return
    }

    if (formData.amount <= 0) {
      toast.error('Please enter a valid amount')
      return
    }

    setSubmitting(true)
    try {
      const categoryValue = formData.category === 'Other' ? formData.customCategory.trim() : formData.category
      const payload: Record<string, unknown> = {
        date: formData.date,
        category: categoryValue,
        vendor: formData.vendor || null,
        description: formData.description || null,
        amount: formData.amount,
        gst: formData.gst,
        paymentMode: formData.paymentMode,
        billUrl: formData.billUrl || null,
        status: dialogMode === 'modified' ? 'modified' : formData.status,
      }

      if (formData.expenseBy) {
        payload.approvedBy = formData.expenseBy
      }

      if (dialogMode === 'modified' && currentExpense) {
        payload.id = currentExpense.id
      }

      const res = await fetch('/api/expenses', {
        method: dialogMode === 'modified' ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        toast.success(dialogMode === 'modified' ? 'Expense updated successfully' : 'Expense added successfully')
        setDialogOpen(false)
        fetchExpenses()
        fetchThisMonth()
      } else {
        toast.error('Failed to save expense')
      }
    } catch {
      toast.error('Failed to save expense')
    } finally {
      setSubmitting(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  function openConfirmDialog(expense: ExpenseRecord, arg1: string): void {
    throw new Error('Function not implemented.')
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expense Management</h1>
          <p className="text-muted-foreground text-sm">Track and manage center expenses</p>
        </div>
        <Button onClick={handleNewExpense}>
          <Plus className="h-4 w-4 mr-2" />
          Add Expense
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="p-4 gap-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">Total Expenses</p>
              <p className="text-2xl font-bold">{formatCurrency(totalExpense)}</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/40">
              <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </Card>
        <Card className="p-4 gap-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">This Month</p>
              <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{formatCurrency(thisMonthExpense)}</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/40">
              <Receipt className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
        </Card>
        <Card className="p-4 gap-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">GST Paid</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{formatCurrency(totalGst)}</p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/40">
              <IndianRupee className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">Filters:</span>
          </div>
          <Select value={filterCategory} onValueChange={(v) => { setFilterCategory(v === 'all' ? '' : v); setPage(1) }}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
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
              <SelectItem value="modified">Modified</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Expenses Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Expense Records</CardTitle>
          <CardDescription>{total} total expenses</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <Receipt className="h-10 w-10 text-muted-foreground/50" />
              <p className="text-muted-foreground text-sm">No expenses found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="hidden md:table-cell">Custom Category</TableHead>
                      <TableHead className="hidden md:table-cell">Expense By</TableHead>
                      <TableHead className="hidden md:table-cell">Vendor</TableHead>
                      <TableHead className="hidden lg:table-cell">Description</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right hidden sm:table-cell">GST</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="hidden md:table-cell">Mode</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenses.map((expense) => (
                      <TableRow key={expense.id}>
                        <TableCell className="text-sm">{format(parseISO(expense.date), 'dd MMM yyyy')}</TableCell>
                        <TableCell>
                          <Badge className={categoryColors[expense.category] || 'bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-400'}>
                            {categories.includes(expense.category) ? expense.category.replace('_', ' ') : 'Other'}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">
                          {categories.includes(expense.category) ? '-' : expense.category}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">{expense.approvedBy || '-'}</TableCell>
                        <TableCell className="hidden md:table-cell text-sm">{expense.vendor || '-'}</TableCell>
                        <TableCell className="hidden lg:table-cell max-w-[160px] truncate text-sm text-muted-foreground">{expense.description || '-'}</TableCell>
                        <TableCell className="text-right text-sm">{formatCurrency(expense.amount)}</TableCell>
                        <TableCell className="text-right hidden sm:table-cell text-sm">{formatCurrency(expense.gst)}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(expense.totalAmount)}</TableCell>
                        <TableCell className="hidden md:table-cell text-sm">{expense.paymentMode || '-'}</TableCell>
                        <TableCell>{getExpenseStatusBadge(expense.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleViewExpense(expense)} title="View">
                              <Eye className="h-4 w-4" />
                            </Button>
                            
                            {/* 👈 FIXED: Integrated the row-by-row internal print action voucher trigger */}
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-rose-600" onClick={() => handlePrintExpense(expense)} title="Print Voucher">
                              <Printer className="h-4 w-4" />
                            </Button>

                            {(expense.status === 'pending' || expense.status === 'modified') && (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20" onClick={() => openConfirmDialog(expense, 'approve')} title="Approve">
                                  <CheckCircle2 className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20" onClick={() => handleEditExpense(expense)} title="Modified">
                                  <Edit3 className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => openConfirmDialog(expense, 'reject')} title="Reject">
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

      {/* ── FIXED: Standalone General Print Summary Macro Row sitting neatly below the main data block ── */}
      {expenses.length > 0 && (
        <div className="flex justify-end pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrintEntireExpenseLedger}
            className="h-10 text-xs font-bold px-4 gap-2 border-gray-200 hover:bg-gray-50 text-gray-700 bg-white shadow-sm rounded-lg"
          >
            <Printer className="h-4 w-4 text-gray-500" />
            Print Entire Expense Summary Ledger
          </Button>
        </div>
      )}

      {/* Expense Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === 'view' ? 'View Expense' : dialogMode === 'modified' ? 'Edit Expense' : 'Add Expense'}
            </DialogTitle>
            <DialogDescription>
              {dialogMode === 'view'
                ? 'Review expense details'
                : dialogMode === 'modified'
                ? 'Update expense details below'
                : 'Fill in the expense details'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                  disabled={dialogMode === 'view'}
                />
              </div>
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => setFormData((prev) => ({ ...prev, category: v }))}
                  disabled={dialogMode === 'view'}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {formData.category === 'Other' && (
              <div className="space-y-2">
                <Label>Custom Category *</Label>
                <Input
                  value={formData.customCategory}
                  onChange={(e) => setFormData((prev) => ({ ...prev, customCategory: e.target.value }))}
                  placeholder="Enter custom category"
                  disabled={dialogMode === 'view'}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label>Expense By</Label>
              <Select
                value={formData.expenseBy}
                onValueChange={(v) => setFormData((prev) => ({ ...prev, expenseBy: v }))}
                disabled={dialogMode === 'view'}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {expenseByOptions.map((person) => (
                    <SelectItem key={person} value={person}>{person}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Vendor</Label>
              <Input
                value={formData.vendor}
                onChange={(e) => setFormData((prev) => ({ ...prev, vendor: e.target.value }))}
                placeholder="Vendor name"
                disabled={dialogMode === 'view'}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Expense description"
                rows={2}
                disabled={dialogMode === 'view'}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount *</Label>
                <Input
                  type="text"
                  inputMode="decimal"
                  style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }}
                  className="appearance-none"
                  value={formData.amount}
                  onChange={(e) => setFormData((prev) => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                  disabled={dialogMode === 'view'}
                />
              </div>
              <div className="space-y-2">
                <Label>GST</Label>
                <Input
                  type="text"
                  inputMode="decimal"
                  style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }}
                  className="appearance-none"
                  value={formData.gst}
                  onChange={(e) => setFormData((prev) => ({ ...prev, gst: parseFloat(e.target.value) || 0 }))}
                  disabled={dialogMode === 'view'}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Payment Mode</Label>
              <Select
                value={formData.paymentMode}
                onValueChange={(v) => setFormData((prev) => ({ ...prev, paymentMode: v }))}
                disabled={dialogMode === 'view'}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {paymentModes.map((mode) => (
                    <SelectItem key={mode} value={mode}>{mode}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Bill Upload Placeholder */}
            <div className="space-y-2">
              <Label>Bill Upload</Label>
              <div className="border-2 border-dashed rounded-lg p-4 flex flex-col items-center gap-2 cursor-pointer hover:border-primary/50 transition-colors">
                <Upload className="h-6 w-6 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Click to upload bill</p>
                <p className="text-xs text-muted-foreground">PNG, JPG, PDF up to 5MB</p>
              </div>
            </div>

            {/* Total Preview */}
            <div className="rounded-lg border p-3 flex justify-between font-semibold bg-muted/30">
              <span>Total (Amount + GST)</span>
              <span>{formatCurrency(formTotal)}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            {dialogMode !== 'view' && (
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Saving...' : dialogMode === 'modified' ? 'Save Changes' : 'Add Expense'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Approve/Reject Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{confirmAction === 'approve' ? 'Approve Expense' : 'Reject Expense'}</DialogTitle>
            <DialogDescription>
              {confirmAction === 'approve'
                ? 'Are you sure you want to approve this expense?'
                : 'Are you sure you want to reject this expense?'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={confirmSubmitting}>No</Button>
            <Button onClick={submitConfirmAction} disabled={confirmSubmitting}>
              {confirmSubmitting ? 'Saving...' : 'Yes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}