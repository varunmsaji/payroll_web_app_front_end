
export type UserRole = 'admin' | 'hr' | 'employee';

export interface AuthUser {
  user_id: number;
  role: UserRole;
  employee_id: number | null;
}

export type ViewState =
  'login' |
  'dashboard' |
  'employees' |
  'attendance' |
  'leaves' |
  'payroll' |
  'reports' |
  'shifts' |
  'payroll-policy' |
  'attendance-policy' |
  'workflows' |
  'attendance-reconciliation' |
  // Employee-specific views
  'my-attendance' |
  'my-payslips' |
  'my-leaves' |
  'profile';


export interface Employee {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  department: string;
  salary: number;
  status: 'Active' | 'Inactive';
  avatar: string;
}

export interface Attendance {
  date: string;
  checkIn: string;
  checkOut: string;
  totalHours: string;
  status: 'Present' | 'Absent' | 'Leave';
}

export interface LeaveRequest {
  id: string;
  type: string;
  from: string;
  to: string;
  reason: string;
  status: 'Approved' | 'Pending' | 'Rejected';
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  name: string;
  baseSalary: number;
  presentDays: number;
  absentDays: number;
  totalSalary: number;
}
