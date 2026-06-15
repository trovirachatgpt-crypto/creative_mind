'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import {
  Plus, Search, Filter, FileText, Printer, Eye, Trash2,
  ChevronLeft, ChevronRight, Loader2, X,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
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

// Types
interface Patient {
  id: string
  patientId: string
  childName: string
  mobile: string
}

interface InvoiceItem {
  id?: string
  description: string
  quantity: number
  rate: number
  amount: number
}

interface Invoice {
  id: string
  invoiceNo: string
  patientId: string
  patient: { childName: string; patientId: string }
  date: string
  type: string
  subtotal: number
  discount: number
  gstApplicable: boolean
  cgst: number
  sgst: number
  gstNumber?: string
  totalAmount: number
  amountPaid: number
  balanceDue: number
  paymentMode?: string
  status: string
  notes?: string
  invoiceItems?: InvoiceItem[]
}

const statusColors: Record<string, string> = {
  pending: 'bg-orange-100 text-orange-800 border-orange-200',
  paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  partially_paid: 'bg-blue-100 text-blue-800 border-blue-200',
  overdue: 'bg-red-100 text-red-800 border-red-200',
}

const typeLabels: Record<string, string> = {
  invoice: 'Invoice',
  receipt: 'Receipt',
  advance_receipt: 'Advance Receipt',
  final_receipt: 'Final Receipt',
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount)

export default function BillingPage() {
  const { setSelectedInvoice, navigate } = useAppStore()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [patients, setPatients] = useState<Patient[]>([])

  // Filters
  const [filterPatient, setFilterPatient] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')

  // Pagination
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 20

  // Dialogs
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [selectedInvoice, setSelectedInvoiceState] = useState<Invoice | null>(null)

  // Create invoice form
  const [form, setForm] = useState({
    patientId: '',
    type: 'invoice',
    items: [{ description: '', quantity: 1, rate: 0, amount: 0 }] as InvoiceItem[],
    discount: 0,
    gstApplicable: false,
    gstNumber: '',
    cgstPercent: 9,
    sgstPercent: 9,
    amountPaid: 0,
    paymentMode: 'cash',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const fetchInvoices = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (filterPatient) params.set('patientId', filterPatient)
      if (filterStatus) params.set('status', filterStatus)
      if (filterType) params.set('type', filterType)
      const res = await fetch(`/api/invoices?${params}`)
      const data = await res.json()
      setInvoices(data.invoices || [])
      setTotal(data.total || 0)
    } catch {
      toast.error('Failed to fetch invoices')
    } finally {
      setLoading(false)
    }
  }, [page, filterPatient, filterStatus, filterType])

  const fetchPatients = useCallback(async () => {
    try {
      const res = await authFetch('/api/patients?limit=1000')
      const data = await res.json()
      setPatients(data.patients || [])
    } catch { /* silent */ }
  }, [])

  useEffect(() => { fetchInvoices() }, [fetchInvoices])
  useEffect(() => { fetchPatients() }, [fetchPatients])

  // Invoice form helpers
  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const items = [...form.items]
    items[index] = { ...items[index], [field]: value }
    if (field === 'quantity' || field === 'rate') {
      items[index].amount = Number(items[index].quantity) * Number(items[index].rate)
    }
    setForm({ ...form, items })
  }

  const addItem = () => {
    setForm({
      ...form,
      items: [...form.items, { description: '', quantity: 1, rate: 0, amount: 0 }],
    })
  }

  const removeItem = (index: number) => {
    if (form.items.length <= 1) return
    setForm({ ...form, items: form.items.filter((_, i) => i !== index) })
  }

  const subtotal = form.items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  const cgstAmount = form.gstApplicable ? (subtotal - Number(form.discount)) * (form.cgstPercent / 100) : 0
  const sgstAmount = form.gstApplicable ? (subtotal - Number(form.discount)) * (form.sgstPercent / 100) : 0
  const totalAmount = subtotal - Number(form.discount) + cgstAmount + sgstAmount
  const balanceDue = totalAmount - Number(form.amountPaid)

  const handleSubmit = async () => {
    if (!form.patientId) { toast.error('Please select a patient'); return }
    if (form.items.every(i => !i.description.trim())) { toast.error('Add at least one line item'); return }

    setSubmitting(true)
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          discount: Number(form.discount),
          subtotal,
          cgst: cgstAmount,
          sgst: sgstAmount,
          totalAmount,
          amountPaid: Number(form.amountPaid),
          balanceDue,
        }),
      })
      if (!res.ok) throw new Error()
      toast.success('Invoice created successfully')
      setCreateDialogOpen(false)
      setForm({
        patientId: '', type: 'invoice', items: [{ description: '', quantity: 1, rate: 0, amount: 0 }],
        discount: 0, gstApplicable: false, gstNumber: '', cgstPercent: 9, sgstPercent: 9,
        amountPaid: 0, paymentMode: 'cash', notes: '',
      })
      fetchInvoices()
    } catch {
      toast.error('Failed to create invoice')
    } finally {
      setSubmitting(false)
    }
  }

  const handleViewInvoice = (invoice: Invoice) => {
    setSelectedInvoiceState(invoice)
    setSelectedInvoice(invoice.id)
    setViewDialogOpen(true)
  }

  const handlePrintInvoice = (invoice: Invoice) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    const patient = patients.find(p => p.id === invoice.patientId)
    const dateStr = format(new Date(invoice.date), 'dd-MM-yyyy')
    printWindow.document.write(`
      <html><head><title>Invoice ${invoice.invoiceNo}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: auto; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #333; padding-bottom: 16px; margin-bottom: 24px; }
        .header h1 { color: #0f766e; font-size: 24px; }
        .header .info p { margin: 4px 0; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 14px; }
        th { background: #f8f9fa; font-weight: 600; }
        .totals { text-align: right; }
        .totals td { border: none; padding: 4px 10px; }
        .grand-total { font-size: 18px; font-weight: 700; border-top: 2px solid #333; padding-top: 12px !important; }
        @media print { body { padding: 20px; } }
      </style></head><body>
      <div class="header">
        <div><h1>Creative Mind</h1><p>Child Development Center</p></div>
        <div class="info">
          <p><strong>Invoice No:</strong> ${invoice.invoiceNo}</p>
          <p><strong>Date:</strong> ${dateStr}</p>
          <p><strong>Type:</strong> ${typeLabels[invoice.type] || invoice.type}</p>
        </div>
      </div>
      <p><strong>Patient:</strong> ${invoice.patient?.childName || 'N/A'} (${invoice.patient?.patientId || ''})</p>
      <table>
        <thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
        <tbody>
          ${(invoice.invoiceItems || []).map((item, i) => `<tr><td>${i + 1}</td><td>${item.description}</td><td>${item.quantity}</td><td>${formatCurrency(item.rate)}</td><td>${formatCurrency(item.amount)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div class="totals">
        <table style="width:300px;margin-left:auto;">
          <tr><td>Subtotal:</td><td>${formatCurrency(invoice.subtotal)}</td></tr>
          ${invoice.discount > 0 ? `<tr><td>Discount:</td><td>-${formatCurrency(invoice.discount)}</td></tr>` : ''}
          ${invoice.gstApplicable ? `<tr><td>CGST (${form.gstApplicable ? form.cgstPercent : 9}%):</td><td>${formatCurrency(invoice.cgst)}</td></tr><tr><td>SGST (${form.gstApplicable ? form.sgstPercent : 9}%):</td><td>${formatCurrency(invoice.sgst)}</td></tr>` : ''}
          <tr class="grand-total"><td>Total:</td><td>${formatCurrency(invoice.totalAmount)}</td></tr>
          <tr><td>Paid:</td><td>${formatCurrency(invoice.amountPaid)}</td></tr>
          <tr><td>Balance:</td><td><strong>${formatCurrency(invoice.balanceDue)}</strong></td></tr>
        </table>
      </div>
      ${invoice.notes ? `<p style="margin-top:24px;"><strong>Notes:</strong> ${invoice.notes}</p>` : ''}
      <p style="margin-top:40px;text-align:center;color:#888;font-size:12px;">Thank you for choosing Creative Mind Child Development Center</p>
      <script>window.print();</script>
      </body></html>
    `)
    printWindow.document.close()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return
    try {
      await fetch(`/api/invoices?id=${id}`, { method: 'DELETE' })
      toast.success('Invoice deleted')
      fetchInvoices()
    } catch {
      toast.error('Failed to delete invoice')
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Billing & Invoices</h1>
          <p className="text-muted-foreground text-sm">Manage invoices, receipts, and billing records</p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} className="gap-2">
          <Plus className="size-4" /> Create Invoice
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Select value={filterPatient} onValueChange={(v) => { setFilterPatient(v === 'all' ? '' : v); setPage(1) }}>
                <SelectTrigger className="w-full pl-9">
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
            <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v === 'all' ? '' : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="partially_paid">Partially Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterType} onValueChange={(v) => { setFilterType(v === 'all' ? '' : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="invoice">Invoice</SelectItem>
                <SelectItem value="receipt">Receipt</SelectItem>
                <SelectItem value="advance_receipt">Advance Receipt</SelectItem>
                <SelectItem value="final_receipt">Final Receipt</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Invoice Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice No</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead className="hidden md:table-cell">Date</TableHead>
                  <TableHead className="hidden sm:table-cell">Amount</TableHead>
                  <TableHead className="hidden lg:table-cell">GST</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={8}><Skeleton className="h-10 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : invoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                      <FileText className="size-10 mx-auto mb-2 opacity-40" />
                      <p>No invoices found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((invoice) => (
                    <TableRow key={invoice.id} className="cursor-pointer hover:bg-muted/50" onClick={() => handleViewInvoice(invoice)}>
                      <TableCell className="font-medium">{invoice.invoiceNo}</TableCell>
                      <TableCell>
                        <div>
                          <span className="font-medium">{invoice.patient?.childName || 'N/A'}</span>
                          <span className="text-xs text-muted-foreground ml-1">({invoice.patient?.patientId || ''})</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{format(new Date(invoice.date), 'dd MMM yyyy')}</TableCell>
                      <TableCell className="hidden sm:table-cell">{formatCurrency(invoice.subtotal)}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {invoice.gstApplicable ? formatCurrency(invoice.cgst + invoice.sgst) : '-'}
                      </TableCell>
                      <TableCell className="font-semibold">{formatCurrency(invoice.totalAmount)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusColors[invoice.status] || ''}>
                          {invoice.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="size-8" onClick={() => handleViewInvoice(invoice)} title="View">
                            <Eye className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="size-8" onClick={() => handlePrintInvoice(invoice)} title="Print">
                            <Printer className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => handleDelete(invoice.id)} title="Delete">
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

      {/* Create Invoice Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Invoice</DialogTitle>
            <DialogDescription>Add patient details, line items, and payment information</DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Patient & Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Patient *</Label>
                <Select value={form.patientId} onValueChange={v => setForm({ ...form, patientId: v })}>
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
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="invoice">Invoice</SelectItem>
                    <SelectItem value="receipt">Receipt</SelectItem>
                    <SelectItem value="advance_receipt">Advance Receipt</SelectItem>
                    <SelectItem value="final_receipt">Final Receipt</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            {/* Line Items */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Line Items</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem} className="gap-1">
                  <Plus className="size-3.5" /> Add Item
                </Button>
              </div>
              <div className="space-y-2">
                {form.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-12 sm:col-span-4">
                      {index === 0 && <Label className="text-xs">Description</Label>}
                      <Input
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) => updateItem(index, 'description', e.target.value)}
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      {index === 0 && <Label className="text-xs">Qty</Label>}
                      <Input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      {index === 0 && <Label className="text-xs">Rate (₹)</Label>}
                      <Input
                        type="number"
                        min={0}
                        value={item.rate}
                        onChange={(e) => updateItem(index, 'rate', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-3">
                      {index === 0 && <Label className="text-xs">Amount</Label>}
                      <div className="flex items-center gap-1">
                        <Input value={formatCurrency(item.amount)} readOnly className="bg-muted" />
                        {form.items.length > 1 && (
                          <Button variant="ghost" size="icon" className="size-9 shrink-0 text-destructive" onClick={() => removeItem(index)}>
                            <X className="size-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            {/* Totals */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 items-end">
                <div className="space-y-2">
                  <Label>Discount (₹)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Subtotal</Label>
                  <div className="h-9 px-3 rounded-md border flex items-center font-medium">
                    {formatCurrency(subtotal)}
                  </div>
                </div>
              </div>

              {/* GST Section */}
              <div className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="font-semibold">Apply GST</Label>
                  <Switch
                    checked={form.gstApplicable}
                    onCheckedChange={(v) => setForm({ ...form, gstApplicable: v })}
                  />
                </div>
                {form.gstApplicable && (
                  <>
                    <div className="space-y-2">
                      <Label>GST Number</Label>
                      <Input
                        placeholder="Enter GST Number"
                        value={form.gstNumber}
                        onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label>CGST %</Label>
                        <Input
                          type="number"
                          min={0}
                          value={form.cgstPercent}
                          onChange={(e) => setForm({ ...form, cgstPercent: parseFloat(e.target.value) || 0 })}
                        />
                        <p className="text-xs text-muted-foreground">CGST: {formatCurrency(cgstAmount)}</p>
                      </div>
                      <div className="space-y-2">
                        <Label>SGST %</Label>
                        <Input
                          type="number"
                          min={0}
                          value={form.sgstPercent}
                          onChange={(e) => setForm({ ...form, sgstPercent: parseFloat(e.target.value) || 0 })}
                        />
                        <p className="text-xs text-muted-foreground">SGST: {formatCurrency(sgstAmount)}</p>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Grand Total & Payment */}
              <div className="rounded-lg bg-muted/50 p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold">Total Amount</span>
                  <span className="text-xl font-bold">{formatCurrency(totalAmount)}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Amount Paid (₹)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={form.amountPaid}
                      onChange={(e) => setForm({ ...form, amountPaid: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Mode</Label>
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
                </div>
                <div className="flex justify-between items-center pt-2 border-t">
                  <span className="font-medium">Balance Due</span>
                  <span className={`text-lg font-bold ${balanceDue > 0 ? 'text-destructive' : 'text-emerald-600'}`}>
                    {formatCurrency(balanceDue)}
                  </span>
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
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting} className="gap-2">
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
              {submitting ? 'Creating...' : 'Create Invoice'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Invoice Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
            <DialogDescription>{selectedInvoice?.invoiceNo}</DialogDescription>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Patient</p>
                  <p className="font-medium">{selectedInvoice.patient?.childName} ({selectedInvoice.patient?.patientId})</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">{format(new Date(selectedInvoice.date), 'dd MMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Type</p>
                  <Badge variant="outline">{typeLabels[selectedInvoice.type] || selectedInvoice.type}</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant="outline" className={statusColors[selectedInvoice.status]}>{selectedInvoice.status.replace('_', ' ')}</Badge>
                </div>
              </div>

              <Separator />

              {/* Items table */}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Rate</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(selectedInvoice.invoiceItems || []).map((item, i) => (
                    <TableRow key={i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>{item.description}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.rate)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(item.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Separator />

              <div className="space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(selectedInvoice.subtotal)}</span></div>
                {selectedInvoice.discount > 0 && (
                  <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{formatCurrency(selectedInvoice.discount)}</span></div>
                )}
                {selectedInvoice.gstApplicable && (
                  <>
                    <div className="flex justify-between"><span className="text-muted-foreground">CGST</span><span>{formatCurrency(selectedInvoice.cgst)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">SGST</span><span>{formatCurrency(selectedInvoice.sgst)}</span></div>
                  </>
                )}
                <Separator />
                <div className="flex justify-between text-base font-bold"><span>Total</span><span>{formatCurrency(selectedInvoice.totalAmount)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Paid</span><span>{formatCurrency(selectedInvoice.amountPaid)}</span></div>
                <div className="flex justify-between font-semibold">
                  <span>Balance Due</span>
                  <span className={selectedInvoice.balanceDue > 0 ? 'text-destructive' : 'text-emerald-600'}>
                    {formatCurrency(selectedInvoice.balanceDue)}
                  </span>
                </div>
              </div>

              {selectedInvoice.paymentMode && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Payment Mode:</span>{' '}
                  <span className="capitalize">{selectedInvoice.paymentMode.replace('_', ' ')}</span>
                </div>
              )}

              {selectedInvoice.notes && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Notes:</span> {selectedInvoice.notes}
                </div>
              )}

              <DialogFooter className="mt-4">
                <Button variant="outline" onClick={() => handlePrintInvoice(selectedInvoice)} className="gap-2">
                  <Printer className="size-4" /> Print
                </Button>
                <Button onClick={() => { setViewDialogOpen(false) }}>Close</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
