'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { useAppStore, roleLabels, roleColors } from '@/store/app-store'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import {
  Bell,
  Search,
  Moon,
  Sun,
  User,
  LogOut,
  Menu,
  Shield,
  Star,
} from 'lucide-react'
import { useTheme } from 'next-themes'

const pageTitles: Record<string, string> = {
  dashboard: 'Dashboard',
  patients: 'Patient Management',
  'patient-form': 'Register Patient',
  'patient-profile': 'Patient Profile',
  appointments: 'Appointment Management',
  'appointment-form': 'Schedule Appointment',
  packages: 'Package Management',
  'package-form': 'Create Package',
  sessions: 'Therapy Sessions',
  'session-form': 'New Session',
  assessments: 'Assessment Management',
  'assessment-form': 'Schedule Assessment',
  billing: 'Billing & Invoices',
  'invoice-form': 'Create Invoice',
  payments: 'Payment Management',
  'payment-form': 'Record Payment',
  employees: 'Employee Management',
  'employee-form': 'Add Employee',
  attendance: 'Attendance Management',
  leaves: 'Leave Management',
  'leave-form': 'Apply Leave',
  payroll: 'Payroll Management',
  'payroll-form': 'Process Payroll',
  expenses: 'Expense Management',
  'expense-form': 'Add Expense',
  reports: 'Reports',
  leads: 'Leads & Inquiries',
  'lead-form': 'New Lead',
  'whatsapp-logs': 'WhatsApp Logs',
  settings: 'Settings',
  'user-management': 'User Management',
  'parent-dashboard': 'My Portal',
  'parent-appointments': 'My Appointments',
  'parent-sessions': 'Therapy Notes',
  'parent-assessments': 'Assessment Reports',
  'parent-payments': 'Payments & Invoices',
}

export function AppHeader() {
  const { currentPage, searchQuery, setSearchQuery, sidebarOpen, setSidebarOpen, user, logout } = useAppStore()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const initials = user?.name?.split(' ').map(n => n[0]).join('') || 'U'

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 md:hidden"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="flex flex-col">
        <h1 className="text-lg font-semibold leading-tight">{pageTitles[currentPage] || 'Dashboard'}</h1>
      </div>

      <div className="flex-1" />

      {/* Search */}
      {user?.role !== 'parent' && (
        <div className="relative hidden w-64 md:block">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patients, appointments..."
            className="pl-8 h-9 bg-muted/50 border-border/50"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      )}

      {/* Theme toggle */}
      {mounted && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="text-muted-foreground"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      )}

      {/* User menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-9 w-9 rounded-full">
            <Avatar className="h-9 w-9 ring-2 ring-[#0080FF]/20 ring-offset-1 ring-offset-background">
              <AvatarFallback className="bg-gradient-to-br from-[#0080FF] to-[#0059B3] text-white text-sm font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="flex flex-col space-y-1.5">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">{user?.name || 'User'}</p>
                <Star className="h-3 w-3 text-[#D4AF37] fill-[#D4AF37]" />
              </div>
              <p className="text-xs text-muted-foreground">{user?.email || ''}</p>
              {user && (
                <Badge variant="outline" className={`w-fit text-[10px] px-1.5 py-0 ${roleColors[user.role]}`}>
                  {roleLabels[user.role]}
                </Badge>
              )}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {user?.role === 'parent' && (
            <DropdownMenuItem>
              <User className="mr-2 h-4 w-4" />
              My Profile
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => useAppStore.getState().navigate('settings')}>
            <Shield className="mr-2 h-4 w-4" />
            Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
