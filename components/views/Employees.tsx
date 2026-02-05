
import React, { useState, useEffect } from 'react';
import {
  CheckCircle2, AlertCircle, ArrowLeft, CreditCard, Building2, Pencil,
  Download, User, Copy, Clock, AlertTriangle, Timer, Wallet, FolderX,
  Banknote, History, Check, X, Calendar, CalendarX, Plus, ArrowRight,
  HelpCircle, MoreHorizontal
} from 'lucide-react';
import api from '../../lib/api';

// --- CONFIGURATION ---
const MANAGER_ID = 101; // Hardcoded context for now

// --- INTERFACES ---

interface Employee {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  department: string;
  salary: number;
  status: string;
  avatar: string;
}

interface Manager {
  employee_id: number;
  first_name: string;
  last_name: string;
  designation: string;
}

interface EmployeeExtended extends Employee {
  manager_id?: number | null;
  manager_name?: string | null;
}

interface EmployeeDetails {
  profile: {
    employee_id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    designation: string;
    department: string;
    date_of_joining: string;
    base_salary: number;
    status: string;
  };
  shift: {
    shift_name: string;
    start_time: string;
    end_time: string;
  } | null;
  attendance_summary: {
    total_hours_last_30_days: number;
    last_7_days: Array<{
      date: string;
      check_in: string;
      check_out: string;
      total_hours: number;
      status: string;
    }>;
  };
  time_summary: {
    late_days_last_30_days: number;
    overtime_hours_last_30_days: number;
  };
  salary_structure: Array<{
    basic: number;
    hra: number;
    allowances: number;
    deductions: number;
  }>;
  latest_payroll: {
    net_salary: number;
    month: number;
    year: number;
  } | null;
}

interface LeaveHistoryItem {
  leave_id: number;
  leave_type_name?: string; // Optional as backend might return raw SQL result
  leave_type_id?: number;
  start_date: string;
  end_date: string;
  total_days: number;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
}

interface LeaveBalanceItem {
  leave_type: string;
  remaining: number;
  total_quota: number;
  used: number;
  year?: number;
}

interface ToastState {
  show: boolean;
  message: string;
  type: 'success' | 'error';
}

// --- COMPONENTS ---

// 1. Icon Helper Component
const Icon = ({ name, className }: { name: string; className?: string }) => {
  const iconMap: any = {
    check_circle: CheckCircle2,
    error: AlertCircle,
    arrow_back: ArrowLeft,
    badge: CreditCard,
    domain: Building2,
    edit: Pencil,
    download: Download,
    person: User,
    content_copy: Copy,
    schedule: Clock,
    warning: AlertTriangle,
    timer: Timer,
    account_balance_wallet: Wallet,
    folder_off: FolderX,
    payments: Banknote,
    history: History,
    check: Check,
    close: X,
    calendar_month: Calendar,
    event_busy: CalendarX,
    add: Plus,
    arrow_forward: ArrowRight,
  };

  const LucideIcon = iconMap[name] || HelpCircle;
  return <LucideIcon className={className} size={20} />;
};

// 2. Main Employees Component
export const Employees: React.FC = () => {
  // --- State ---
  const [employees, setEmployees] = useState<EmployeeExtended[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingManagerId, setUpdatingManagerId] = useState<string | null>(null);

  // Toast State
  const [toast, setToast] = useState<ToastState>({ show: false, message: '', type: 'success' });

  // State for Add Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // State for Details Page
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [employeeDetails, setEmployeeDetails] = useState<EmployeeDetails | null>(null);
  const [leaveHistory, setLeaveHistory] = useState<LeaveHistoryItem[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalanceItem[]>([]);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  useEffect(() => {
    fetchEmployees();
    fetchManagers();
  }, []);

  // --- API Calls ---

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
  };

  const fetchEmployees = async () => {
    try {
      const response = await api.get('/hrms/employees', { params: { limit: 100 } });
      const data = response.data;

      const employeesList = data.data || [];

      const mappedEmployees: EmployeeExtended[] = employeesList.map((emp: any) => ({
        id: String(emp.employee_id),
        name: `${emp.first_name} ${emp.last_name}`,
        role: emp.designation,
        email: emp.email,
        phone: emp.phone,
        department: emp.department,
        salary: emp.base_salary,
        status: emp.status === 'active' ? 'Active' : 'Inactive',
        avatar: `https://ui-avatars.com/api/?name=${emp.first_name}+${emp.last_name}&background=random&color=fff`,
        manager_id: emp.manager_id || null,
        manager_name: (emp.manager_first_name && emp.manager_last_name)
          ? `${emp.manager_first_name} ${emp.manager_last_name}`
          : (emp.manager_name || null)
      }));

      setEmployees(mappedEmployees);
    } catch (error: any) {
      console.error("Error fetching employees:", error.response?.data?.detail || error.message);
      showToast("Failed to connect to API", 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      const response = await api.get('/hrms/employees/managers');
      setManagers(response.data);
    } catch (error: any) {
      console.error("Error fetching managers:", error.response?.data?.detail || error.message);
    }
  };

  const handleUpdateManager = async (employeeId: string, managerIdStr: string) => {
    if (employeeId === managerIdStr) {
      showToast("An employee cannot be their own manager", "error");
      return;
    }

    setUpdatingManagerId(employeeId);
    const managerId = parseInt(managerIdStr);

    try {
      await api.put(`/hrms/employee/${employeeId}/manager`, { manager_id: managerId });

      showToast("Manager assigned successfully", "success");
      const managerObj = managers.find(m => m.employee_id === managerId);
      setEmployees(prev => prev.map(emp => {
        if (emp.id === employeeId) {
          return {
            ...emp,
            manager_id: managerId,
            manager_name: managerObj ? `${managerObj.first_name} ${managerObj.last_name}` : emp.manager_name
          };
        }
        return emp;
      }));
    } catch (error: any) {
      console.error("Update manager failed:", error);
      showToast(error.response?.data?.detail || "Manager assignment failed", "error");
    } finally {
      setUpdatingManagerId(null);
    }
  };

  const handleRowClick = async (id: string) => {
    setSelectedEmployeeId(id);
    setIsLoadingDetails(true);
    setEmployeeDetails(null);
    setLeaveHistory([]);
    setLeaveBalance([]);

    try {
      const results = await Promise.allSettled([
        api.get(`/hrms/employee/${id}/full-details`),
        api.get(`/hrms/employee/${id}/leaves`),
        api.get(`/hrms/employee/${id}/leave-balance`)
      ]);

      const detailsResult = results[0];
      const historyResult = results[1];
      const balanceResult = results[2];

      if (detailsResult.status === 'fulfilled') {
        setEmployeeDetails(detailsResult.value.data);
      } else {
        showToast("Failed to load full employee profile", 'error');
      }

      if (historyResult.status === 'fulfilled') {
        setLeaveHistory(historyResult.value.data);
      }

      if (balanceResult.status === 'fulfilled') {
        const raw = balanceResult.value.data;
        const mapped: LeaveBalanceItem[] = raw.map((item: any) => ({
          leave_type: item.leave_type,
          remaining: Number(item.remaining),
          used: Number(item.used),
          total_quota: Number(item.total_quota),
          year: item.year,
        }));
        setLeaveBalance(mapped);
      }

    } catch (error: any) {
      console.error("Error fetching employee details:", error.response?.data?.detail || error.message);
      showToast("Critical error loading details", 'error');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleLeaveAction = async (leaveId: number, action: 'approve' | 'reject') => {
    if (!selectedEmployeeId) return;
    try {
      await api.post(`/hrms/leaves/${action}/${leaveId}`, { manager_id: MANAGER_ID });

      // Refresh leave history
      const historyRes = await api.get(`/hrms/employee/${selectedEmployeeId}/leaves`);
      setLeaveHistory(historyRes.data);
      showToast(`Leave ${action}ed successfully`, 'success');
    } catch (error: any) {
      console.error(`Error ${action} leave:`, error);
      showToast(error.response?.data?.detail || `Failed to ${action} leave`, 'error');
    }
  };

  const handleBack = () => {
    setSelectedEmployeeId(null);
    setEmployeeDetails(null);
  };

  const formatCurrency = (val: number) => `₹${(val || 0).toLocaleString('en-IN')}`;

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-orange-100 text-orange-800';
    }
  };

  // --- DETAIL VIEW RENDERING ---
  if (selectedEmployeeId) {
    return (
      <div className="p-6 md:p-8 h-full flex flex-col animate-fade-in relative bg-gray-50 min-h-screen">
        {toast.show && (
          <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-in ${toast.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'
            }`}>
            <Icon name={toast.type === 'success' ? 'check_circle' : 'error'} className="text-xl" />
            <p className="text-sm font-semibold">{toast.message}</p>
          </div>
        )}

        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={handleBack}
            className="flex items-center justify-center size-10 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors shadow-sm"
          >
            <Icon name="arrow_back" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Employee Details</h2>
            <p className="text-sm text-gray-500">View and manage employee information</p>
          </div>
        </div>

        {isLoadingDetails || !employeeDetails ? (
          <div className="flex-1 bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="animate-pulse space-y-8">
              <div className="flex items-center gap-4 border-b border-gray-100 pb-6">
                <div className="size-20 rounded-full bg-gray-200"></div>
                <div className="space-y-2">
                  <div className="h-6 w-48 bg-gray-200 rounded"></div>
                  <div className="h-4 w-32 bg-gray-200 rounded"></div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-8">
                <div className="h-64 bg-gray-100 rounded-xl"></div>
                <div className="h-64 bg-gray-100 rounded-xl"></div>
                <div className="h-64 bg-gray-100 rounded-xl"></div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex items-center gap-6">
                <img
                  src={`https://ui-avatars.com/api/?name=${employeeDetails.profile.first_name}+${employeeDetails.profile.last_name}&background=197fe6&color=fff&size=128`}
                  alt="Avatar"
                  className="size-20 rounded-full object-cover border-4 border-gray-50 shadow-sm"
                />
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{employeeDetails.profile.first_name} {employeeDetails.profile.last_name}</h2>
                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <div className="flex items-center gap-1.5 text-sm text-gray-600 bg-gray-50 px-2 py-1 rounded">
                      <Icon name="badge" className="text-lg" />
                      {employeeDetails.profile.designation}
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-gray-600 bg-gray-50 px-2 py-1 rounded">
                      <Icon name="domain" className="text-lg" />
                      {employeeDetails.profile.department}
                    </div>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 uppercase tracking-wide">
                      {employeeDetails.profile.status}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors">
                  <Icon name="edit" /> Edit Profile
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors">
                  <Icon name="download" /> Download Info
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-6">

              <div className="lg:col-span-1 space-y-6">
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                  <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                    <Icon name="person" /> Personal Details
                  </h4>
                  <div className="space-y-4">
                    <div className="group">
                      <p className="text-xs text-gray-500 mb-1">Email Address</p>
                      <p className="text-sm font-medium text-gray-900 break-all flex items-center gap-2">
                        {employeeDetails.profile.email}
                        <Icon name="content_copy" className="text-xs text-gray-300 cursor-pointer hover:text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </p>
                    </div>
                    <div className="group">
                      <p className="text-xs text-gray-500 mb-1">Phone Number</p>
                      <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                        {employeeDetails.profile.phone}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Date of Joining</p>
                      <p className="text-sm font-medium text-gray-900">{formatDate(employeeDetails.profile.date_of_joining)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Employee ID</p>
                      <p className="text-sm font-medium text-gray-900">EMP-{employeeDetails.profile.employee_id}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-blue-800 uppercase tracking-wide flex items-center gap-2">
                      <Icon name="schedule" /> Current Shift
                    </h4>
                    {employeeDetails.shift && (
                      <span className="size-2 rounded-full bg-green-500 animate-pulse"></span>
                    )}
                  </div>
                  {employeeDetails.shift ? (
                    <div>
                      <p className="text-xl font-bold text-gray-900">{employeeDetails.shift.shift_name}</p>
                      <p className="text-sm text-gray-600 mt-1">
                        {employeeDetails.shift.start_time} - {employeeDetails.shift.end_time}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">No active shift assigned</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-1 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-orange-50 rounded-xl p-5 border border-orange-100 flex flex-col justify-between h-32">
                    <Icon name="warning" className="text-orange-400 text-2xl" />
                    <div>
                      <p className="text-2xl font-black text-orange-700">{employeeDetails.time_summary?.late_days_last_30_days || 0}</p>
                      <p className="text-xs text-orange-600 font-bold uppercase tracking-wide">Late (30 Days)</p>
                    </div>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-5 border border-blue-100 flex flex-col justify-between h-32">
                    <Icon name="timer" className="text-blue-400 text-2xl" />
                    <div>
                      <p className="text-2xl font-black text-blue-700">{(employeeDetails.time_summary?.overtime_hours_last_30_days || 0).toFixed(1)}<span className="text-sm">h</span></p>
                      <p className="text-xs text-blue-600 font-bold uppercase tracking-wide">Overtime</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                  <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                    <Icon name="account_balance_wallet" /> Leave Balance
                  </h4>
                  <div className="space-y-4">
                    {leaveBalance.length > 0 ? leaveBalance.map((bal, idx) => {
                      const remaining = Number(bal.remaining);
                      const used = Number(bal.used);
                      const total = Number(bal.total_quota);
                      const isExhausted = remaining <= 0;

                      return (
                        <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-gray-800 text-sm">{bal.leave_type}</span>
                            {isExhausted && (
                              <span className="text-[10px] uppercase font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded">Exhausted</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className={`font-bold ${isExhausted ? 'text-red-600' : 'text-green-600'}`}>
                              Remaining: {remaining}
                            </span>
                            <span className="text-gray-300">|</span>
                            <span className="text-gray-600">Used: {used}</span>
                            <span className="text-gray-300">|</span>
                            <span className="text-gray-600">Total: {total}</span>
                          </div>
                        </div>
                      );
                    }) : (
                      <div className="flex flex-col items-center justify-center py-6 text-gray-400">
                        <Icon name="folder_off" className="text-2xl mb-1 opacity-50" />
                        <p className="text-sm italic text-center">No leave balance assigned for this employee</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                  <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                    <Icon name="payments" /> Salary Structure
                  </h4>
                  {employeeDetails.salary_structure && employeeDetails.salary_structure.length > 0 ? (
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm py-2 border-b border-gray-50">
                        <span className="text-gray-500">Basic</span>
                        <span className="font-medium text-gray-900">{formatCurrency(employeeDetails.salary_structure[0].basic)}</span>
                      </div>
                      <div className="flex justify-between text-sm py-2 border-b border-gray-50">
                        <span className="text-gray-500">HRA</span>
                        <span className="font-medium text-gray-900">{formatCurrency(employeeDetails.salary_structure[0].hra)}</span>
                      </div>
                      <div className="flex justify-between text-sm py-2 border-b border-gray-50">
                        <span className="text-gray-500">Allowances</span>
                        <span className="font-medium text-gray-900">{formatCurrency(employeeDetails.salary_structure[0].allowances)}</span>
                      </div>
                      <div className="pt-3 flex justify-between items-center">
                        <span className="text-sm font-bold text-gray-700">Total Base CTC</span>
                        <span className="text-lg font-black text-blue-600">{formatCurrency(employeeDetails.profile.base_salary)}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">Salary structure not defined.</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-1 space-y-6">

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                      <Icon name="history" /> Leave History
                    </h4>
                  </div>
                  <div className="space-y-4 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                    {leaveHistory.length === 0 ? (
                      <p className="text-sm text-gray-500 italic">No leave history.</p>
                    ) : (
                      leaveHistory.map((leave, i) => (
                        <div key={i} className="flex items-start justify-between p-3 rounded-lg border border-gray-100 bg-gray-50 hover:bg-white hover:shadow-sm transition-all">
                          <div>
                            <p className="text-sm font-bold text-gray-800">{leave.leave_type_name || `Leave #${leave.leave_id}`}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(leave.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - {new Date(leave.end_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ({leave.total_days}d)
                            </p>
                            <span className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wide ${getStatusBadge(leave.status)}`}>
                              {leave.status}
                            </span>
                          </div>

                          {leave.status === 'pending' && (
                            <div className="flex flex-col gap-2">
                              <button
                                onClick={() => handleLeaveAction(leave.leave_id, 'approve')}
                                className="size-7 rounded bg-green-100 text-green-700 flex items-center justify-center hover:bg-green-200" title="Approve">
                                <Icon name="check" className="text-sm" />
                              </button>
                              <button
                                onClick={() => handleLeaveAction(leave.leave_id, 'reject')}
                                className="size-7 rounded bg-red-100 text-red-700 flex items-center justify-center hover:bg-red-200" title="Reject">
                                <Icon name="close" className="text-sm" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                      <Icon name="calendar_month" /> Attendance
                    </h4>
                    <button className="text-xs font-bold text-blue-600 hover:underline">View All</button>
                  </div>

                  <div className="space-y-0 divide-y divide-gray-100">
                    {employeeDetails.attendance_summary?.last_7_days?.map((att, i) => (
                      <div key={i} className="flex items-center justify-between py-3">
                        <div className="flex items-center gap-3">
                          <div className={`flex flex-col items-center justify-center size-10 rounded-lg ${att.status === 'present' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                            <span className="text-xs font-bold uppercase">{new Date(att.date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                            <span className="text-xs font-bold">{new Date(att.date).getDate()}</span>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Check In - Out</p>
                            <p className="text-sm font-medium text-gray-900">
                              {att.check_in ? att.check_in.split('T')[1].substring(0, 5) : '--:--'} - {att.check_out ? att.check_out.split('T')[1].substring(0, 5) : '--:--'}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-gray-600 bg-gray-50 px-2 py-1 rounded border border-gray-200">
                          {(att.total_hours || 0).toFixed(1)}h
                        </span>
                      </div>
                    ))}
                    {(!employeeDetails.attendance_summary?.last_7_days || employeeDetails.attendance_summary.last_7_days.length === 0) && (
                      <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                        <Icon name="event_busy" className="text-4xl mb-2" />
                        <p className="text-sm">No recent attendance</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    );
  }

  // --- LIST VIEW RENDERING ---
  return (
    <div className="p-6 md:p-8 h-full flex flex-col relative bg-gray-50 min-h-screen font-sans">
      {toast.show && (
        <div className={`fixed top-24 right-6 z-50 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-in ${toast.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'
          }`}>
          <Icon name={toast.type === 'success' ? 'check_circle' : 'error'} className="text-xl" />
          <p className="text-sm font-semibold">{toast.message}</p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <h2 className="text-3xl font-black text-gray-900 tracking-tight">Employees</h2>
        <button
          onClick={(e) => { e.stopPropagation(); setIsAddModalOpen(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-bold text-sm transition-all shadow-sm active:scale-95"
        >
          <Icon name="add" />
          Add Employee
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm flex-1">
        <div className="overflow-x-auto h-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500 font-semibold tracking-wider">
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Designation</th>
                <th className="px-6 py-4">Department</th>
                <th className="px-6 py-4">Manager</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-10 w-48 bg-gray-100 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-32 bg-gray-100 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-24 bg-gray-100 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-20 bg-gray-100 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-8 w-32 bg-gray-100 rounded"></div></td>
                    <td className="px-6 py-4 text-right"><div className="h-8 w-8 bg-gray-100 rounded inline-block"></div></td>
                  </tr>
                ))
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    {/* Error State / No Data */}
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-lg font-semibold text-gray-700">Unable to load employees</p>
                      <p className="text-sm text-gray-400">Is the backend running at http://localhost:8000/hrms?</p>
                    </div>
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr
                    key={emp.id}
                    onClick={() => handleRowClick(emp.id)}
                    className="hover:bg-gray-50 transition-colors group cursor-pointer"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <img src={emp.avatar} alt={emp.name} className="size-10 rounded-full object-cover border border-gray-100" />
                        <div>
                          <div className="text-sm font-semibold text-gray-900">{emp.name}</div>
                          <div className="text-xs text-gray-400">ID: {emp.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{emp.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{emp.role}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {emp.department}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="relative group/dropdown" onClick={(e) => e.stopPropagation()}>
                        <select
                          className={`
                            block w-full rounded-lg border-gray-300 text-sm focus:ring-blue-500 focus:border-blue-500 cursor-pointer
                            ${updatingManagerId === emp.id ? 'opacity-50 pointer-events-none' : ''}
                          `}
                          value={emp.manager_id || ""}
                          onChange={(e) => handleUpdateManager(emp.id, e.target.value)}
                          disabled={updatingManagerId === emp.id}
                        >
                          <option value="">Assign Manager</option>
                          {managers.map(mgr => (
                            <option key={mgr.employee_id} value={mgr.employee_id}>
                              {mgr.first_name} {mgr.last_name}
                            </option>
                          ))}
                        </select>
                        {updatingManagerId === emp.id && (
                          <div className="absolute right-8 top-1/2 -translate-y-1/2">
                            <span className="block size-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                          <Icon name="arrow_forward" className="text-lg" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden animate-slide-up">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Add New Employee</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <Icon name="close" />
              </button>
            </div>
            <form className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input type="text" placeholder="e.g. John Doe" className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500 text-sm p-2.5 border" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" placeholder="john@example.com" className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500 text-sm p-2.5 border" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input type="tel" placeholder="(555) 555-5555" className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500 text-sm p-2.5 border" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <select className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500 text-sm p-2.5 border">
                    <option>Engineering</option>
                    <option>Design</option>
                    <option>Product</option>
                    <option>Marketing</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Salary (₹)</label>
                  <input type="number" placeholder="1200000" className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500 text-sm p-2.5 border" />
                </div>
              </div>
            </form>
            <div className="p-6 bg-gray-50 flex justify-end gap-3 border-t border-gray-200">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 text-sm font-bold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button className="px-4 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                Save Employee
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
