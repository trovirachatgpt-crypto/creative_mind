// 1. Add the new page identifier literal to your AppPage type mapping
export type AppPage =
  | 'login'
  | 'dashboard'
  | 'patients'
  | 'patient-form'
  | 'patient-profile'
  | 'patient-history'
  | 'patient-history-details'
  | 'appointments'
  | 'appointment-form'
  | 'packages'
  | 'package-form'
  | 'sessions'
  | 'session-form'
  | 'assessments'
  | 'assessment-form'
  | 'billing'
  | 'invoice-form'
  | 'payments'
  | 'payment-form'
  | 'employees'
  | 'parent-login'
  | 'employee-form'
  | 'attendance'
  | 'leaves'
  | 'leave-form'
  | 'payroll'
  | 'payroll-form'
  | 'expenses'
  | 'expense-form'
  | 'finance-print-summary' // 👈 Added page token line entry
  | 'reports'
  | 'leads'
  | 'lead-form'
  | 'whatsapp-logs'
  | 'settings'
  | 'user-management'
  | 'parent-dashboard'
  | 'parent-appointments'
  | 'parent-sessions'
  | 'parent-assessments'
  | 'parent-payments'

// 2. Grant permissions inside the Role Access Matrix record object
export const roleAccess: Record<UserRole, AppPage[]> = {
  super_admin: [
    'dashboard', 'patients', 'patient-form', 'patient-profile', 'patient-history', 'patient-history-details',
    'appointments', 'appointment-form', 'packages', 'package-form',
    'sessions', 'session-form', 'assessments', 'assessment-form',
    'billing', 'invoice-form', 'payments', 'payment-form',
    'employees', 'parent-login', 'employee-form', 'attendance', 'leaves', 'leave-form',
    'payroll', 'payroll-form', 'expenses', 'expense-form',
    'finance-print-summary', // 👈 Authorized for Super Admin
    'reports', 'leads', 'lead-form', 'whatsapp-logs',
    'settings', 'user-management',
  ],
  admin: [
    'dashboard', 'patients', 'patient-form', 'patient-profile', 'patient-history', 'patient-history-details',
    'appointments', 'appointment-form', 'packages', 'package-form',
    'sessions', 'session-form', 'assessments', 'assessment-form',
    'billing', 'invoice-form', 'payments', 'payment-form',
    'expenses', 'expense-form', 'finance-print-summary', // 👈 Authorized for Admin
    'reports', 'leads', 'lead-form', 'whatsapp-logs', 
    'settings', 'user-management', 'parent-login',
  ],
  receptionist: [
    'dashboard', 'patients', 'patient-profile', 'patient-history', 'patient-history-details', 'appointments', 'attendance', 'leaves', 'leave-form',
  ],
  therapist_speech: [
    'dashboard', 'patients', 'patient-profile', 'patient-history', 'patient-history-details', 'appointments', 'sessions', 'attendance', 'leaves', 'leave-form',
  ],
  therapist_ot: [
    'dashboard', 'patients', 'patient-profile', 'patient-history', 'patient-history-details', 'appointments', 'sessions', 'attendance', 'leaves', 'leave-form',
  ],
  therapist_behavioral: [
    'dashboard', 'patients', 'patient-profile', 'patient-history', 'patient-history-details', 'appointments', 'sessions', 'attendance', 'leaves', 'leave-form',
  ],
  therapist_remedial: [
    'dashboard', 'patients', 'patient-profile', 'patient-history', 'patient-history-details', 'appointments', 'sessions', 'attendance', 'leaves', 'leave-form',
  ],
  psychologist: [
    'dashboard', 'patients', 'patient-profile', 'patient-history', 'patient-history-details', 'appointments', 'assessments', 'assessment-form', 'reports',
  ],
  parent: [
    'parent-dashboard', 'parent-appointments', 'parent-sessions', 'parent-assessments', 'parent-payments',
  ],
}