'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import {
  Plus, Search, Wallet, CreditCard, Banknote, Building2, ChevronLeft, ChevronRight,
  Loader2, IndianRupee, CalendarCheck, TrendingUp,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { useAppStore } from '@/store/app-store'
import { authFetch } from '@/lib/api-client'
import { toast } from 'sonner'

interface Patient {
  id: string
  patientId: string
  childName: string
}

interface Invoice {
  id: string
  invoiceNo: string
  totalAmount: number
  balanceDue: number
  patient: { childName: string }
}

interface Payment {
  id: string
  paymentNo: string
  patientId: string
  patient: { childName: string; patientId: string }
  invoiceId?: string
  amount: number
  paymentMode: string
  referenceNo?: string
  date: string
  type: string
  status: string
  notes?: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount)

const modeIcons: Record<string, React.ReactNode> = {
  cash: <Banknote className="size-3.5" />,
  upi: <Wallet className="size-3.5" />,
  card: <CreditCard className="size-3.5" />,
  bank_transfer: <Building2 className="size-3.5" />,
  cheque: <Wallet className="size-3.5" />,
}

const typeColors: Record<string, string> = {
  payment: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  advance: 'bg-blue-100 text-blue-800 border-blue-200',
  refund: 'bg-red-100 text-red-800 border-red-200',
}

export default function PaymentsPage() {
  const { navigate } = useAppStore()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [patients, setPatients] = useState<Patient[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])

  // Summary
  const [totalCollected, setTotalCollected] = useState(0)
  const [todayCollection, setTodayCollection] = useState(0)
  const [monthCollection, setMonthCollection] = useState(0)

  // Filter
  const [filterPatient, setFilterPatient] = useState('')

  // Pagination
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 20

  // Dialog
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [form, setForm] = useState({
    patientId: '',
    amount: '',
    paymentMode: 'cash',
    referenceNo: '',
    type: 'payment',
    notes: '',
    invoiceId: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (filterPatient) params.set('patientId', filterPatient)
      const res = await fetch(`/api/payments?${params}`)
      const data = await res.json()
      setPayments(data.payments || [])
      setTotal(data.total || 0)
      setTotalCollected(data.totalCollected || 0)
      setTodayCollection(data.todayCollection || 0)
      setMonthCollection(data.monthCollection || 0)
    } catch {
      toast.error('Failed to fetch payments')
    } finally {
      setLoading(false)
    }
  }, [page, filterPatient])

  const fetchPatients = useCallback(async () => {
    try {
      const res = await authFetch('/api/patients?limit=1000')
      const data = await res.json()
      setPatients(data.patients || [])
    } catch { /* silent */ }
  }, [])

  const fetchInvoices = useCallback(async () => {
    try {
      const res = await fetch('/api/invoices?limit=1000')
      const data = await res.json()
      setInvoices(data.invoices || [])
    } catch { /* silent */ }
  }, [])

  useEffect(() => { fetchPayments() }, [fetchPayments])
  useEffect(() => { fetchPatients(); fetchInvoices() }, [fetchPatients, fetchInvoices])

  const handleSubmit = async () => {
    if (!form.patientId) { toast.error('Please select a patient'); return }
    if (!form.amount || Number(form.amount) <= 0) { toast.error('Please enter a valid amount'); return }

    setSubmitting(true)
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
          invoiceId: form.invoiceId || undefined,
        }),
      })
      if (!res.ok) throw new Error()
      toast.success('Payment recorded successfully')
      setCreateDialogOpen(false)
      setForm({ patientId: '', amount: '', paymentMode: 'cash', referenceNo: '', type: 'payment', notes: '', invoiceId: '' })
      fetchPayments()
    } catch {
      toast.error('Failed to record payment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this payment?')) return
    try {
      await fetch(`/api/payments?id=${id}`, { method: 'DELETE' })
      toast.success('Payment deleted')
      fetchPayments()
    } catch {
      toast.error('Failed to delete payment')
    }
  }

  const totalPages = Math.ceil(total / limit)

  // Filter invoices by selected patient for linking
  const filteredInvoices = form.patientId
    ? invoices.filter(inv => inv.patientId === form.patientId && inv.balanceDue > 0)
    : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
          <p className="text-muted-foreground text-sm">Track all payments, advances, and refunds</p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} className="gap-2">
          <Plus className="size-4" /> Record Payment
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
                <IndianRupee className="size-5 text-emerald-700" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Collected</p>
                <p className="text-xl font-bold">{formatCurrency(totalCollected)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100">
                <CalendarCheck className="size-5 text-teal-700" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Today&apos;s Collection</p>
                <p className="text-xl font-bold">{formatCurrency(todayCollection)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100">
                <TrendingUp className="size-5 text-orange-700" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">This Month</p>
                <p className="text-xl font-bold">{formatCurrency(monthCollection)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Select value={filterPatient} onValueChange={(v) => { setFilterPatient(v === 'all' ? '' : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-72">
                <SelectValue placeholder="Filter by Patient" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Patients</SelectItem>
                {patients.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.childName} ({p.patientId})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Payment Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payment No</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead className="hidden sm:table-cell">Mode</TableHead>
                  <TableHead className="hidden md:table-cell">Date</TableHead>
                  <TableHead className="hidden lg:table-cell">Type</TableHead>
                  <TableHead className="hidden lg:table-cell">Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Reference</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={9}><Skeleton className="h-10 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                      <Wallet className="size-10 mx-auto mb-2 opacity-40" />
                      <p>No payments found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">{payment.paymentNo}</TableCell>
                      <TableCell>
                        <div>
                          <span className="font-medium">{payment.patient?.childName || 'N/A'}</span>
                          <span className="text-xs text-muted-foreground ml-1">({payment.patient?.patientId || ''})</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">{formatCurrency(payment.amount)}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <div className="flex items-center gap-1.5 capitalize">
                          {modeIcons[payment.paymentMode]}
                          <span className="text-xs">{payment.paymentMode.replace('_', ' ')}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{format(new Date(payment.date), 'dd MMM yyyy')}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <Badge variant="outline" className={typeColors[payment.type] || ''}>
                          {payment.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <Badge variant="outline" className={
                          payment.status === 'completed' ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : payment.status === 'failed' ? 'bg-red-100 text-red-800 border-red-200'
                          : 'bg-gray-100 text-gray-800 border-gray-200'
                        }>
                          {payment.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                        {payment.referenceNo || '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => handleDelete(payment.id)}>
                          <span className="sr-only">Delete</span>
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                        </Button>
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

      {/* Record Payment Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>Enter payment details for a patient</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Patient *</Label>
              <Select value={form.patientId} onValueChange={v => setForm({ ...form, patientId: v, invoiceId: '' })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.childName} ({p.patientId})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {filteredInvoices.length > 0 && (
              <div className="space-y-2">
                <Label>Link to Invoice (Optional)</Label>
                <Select value={form.invoiceId} onValueChange={v => {
                  const inv = filteredInvoices.find(i => i.id === v)
                  setForm({ ...form, invoiceId: v, amount: inv ? String(inv.balanceDue) : form.amount })
                }}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select invoice to link" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {filteredInvoices.map(inv => (
                      <SelectItem key={inv.id} value={inv.id}>
                        {inv.invoiceNo} - Balance: {formatCurrency(inv.balanceDue)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount (₹) *</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="Enter amount"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="payment">Payment</SelectItem>
                    <SelectItem value="advance">Advance</SelectItem>
                    <SelectItem value="refund">Refund</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Mode *</Label>
                <Select value={form.paymentMode} onValueChange={v => setForm({ ...form, paymentMode: v })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Reference No</Label>
                <Input
                  placeholder="Reference number"
                  value={form.referenceNo}
                  onChange={(e) => setForm({ ...form, referenceNo: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                placeholder="Additional notes..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting} className="gap-2">
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <Wallet className="size-4" />}
              {submitting ? 'Saving...' : 'Record Payment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
