'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { format, getDaysInMonth, startOfMonth, endOfMonth, isToday, isSunday, isSameDay } from 'date-fns'
import {
  ChevronLeft, ChevronRight, ChevronDown, CalendarDays, Check, X as XIcon, Clock,
  Users, Loader2, CheckCircle2, XCircle, AlertCircle, Coffee,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { useAppStore } from '@/store/app-store'
import { authFetch } from '@/lib/api-client'
import { toast } from 'sonner'

interface Employee {
  id: string
  employeeId: string
  name: string
  designation?: string
  department?: string
  status: string
}

interface AttendanceRecord {
  id: string
  employeeId: string
  employee?: { name: string; employeeId: string; designation: string }
  date: string
  status: string
  checkIn?: string
  checkOut?: string
  workingHours?: number
  overtime?: number
  notes?: string
}

interface AttendanceMap {
  [key: string]: string // key: "employeeId-date" -> status
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; short: string }> = {
  present: { label: 'Present', color: 'text-emerald-700', bg: 'bg-emerald-100 border-emerald-200', short: 'P' },
  absent: { label: 'Absent', color: 'text-red-700', bg: 'bg-red-100 border-red-200', short: 'A' },
  half_day: { label: 'Half Day', color: 'text-yellow-700', bg: 'bg-yellow-100 border-yellow-200', short: 'HD' },
  leave: { label: 'Leave', color: 'text-blue-700', bg: 'bg-blue-100 border-blue-200', short: 'L' },
  holiday: { label: 'Holiday', color: 'text-gray-500', bg: 'bg-gray-100 border-gray-200', short: 'H' },
}

const SUMMARY_COLORS: Record<string, string> = {
  present: 'text-emerald-600',
  absent: 'text-red-600',
  half_day: 'text-yellow-600',
  leave: 'text-blue-600',
  holiday: 'text-gray-500',
}

export default function AttendancePage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [employees, setEmployees] = useState<Employee[]>([])
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [attendanceMap, setAttendanceMap] = useState<AttendanceMap>({})

  // Mark attendance dialog
  const [markDialogOpen, setMarkDialogOpen] = useState(false)
  const [markEmployee, setMarkEmployee] = useState<Employee | null>(null)
  const [markDate, setMarkDate] = useState<string>('')
  const [markStatus, setMarkStatus] = useState('present')

  // Report dialog
  const [reportDialogOpen, setReportDialogOpen] = useState(false)
  const [reportMode, setReportMode] = useState<'monthly' | 'yearly'>('monthly')
  const [reportEmployeeId, setReportEmployeeId] = useState('all')
  const [reportExportType, setReportExportType] = useState<'pdf' | 'excel'>('pdf')
  const [reportYear, setReportYear] = useState(new Date().getFullYear())
  const [reportGenerating, setReportGenerating] = useState(false)

  // Summary stats
  const [summary, setSummary] = useState({ present: 0, absent: 0, halfDay: 0, leave: 0 })

  const month = currentDate.getMonth() + 1
  const year = currentDate.getFullYear()
  const daysInMonth = getDaysInMonth(currentDate)

  // Generate days array
  const days = useMemo(() => {
    const result = []
    for (let d = 1; d <= daysInMonth; d++) {
      result.push(new Date(year, currentDate.getMonth(), d))
    }
    return result
  }, [year, currentDate.getMonth(), daysInMonth])

  // Sundays set for quick reference
  const sundays = useMemo(() => {
    const s = new Set<number>()
    days.forEach(d => { if (isSunday(d)) s.add(d.getDate()) })
    return s
  }, [days])

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await fetch(`/api/employees?limit=1000&status=active`)
      const data = await res.json()
      setEmployees(data.employees || [])
    } catch { /* silent */ }
  }, [])

  const fetchAttendance = useCallback(async () => {
    setLoading(true)
    try {
      const res = await authFetch(`/api/attendance?month=${month}&year=${year}`)
      const data = await res.json()
      setRecords(data.records || [])
      setSummary({
        present: data.summary?.present || 0,
        absent: data.summary?.absent || 0,
        halfDay: data.summary?.halfDay || 0,
        leave: data.summary?.leave || 0,
      })

      // Build map
      const map: AttendanceMap = {}
      data.records?.forEach((r: AttendanceRecord) => {
        const dateStr = format(new Date(r.date), 'yyyy-MM-dd')
        map[`${r.employeeId}-${dateStr}`] = r.status
      })
      setAttendanceMap(map)
    } catch {
      toast.error('Failed to fetch attendance')
    } finally {
      setLoading(false)
    }
  }, [month, year])

  useEffect(() => { fetchEmployees() }, [fetchEmployees])
  useEffect(() => { fetchAttendance() }, [fetchAttendance])

  const getStatusForCell = (employeeId: string, day: number) => {
    const dateStr = format(new Date(year, currentDate.getMonth(), day), 'yyyy-MM-dd')
    return attendanceMap[`${employeeId}-${dateStr}`] || ''
  }

  const handleCellClick = (employee: Employee, day: number) => {
    const dateStr = format(new Date(year, currentDate.getMonth(), day), 'yyyy-MM-dd')
    setMarkEmployee(employee)
    setMarkDate(dateStr)
    const current = getStatusForCell(employee.id, day)
    setMarkStatus(current || 'present')
    setMarkDialogOpen(true)
  }

  const handleMarkAttendance = async () => {
    if (!markEmployee || !markDate) return

    setSaving(true)
    try {
      const res = await authFetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: markEmployee.id,
          date: markDate,
          status: markStatus,
        }),
      })
      if (!res.ok) throw new Error()

      // Update local map
      setAttendanceMap(prev => ({
        ...prev,
        [`${markEmployee!.id}-${markDate}`]: markStatus,
      }))

      toast.success(`Attendance marked as ${STATUS_CONFIG[markStatus]?.label || markStatus}`)
      setMarkDialogOpen(false)
      fetchAttendance() // Refresh summary
    } catch {
      toast.error('Failed to mark attendance')
    } finally {
      setSaving(false)
    }
  }

  const getEmployeeSummary = (employee: Employee) => {
    let present = 0, absent = 0, halfDay = 0, leave = 0
    days.forEach(d => {
      const status = getStatusForCell(employee.id, d.getDate())
      if (status === 'present') present++
      else if (status === 'absent') absent++
      else if (status === 'half_day') halfDay++
      else if (status === 'leave') leave++
    })
    return { present, absent, halfDay, leave }
  }

  const workingDaysInMonth = (monthNumber: number, yearNumber: number) => {
    const totalDays = new Date(yearNumber, monthNumber, 0).getDate()
    let count = 0
    for (let day = 1; day <= totalDays; day += 1) {
      if (new Date(yearNumber, monthNumber - 1, day).getDay() !== 0) {
        count += 1
      }
    }
    return count
  }

  const reportEmployees = useMemo(() => {
    if (reportEmployeeId === 'all') return employees
    return employees.filter((emp) => emp.id === reportEmployeeId)
  }, [employees, reportEmployeeId])

  const reportEmployeeName = useMemo(() => {
    if (reportEmployeeId === 'all') return 'All Employees'
    return employees.find((emp) => emp.id === reportEmployeeId)?.name || 'Employee'
  }, [employees, reportEmployeeId])

  const reportEmployeeDetails = useMemo(() => {
    if (reportEmployeeId === 'all') return null
    return employees.find((emp) => emp.id === reportEmployeeId) || null
  }, [employees, reportEmployeeId])

  const fetchAttendanceForReport = async ({ employeeId, month, year }: { employeeId?: string; month?: number; year: number }) => {
    const params = new URLSearchParams({ year: String(year) })
    if (month) params.set('month', String(month))
    if (employeeId && employeeId !== 'all') params.set('employeeId', employeeId)
    const res = await authFetch(`/api/attendance?${params.toString()}`)
    return res.json()
  }

  const getStatusShort = (status: string) => {
    if (!status) return ''
    return STATUS_CONFIG[status]?.short || status.slice(0, 2).toUpperCase()
  }

  const generateMonthlyReport = async (data: { records: AttendanceRecord[] }) => {
    const monthNumber = month
    const yearNumber = year
    const workingDays = workingDaysInMonth(monthNumber, yearNumber)
    const rows = reportEmployees.map((emp) => {
      const employeeRecords = data.records.filter((record) => record.employeeId === emp.id)
      const statusByDay = Object.fromEntries(employeeRecords.map((record) => [format(new Date(record.date), 'd'), record.status]))
      const counts = { present: 0, absent: 0, half_day: 0, leave: 0, holiday: 0 }
      for (let d = 1; d <= daysInMonth; d += 1) {
        const status = statusByDay[String(d)]
        if (status) {
          counts[status as keyof typeof counts] += 1
        }
      }
      const attendancePercent = workingDays > 0 ? ((counts.present + counts.half_day * 0.5) / workingDays) * 100 : 0
      return {
        name: emp.name,
        employeeId: emp.employeeId,
        designation: emp.designation || '',
        department: emp.department || '',
        month: format(currentDate, 'MMMM yyyy'),
        present: counts.present,
        absent: counts.absent,
        halfDay: counts.half_day,
        leave: counts.leave,
        holidays: counts.holiday,
        attendancePercentage: attendancePercent.toFixed(2),
        ...Object.fromEntries(Array.from({ length: daysInMonth }, (_, idx) => {
          const day = idx + 1
          return [`day${day}`, getStatusShort(statusByDay[String(day)] || '')]
        })),
      }
    })
    return { rows, workingDays }
  }

  const generateYearlyReport = async (data: { records: AttendanceRecord[] }) => {
    const yearNumber = reportYear
    const monthSummaries = Array.from({ length: 12 }, (_, idx) => {
      const monthNumber = idx + 1
      const monthRecords = data.records.filter((record) => new Date(record.date).getMonth() + 1 === monthNumber)
      const counts = { present: 0, absent: 0, half_day: 0, leave: 0, holiday: 0 }
      monthRecords.forEach((record) => {
        const status = record.status as keyof typeof counts
        if (counts[status] !== undefined) counts[status] += 1
      })
      const workingDays = workingDaysInMonth(monthNumber, yearNumber) * reportEmployees.length
      const attendancePercent = workingDays > 0 ? ((counts.present + counts.half_day * 0.5) / workingDays) * 100 : 0
      return {
        month: format(new Date(yearNumber, monthNumber - 1, 1), 'MMMM'),
        present: counts.present,
        absent: counts.absent,
        halfDay: counts.half_day,
        leave: counts.leave,
        holidays: counts.holiday,
        attendancePercentage: attendancePercent.toFixed(2),
      }
    })
    const totals = monthSummaries.reduce((acc, item) => {
      acc.present += item.present
      acc.absent += item.absent
      acc.halfDay += item.halfDay
      acc.leave += item.leave
      acc.holidays += item.holidays
      return acc
    }, { present: 0, absent: 0, halfDay: 0, leave: 0, holidays: 0 })
    const totalWorkingDays = reportEmployees.length * Array.from({ length: 12 }).reduce((acc, _, idx) => acc + workingDaysInMonth(idx + 1, yearNumber), 0)
    const overallPercent = totalWorkingDays > 0 ? ((totals.present + totals.halfDay * 0.5) / totalWorkingDays) * 100 : 0
    return { monthSummaries, totals, overallPercent: overallPercent.toFixed(2) }
  }

  const exportReport = async () => {
    setReportGenerating(true)
    try {
      const response = await fetchAttendanceForReport({ employeeId: reportEmployeeId, year: reportMode === 'yearly' ? reportYear : year, month: reportMode === 'monthly' ? month : undefined })
      if (!response.records) throw new Error('No attendance records')
      if (reportMode === 'monthly') {
        const reportData = await generateMonthlyReport(response)
        if (reportExportType === 'pdf') {
          const jsPDF = (await import('jspdf')).default
          const autoTable = (await import('jspdf-autotable')).default
          const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
          const title = `${reportMode === 'monthly' ? 'Monthly' : 'Yearly'} Attendance Report`
          doc.setFontSize(14)
          doc.text(title, 40, 40)
          doc.setFontSize(10)
          doc.text(`Period: ${format(currentDate, 'MMMM yyyy')}`, 40, 60)
          doc.text(`Employee: ${reportEmployeeName}`, 40, 75)
          const head = [
            'Name', 'Employee ID', 'Designation', 'Department', 'Month', 'Present', 'Absent', 'Half Day', 'Leave', 'Holidays', 'Attendance %',
            ...Array.from({ length: daysInMonth }, (_, idx) => String(idx + 1)),
          ]
          const body = reportData.rows.map((row) => [
            row.name, row.employeeId, row.designation, row.department, row.month, row.present, row.absent, row.halfDay, row.leave, row.holidays, row.attendancePercentage,
            ...Array.from({ length: daysInMonth }, (_, idx) => row[`day${idx + 1}`] || ''),
          ])
          autoTable(doc, { head: [head], body, startY: 90, styles: { fontSize: 8 } })
          doc.save(`Attendance_Report_${format(currentDate, 'MMMM_yyyy')}.pdf`)
        } else {
          const XLSX = await import('xlsx')
          const headers = ['Name', 'Employee ID', 'Designation', 'Department', 'Month', 'Present', 'Absent', 'Half Day', 'Leave', 'Holidays', 'Attendance %', ...Array.from({ length: daysInMonth }, (_, idx) => `Day ${idx + 1}`)]
          const wsData = [headers, ...reportData.rows.map((row) => [
            row.name, row.employeeId, row.designation, row.department, row.month, row.present, row.absent, row.halfDay, row.leave, row.holidays, row.attendancePercentage,
            ...Array.from({ length: daysInMonth }, (_, idx) => row[`day${idx + 1}`] || ''),
          ])]
          const ws = XLSX.utils.aoa_to_sheet(wsData)
          const wb = XLSX.utils.book_new()
          XLSX.utils.book_append_sheet(wb, ws, 'Monthly Report')
          XLSX.writeFile(wb, `Attendance_Report_${format(currentDate, 'MMMM_yyyy')}.xlsx`)
        }
      } else {
        const reportData = await generateYearlyReport(response)
        if (reportExportType === 'pdf') {
          const jsPDF = (await import('jspdf')).default
          const autoTable = (await import('jspdf-autotable')).default
          const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
          doc.setFontSize(14)
          doc.text('Yearly Attendance Report', 40, 40)
          doc.setFontSize(10)
          doc.text(`Year: ${reportYear}`, 40, 60)
          doc.text(`Employee: ${reportEmployeeName}`, 40, 75)
          const head = ['Month', 'Present', 'Absent', 'Half Day', 'Leave', 'Holidays', 'Attendance %']
          const body = reportData.monthSummaries.map((row) => [row.month, row.present, row.absent, row.halfDay, row.leave, row.holidays, row.attendancePercentage])
          body.push(['Total', reportData.totals.present, reportData.totals.absent, reportData.totals.halfDay, reportData.totals.leave, reportData.totals.holidays, reportData.overallPercent])
          autoTable(doc, { head: [head], body, startY: 90, styles: { fontSize: 10 } })
          doc.save(`Attendance_Yearly_Report_${reportYear}.pdf`)
        } else {
          const XLSX = await import('xlsx')
          const headers = ['Month', 'Present', 'Absent', 'Half Day', 'Leave', 'Holidays', 'Attendance %']
          const wsData = [headers, ...reportData.monthSummaries.map((row) => [row.month, row.present, row.absent, row.halfDay, row.leave, row.holidays, row.attendancePercentage]), ['Total', reportData.totals.present, reportData.totals.absent, reportData.totals.halfDay, reportData.totals.leave, reportData.totals.holidays, reportData.overallPercent]]
          const ws = XLSX.utils.aoa_to_sheet(wsData)
          const wb = XLSX.utils.book_new()
          XLSX.utils.book_append_sheet(wb, ws, 'Yearly Report')
          XLSX.writeFile(wb, `Attendance_Yearly_Report_${reportYear}.xlsx`)
        }
      }
      setReportDialogOpen(false)
    } catch (err) {
      toast.error('Failed to generate report')
    } finally {
      setReportGenerating(false)
    }
  }

  const reportYears = useMemo(() => {
    const current = new Date().getFullYear()
    return Array.from({ length: 6 }, (_, idx) => current - idx)
  }, [])

  const reportEmployeeOptions = useMemo(() => [
    { id: 'all', label: 'All Employees' },
    ...employees.map((emp) => ({ id: emp.id, label: `${emp.name} (${emp.employeeId})` })),
  ], [employees])

  const goToPrevMonth = () => {
    setCurrentDate(new Date(year, currentDate.getMonth() - 1, 1))
  }

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, currentDate.getMonth() + 1, 1))
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  // Get unique status options
  const statusOptions = Object.entries(STATUS_CONFIG).map(([key, val]) => ({
    value: key,
    label: val.label,
    short: val.short,
  }))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Attendance</h1>
          <p className="text-muted-foreground text-sm">Mark and track employee attendance</p>
        </div>
      </div>

      {/* Month Navigation & Summary Cards */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goToPrevMonth}>
            <ChevronLeft className="size-4" />
          </Button>
          <div className="flex items-center gap-2 min-w-[200px] justify-center">
            <CalendarDays className="size-5 text-primary" />
            <span className="text-lg font-semibold capitalize">
              {format(currentDate, 'MMMM yyyy')}
            </span>
          </div>
          <Button variant="outline" size="icon" onClick={goToNextMonth}>
            <ChevronRight className="size-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={goToToday}>
            Today
          </Button>
          <Button variant="secondary" onClick={() => setReportDialogOpen(true)} className="gap-2">
            Generate Report <ChevronDown className="size-4" />
          </Button>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-sm">
            <div className="h-3 w-3 rounded bg-emerald-500" />
            <span>P: {summary.present}</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm">
            <div className="h-3 w-3 rounded bg-red-500" />
            <span>A: {summary.absent}</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm">
            <div className="h-3 w-3 rounded bg-yellow-500" />
            <span>HD: {summary.halfDay}</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm">
            <div className="h-3 w-3 rounded bg-blue-500" />
            <span>L: {summary.leave}</span>
          </div>
        </div>
      </div>

      {/* Attendance Grid */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-8 w-full" />
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : employees.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Users className="size-12 mx-auto mb-3 opacity-40" />
                <p>No active employees found</p>
              </div>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/50 sticky top-0 z-10">
                    <th className="sticky left-0 bg-muted/50 z-20 text-left px-3 py-2 font-semibold border-b min-w-[160px]">
                      Employee
                    </th>
                    {days.map(d => (
                      <th
                        key={d.getDate()}
                        className={`px-1 py-2 font-medium text-center border-b min-w-[32px] ${
                          isToday(d) ? 'bg-primary/10 text-primary' :
                          isSunday(d) ? 'bg-gray-50 text-gray-400' : ''
                        }`}
                      >
                        <div className="text-[10px] leading-tight">{format(d, 'EEE')}</div>
                        <div className={`text-sm font-semibold leading-tight ${isToday(d) ? 'text-primary' : ''}`}>
                          {d.getDate()}
                        </div>
                      </th>
                    ))}
                    <th className="px-2 py-2 font-semibold text-center border-b min-w-[120px]">
                      Summary
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp, empIdx) => {
                    const empSummary = getEmployeeSummary(emp)
                    return (
                      <tr key={emp.id} className={`border-b hover:bg-muted/30 ${empIdx % 2 === 0 ? '' : 'bg-muted/10'}`}>
                        <td className="sticky left-0 bg-background z-10 px-3 py-2 border-r">
                          <div className="font-medium text-xs">{emp.name}</div>
                          <div className="text-[10px] text-muted-foreground">{emp.employeeId} {emp.designation ? `· ${emp.designation}` : ''}</div>
                        </td>
                        {days.map(d => {
                          const status = getStatusForCell(emp.id, d.getDate())
                          const config = status ? STATUS_CONFIG[status] : null
                          const isSundayDay = isSunday(d)
                          return (
                            <td
                              key={d.getDate()}
                              className={`px-1 py-1 text-center cursor-pointer transition-colors hover:bg-primary/10 ${
                                isToday(d) ? 'bg-primary/5' :
                                isSundayDay ? 'bg-gray-50' : ''
                              }`}
                              onClick={() => handleCellClick(emp, d.getDate())}
                            >
                              <div
                                className={`inline-flex items-center justify-center h-7 w-7 rounded text-[10px] font-bold border ${
                                  config ? config.bg + ' ' + config.color :
                                  isSundayDay ? 'border-gray-200 text-gray-400' :
                                  'border-dashed border-gray-300 text-gray-300'
                                }`}
                                title={config ? config.label : isSundayDay ? 'Sunday' : 'Not marked'}
                              >
                                {config ? config.short : isSundayDay ? 'H' : ''}
                              </div>
                            </td>
                          )
                        })}
                        <td className="px-2 py-2 border-l">
                          <div className="flex items-center justify-center gap-2 text-[10px]">
                            <span className={SUMMARY_COLORS.present}>{empSummary.present}</span>
                            <span className="text-gray-300">|</span>
                            <span className={SUMMARY_COLORS.absent}>{empSummary.absent}</span>
                            <span className="text-gray-300">|</span>
                            <span className={SUMMARY_COLORS.half_day}>{empSummary.halfDay}</span>
                            <span className="text-gray-300">|</span>
                            <span className={SUMMARY_COLORS.leave}>{empSummary.leave}</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="font-medium text-muted-foreground">Legend:</span>
            {statusOptions.map(opt => (
              <div key={opt.value} className="flex items-center gap-1.5">
                <div className={`h-5 w-5 rounded text-[10px] font-bold flex items-center justify-center border ${STATUS_CONFIG[opt.value].bg} ${STATUS_CONFIG[opt.value].color}`}>
                  {opt.short}
                </div>
                <span>{opt.label}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5">
              <div className="h-5 w-5 rounded border border-dashed border-gray-300 text-gray-300 flex items-center justify-center text-[10px]">-</div>
              <span>Not Marked</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Click on any cell to mark attendance for that employee and date.</p>
        </CardContent>
      </Card>

      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Generate Attendance Report</DialogTitle>
            <DialogDescription>Choose report scope, employee, and export format.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Report Type</Label>
                <Select value={reportMode} onValueChange={(v) => setReportMode(v as 'monthly' | 'yearly')}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Export Format</Label>
                <Select value={reportExportType} onValueChange={(v) => setReportExportType(v as 'pdf' | 'excel')}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="excel">Excel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Employee</Label>
                <Select value={reportEmployeeId} onValueChange={setReportEmployeeId}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {reportEmployeeOptions.map((option) => (
                      <SelectItem key={option.id} value={option.id}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {reportMode === 'yearly' && (
                <div className="space-y-2">
                  <Label>Year</Label>
                  <Select value={String(reportYear)} onValueChange={(v) => setReportYear(Number(v))}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {reportYears.map((yearOption) => (
                        <SelectItem key={yearOption} value={String(yearOption)}>{yearOption}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {reportMode === 'monthly' && (
                <div className="space-y-2">
                  <Label>Month</Label>
                  <div className="rounded-md border border-input px-3 py-2 text-sm text-muted-foreground">{format(currentDate, 'MMMM yyyy')}</div>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportDialogOpen(false)}>Cancel</Button>
            <Button onClick={exportReport} disabled={reportGenerating} className="gap-2">
              {reportGenerating ? <Loader2 className="size-4 animate-spin" /> : <Clock className="size-4" />}
              {reportGenerating ? 'Generating...' : 'Generate Report'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mark Attendance Dialog */}
      <Dialog open={markDialogOpen} onOpenChange={setMarkDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Attendance</DialogTitle>
            <DialogDescription>
              {markEmployee?.name} — {markDate ? format(new Date(markDate + 'T00:00:00'), 'dd MMM yyyy (EEE)') : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Attendance Status</Label>
              <Select value={markStatus} onValueChange={setMarkStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <div className="flex items-center gap-2">
                        <div className={`h-5 w-5 rounded text-[10px] font-bold flex items-center justify-center border ${STATUS_CONFIG[opt.value].bg} ${STATUS_CONFIG[opt.value].color}`}>
                          {opt.short}
                        </div>
                        <span>{opt.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setMarkDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleMarkAttendance} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
              {saving ? 'Saving...' : 'Mark Attendance'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
