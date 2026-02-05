
import React, { useState, useEffect, useMemo } from 'react';
import { Icon } from '../Icon';
import api from '../../lib/api';

const MANAGER_ID = 101; // Hardcoded for Manager View context

// --- Interfaces ---

interface AttendanceRecord {
   employee_id: number;
   first_name: string;
   last_name?: string;
   department?: string;
   date: string;
   check_in: string | null;
   check_out: string | null;
   total_hours: number;
   net_hours: number;
   break_minutes: number;
   late_minutes: number;
   early_exit_minutes: number;
   overtime_minutes: number;
   is_late: boolean;
   is_early_checkout: boolean;
   is_overtime: boolean;
   is_weekend: boolean;
   is_holiday: boolean;
   status: 'present' | 'absent' | 'on_leave' | 'half_day';
   is_payroll_locked: boolean;
}

interface AttendanceLog {
   event_time: string;
   event_type: string;
   source: string;
}

interface ReportItem {
   employee_id: number;
   first_name: string;
   last_name: string;
   department?: string;
   date: string;
   late_minutes?: number;
   overtime_minutes?: number;
}

interface SimpleEmployee {
   employee_id: number;
   first_name: string;
   last_name: string;
}

type ViewMode = 'company' | 'team' | 'employee_history' | 'late_report' | 'overtime_report';

export const Attendance: React.FC = () => {
   // --- Global State ---
   const [viewMode, setViewMode] = useState<ViewMode>('company');
   const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);

   // History / Report Date Range
   const [startDate, setStartDate] = useState<string>(
      new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
   );
   const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);

   const [loading, setLoading] = useState(false);

   // --- Data State ---
   const [companyData, setCompanyData] = useState<AttendanceRecord[]>([]);
   const [teamData, setTeamData] = useState<AttendanceRecord[]>([]);
   const [reportData, setReportData] = useState<ReportItem[]>([]);
   const [employeesList, setEmployeesList] = useState<SimpleEmployee[]>([]);

   // --- Employee History View State ---
   const [historyEmployeeId, setHistoryEmployeeId] = useState<string>('');
   const [historyData, setHistoryData] = useState<AttendanceRecord[]>([]);
   const [historyViewType, setHistoryViewType] = useState<'table' | 'calendar'>('table');
   const [historyFilterStatus, setHistoryFilterStatus] = useState<string>('all');

   // --- Drawer / Detail State ---
   const [selectedEmployee, setSelectedEmployee] = useState<AttendanceRecord | null>(null);
   const [employeeMonthlyData, setEmployeeMonthlyData] = useState<AttendanceRecord[]>([]); // For drawer
   const [logs, setLogs] = useState<AttendanceLog[]>([]);
   const [isDrawerOpen, setIsDrawerOpen] = useState(false);
   const [isLogModalOpen, setIsLogModalOpen] = useState(false); // For history view logs

   // --- Override Form State ---
   const [overrideForm, setOverrideForm] = useState({
      check_in: '',
      check_out: '',
      net_hours: 0,
      status: 'present'
   });

   // --- Stats Calculation (Memoized) ---
   const dashboardStats = useMemo(() => {
      const data = viewMode === 'team' ? teamData : companyData;
      return {
         total: data.length,
         present: data.filter(r => r.status === 'present').length,
         on_leave: data.filter(r => r.status === 'on_leave').length,
         absent: data.filter(r => r.status === 'absent').length,
         late: data.filter(r => r.is_late).length,
         overtime: data.filter(r => r.is_overtime).length,
      };
   }, [companyData, teamData, viewMode]);

   const historyStats = useMemo(() => {
      return {
         total_days: historyData.length,
         present: historyData.filter(r => r.status === 'present').length,
         absent: historyData.filter(r => r.status === 'absent').length,
         half_day: historyData.filter(r => r.status === 'half_day').length,
         late_days: historyData.filter(r => r.is_late).length,
         overtime_days: historyData.filter(r => r.is_overtime).length,
         total_net_hours: historyData.reduce((acc, curr) => acc + (curr.net_hours || 0), 0),
         locked_days: historyData.filter(r => r.is_payroll_locked).length
      };
   }, [historyData]);

   const filteredHistoryData = useMemo(() => {
      if (historyFilterStatus === 'all') return historyData;
      if (historyFilterStatus === 'locked') return historyData.filter(r => r.is_payroll_locked);
      return historyData.filter(r => r.status === historyFilterStatus || (historyFilterStatus === 'late' && r.is_late) || (historyFilterStatus === 'overtime' && r.is_overtime));
   }, [historyData, historyFilterStatus]);

   // --- Effects ---
   useEffect(() => {
      fetchEmployeesList();
   }, []);

   useEffect(() => {
      if (viewMode === 'employee_history') {
         if (historyEmployeeId) fetchHistoryData();
      } else {
         fetchData();
      }
   }, [viewMode, date, startDate, endDate, historyEmployeeId]); // Added historyEmployeeId dependency to reload on change

   // --- API Calls ---

   const fetchEmployeesList = async () => {
      try {
         const res = await api.get('/hrms/employees');
         const data = res.data;
         setEmployeesList(data.data || []);
         // Set default employee if list exists
         if (data.data && data.data.length > 0 && !historyEmployeeId) {
            setHistoryEmployeeId(String(data.data[0].employee_id));
         }
      } catch (error: any) {
         console.error("Error fetching employees:", error.response?.data?.detail || error.message);
      }
   };

   const fetchData = async () => {
      setLoading(true);
      try {
         if (viewMode === 'company') {
            const res = await api.get('/hrms/attendance/company', { params: { date_: date } });
            setCompanyData(res.data);
         } else if (viewMode === 'team') {
            const res = await api.get(`/hrms/attendance/team/${MANAGER_ID}`, { params: { date_: date } });
            setTeamData(res.data);
         } else if (viewMode === 'late_report') {
            const res = await api.get('/hrms/attendance/reports/late', { params: { start_date: startDate, end_date: endDate } });
            setReportData(res.data);
         } else if (viewMode === 'overtime_report') {
            const res = await api.get('/hrms/attendance/reports/overtime', { params: { start_date: startDate, end_date: endDate } });
            setReportData(res.data);
         }
      } catch (error: any) {
         console.error("Fetch error:", error.response?.data?.detail || error.message);
      } finally {
         setLoading(false);
      }
   };

   const fetchHistoryData = async () => {
      if (!historyEmployeeId) return;
      setLoading(true);
      try {
         const res = await api.get(`/hrms/attendance/employee/${historyEmployeeId}`, { params: { start_date: startDate, end_date: endDate } });
         setHistoryData(res.data);
      } catch (error: any) {
         console.error("History fetch error:", error.response?.data?.detail || error.message);
      } finally {
         setLoading(false);
      }
   };

   const fetchLogs = async (empId: number) => {
      try {
         const logsRes = await api.get(`/hrms/attendance/logs/${empId}`);
         setLogs(logsRes.data);
      } catch (error: any) {
         console.error("Logs fetch error:", error.response?.data?.detail || error.message);
      }
   };

   // Drawer / Modal Handlers

   const handleLockToggle = async (empId: number, dateStr: string, currentLock: boolean) => {
      if (!confirm(`Are you sure you want to ${currentLock ? 'UNLOCK' : 'LOCK'} this record?`)) return;
      try {
         const endpoint = currentLock ? 'unlock' : 'lock';
         await api.post(`/hrms/attendance/${endpoint}/${empId}`, null, { params: { dt: dateStr } });
         if (viewMode === 'employee_history') fetchHistoryData();
         else fetchData();
      } catch (error: any) {
         console.error("Lock toggle error:", error.response?.data?.detail || error.message);
      }
   };

   const handleOverride = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedEmployee) return;
      try {
         await api.put(`/hrms/attendance/override/${selectedEmployee.employee_id}`, overrideForm, { params: { dt: selectedEmployee.date } });

         alert("Override successful!");
         setIsDrawerOpen(false);
         if (viewMode === 'employee_history') fetchHistoryData();
         else fetchData();
      } catch (error: any) {
         console.error("Override error:", error.response?.data?.detail || error.message);
         alert("Override failed");
      }
   };

   const openDrawer = async (record: AttendanceRecord) => {
      setSelectedEmployee(record);
      setIsDrawerOpen(true);
      setOverrideForm({
         check_in: record.check_in ? record.check_in.split('T')[1].substring(0, 5) : '',
         check_out: record.check_out ? record.check_out.split('T')[1].substring(0, 5) : '',
         net_hours: record.net_hours || 0,
         status: record.status
      });
      // Fetch logs for drawer
      fetchLogs(record.employee_id);

      // Fetch Monthly for Drawer context (Current Month default)
      const start = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
      const end = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0];
      try {
         const monthlyRes = await api.get(`/hrms/attendance/employee/${record.employee_id}`, { params: { start_date: start, end_date: end } });
         setEmployeeMonthlyData(monthlyRes.data);
      } catch (error: any) {
         console.error("Monthly data fetch error:", error.response?.data?.detail || error.message);
      }
   };

   const openLogModal = (record: AttendanceRecord) => {
      setSelectedEmployee(record);
      fetchLogs(record.employee_id);
      setIsLogModalOpen(true);
   };

   // --- Helpers ---

   const getRowClass = (r: AttendanceRecord) => {
      if (r.is_payroll_locked) return 'bg-gray-50 text-gray-500';
      if (r.status === 'absent') return 'bg-red-50 hover:bg-red-100';
      if (r.is_late) return 'bg-yellow-50 hover:bg-yellow-100';
      if (r.is_overtime) return 'bg-blue-50 hover:bg-blue-100';
      if (r.status === 'present') return 'bg-green-50 hover:bg-green-100';
      return 'hover:bg-gray-50';
   };

   const getCalendarClass = (r: AttendanceRecord) => {
      if (r.is_payroll_locked) return 'bg-gray-200 border-gray-300';
      if (r.status === 'absent') return 'bg-red-100 border-red-200 text-red-800';
      if (r.is_late) return 'bg-yellow-100 border-yellow-200 text-yellow-800';
      if (r.is_overtime) return 'bg-blue-100 border-blue-200 text-blue-800';
      if (r.status === 'present') return 'bg-green-100 border-green-200 text-green-800';
      if (r.is_weekend) return 'bg-gray-50 text-gray-400';
      return 'bg-white';
   };

   const getStatusBadge = (status: string) => {
      switch (status) {
         case 'present': return 'bg-green-100 text-green-700';
         case 'absent': return 'bg-red-100 text-red-700';
         case 'on_leave': return 'bg-orange-100 text-orange-700';
         case 'half_day': return 'bg-yellow-100 text-yellow-700';
         default: return 'bg-gray-100 text-gray-600';
      }
   };

   const formatTime = (isoString: string | null) => {
      if (!isoString) return '--:--';
      return isoString.split('T')[1].substring(0, 5);
   };

   const handleExport = (type: 'pdf' | 'excel') => {
      alert(`Exporting ${type.toUpperCase()}... (Functionality to be implemented)`);
   };

   return (
      <div className="p-6 md:p-8 h-full flex flex-col gap-6 animate-fade-in relative">

         {/* Header */}
         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
               <h2 className="text-3xl font-black text-gray-900 tracking-tight">Attendance Dashboard</h2>
               <p className="text-gray-500 mt-1">Real-time tracking and comprehensive history.</p>
            </div>
         </div>

         {/* Tabs */}
         <div className="flex border-b border-gray-200 overflow-x-auto no-scrollbar">
            {[
               { id: 'company', label: 'Company Dashboard', icon: 'domain' },
               { id: 'team', label: 'My Team', icon: 'groups' },
               { id: 'employee_history', label: 'Employee History', icon: 'history' },
               { id: 'late_report', label: 'Late Report', icon: 'timer_off' },
               { id: 'overtime_report', label: 'Overtime Report', icon: 'history_toggle_off' }
            ].map(tab => (
               <button
                  key={tab.id}
                  onClick={() => setViewMode(tab.id as ViewMode)}
                  className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${viewMode === tab.id ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
               >
                  <Icon name={tab.icon} />
                  {tab.label}
               </button>
            ))}
         </div>

         {/* --- DASHBOARD VIEWS (Company / Team) --- */}
         {(viewMode === 'company' || viewMode === 'team') && (
            <div className="flex flex-col gap-6 h-full min-h-0">

               <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm w-fit">
                  <label className="text-sm font-bold text-gray-700">Select Date:</label>
                  <input
                     type="date"
                     value={date}
                     onChange={(e) => setDate(e.target.value)}
                     className="rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary"
                  />
                  <button onClick={fetchData} className="p-2 text-gray-500 hover:text-primary transition-colors">
                     <Icon name="refresh" />
                  </button>
               </div>

               {/* Stats Cards */}
               <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                     { label: 'Total', val: dashboardStats.total, color: 'text-gray-900', bg: 'bg-white' },
                     { label: 'Present', val: dashboardStats.present, color: 'text-green-600', bg: 'bg-green-50' },
                     { label: 'On Leave', val: dashboardStats.on_leave, color: 'text-orange-600', bg: 'bg-orange-50' },
                     { label: 'Absent', val: dashboardStats.absent, color: 'text-red-600', bg: 'bg-red-50' },
                     { label: 'Late Today', val: dashboardStats.late, color: 'text-yellow-600', bg: 'bg-yellow-50' },
                     { label: 'Overtime', val: dashboardStats.overtime, color: 'text-blue-600', bg: 'bg-blue-50' }
                  ].map((s, i) => (
                     <div key={i} className={`${s.bg} p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center`}>
                        <span className="text-xs font-bold uppercase text-gray-500 mb-1">{s.label}</span>
                        <span className={`text-2xl font-black ${s.color}`}>{s.val}</span>
                     </div>
                  ))}
               </div>

               {/* Table */}
               <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
                  <div className="overflow-x-auto flex-1">
                     <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase text-xs">
                           <tr>
                              <th className="px-6 py-3">Employee</th>
                              <th className="px-6 py-3">Dept</th>
                              <th className="px-6 py-3">Check In</th>
                              <th className="px-6 py-3">Check Out</th>
                              <th className="px-6 py-3">Net Hrs</th>
                              <th className="px-6 py-3">Break</th>
                              <th className="px-6 py-3">Late</th>
                              <th className="px-6 py-3">OT</th>
                              <th className="px-6 py-3">Status</th>
                              <th className="px-6 py-3 text-center">Locked</th>
                              <th className="px-6 py-3 text-right">Actions</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                           {loading ? (
                              <tr><td colSpan={11} className="p-8 text-center text-gray-500">Loading...</td></tr>
                           ) : (viewMode === 'company' ? companyData : teamData).length === 0 ? (
                              <tr><td colSpan={11} className="p-8 text-center text-gray-500">No records found.</td></tr>
                           ) : (
                              (viewMode === 'company' ? companyData : teamData).map(row => (
                                 <tr key={row.employee_id} className={`transition-colors ${getRowClass(row)}`}>
                                    <td className="px-6 py-4 font-bold text-gray-900">{row.first_name} {row.last_name}</td>
                                    <td className="px-6 py-4 text-gray-500">{row.department || '-'}</td>
                                    <td className="px-6 py-4 font-mono">{formatTime(row.check_in)}</td>
                                    <td className="px-6 py-4 font-mono">{formatTime(row.check_out)}</td>
                                    <td className="px-6 py-4 font-mono font-bold">{row.net_hours}</td>
                                    <td className="px-6 py-4 text-gray-500">{row.break_minutes}m</td>
                                    <td className="px-6 py-4 text-gray-500">{row.late_minutes > 0 ? <span className="text-red-600 font-bold">{row.late_minutes}m</span> : '-'}</td>
                                    <td className="px-6 py-4 text-gray-500">{row.overtime_minutes > 0 ? <span className="text-blue-600 font-bold">{row.overtime_minutes}m</span> : '-'}</td>
                                    <td className="px-6 py-4">
                                       <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase ${getStatusBadge(row.status)}`}>
                                          {row.status}
                                       </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                       {row.is_payroll_locked && <Icon name="lock" className="text-gray-400 text-sm" />}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                       <div className="flex justify-end gap-2">
                                          <button onClick={() => handleLockToggle(row.employee_id, row.date, row.is_payroll_locked)} title={row.is_payroll_locked ? "Unlock" : "Lock"} className="text-gray-400 hover:text-gray-600">
                                             <Icon name={row.is_payroll_locked ? "lock_open" : "lock"} />
                                          </button>
                                          <button onClick={() => openDrawer(row)} title="Manage" className="text-primary hover:text-primary-dark">
                                             <Icon name="edit_note" />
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
            </div>
         )}

         {/* --- EMPLOYEE HISTORY VIEW --- */}
         {viewMode === 'employee_history' && (
            <div className="flex flex-col gap-6 h-full min-h-0">
               {/* Header: Filters & Actions */}
               <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-end xl:items-center">
                  <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
                     <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-gray-500 uppercase">Employee</label>
                        <select
                           value={historyEmployeeId}
                           onChange={(e) => setHistoryEmployeeId(e.target.value)}
                           className="rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary min-w-[200px]"
                        >
                           <option value="">Select Employee</option>
                           {employeesList.map(emp => (
                              <option key={emp.employee_id} value={emp.employee_id}>{emp.first_name} {emp.last_name}</option>
                           ))}
                        </select>
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-gray-500 uppercase">Start Date</label>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-gray-500 uppercase">End Date</label>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-gray-500 uppercase">Filter Status</label>
                        <select value={historyFilterStatus} onChange={e => setHistoryFilterStatus(e.target.value)} className="rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary">
                           <option value="all">All Status</option>
                           <option value="present">Present</option>
                           <option value="absent">Absent</option>
                           <option value="half_day">Half Day</option>
                           <option value="late">Late</option>
                           <option value="overtime">Overtime</option>
                           <option value="locked">Locked</option>
                        </select>
                     </div>
                     <button onClick={fetchHistoryData} className="mt-5 px-4 py-2 bg-primary text-white rounded-lg font-bold text-sm shadow-sm hover:bg-primary-dark">
                        Search
                     </button>
                  </div>

                  <div className="flex items-center gap-2 w-full xl:w-auto justify-end">
                     <div className="bg-gray-100 p-1 rounded-lg flex gap-1">
                        <button onClick={() => setHistoryViewType('table')} className={`p-1.5 rounded-md ${historyViewType === 'table' ? 'bg-white shadow-sm text-primary' : 'text-gray-500 hover:text-gray-700'}`}>
                           <Icon name="table_chart" />
                        </button>
                        <button onClick={() => setHistoryViewType('calendar')} className={`p-1.5 rounded-md ${historyViewType === 'calendar' ? 'bg-white shadow-sm text-primary' : 'text-gray-500 hover:text-gray-700'}`}>
                           <Icon name="calendar_month" />
                        </button>
                     </div>
                     <button onClick={() => handleExport('excel')} className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-50">
                        <Icon name="download" /> Excel
                     </button>
                     <button onClick={() => handleExport('pdf')} className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-50">
                        <Icon name="picture_as_pdf" /> PDF
                     </button>
                  </div>
               </div>

               {/* Summary Metrics */}
               {historyData.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
                     <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm text-center">
                        <p className="text-[10px] font-bold text-gray-500 uppercase">Total Days</p>
                        <p className="text-xl font-black text-gray-900">{historyStats.total_days}</p>
                     </div>
                     <div className="bg-green-50 p-3 rounded-xl border border-green-100 shadow-sm text-center">
                        <p className="text-[10px] font-bold text-green-700 uppercase">Present</p>
                        <p className="text-xl font-black text-green-800">{historyStats.present}</p>
                     </div>
                     <div className="bg-red-50 p-3 rounded-xl border border-red-100 shadow-sm text-center">
                        <p className="text-[10px] font-bold text-red-700 uppercase">Absent</p>
                        <p className="text-xl font-black text-red-800">{historyStats.absent}</p>
                     </div>
                     <div className="bg-yellow-50 p-3 rounded-xl border border-yellow-100 shadow-sm text-center">
                        <p className="text-[10px] font-bold text-yellow-700 uppercase">Late</p>
                        <p className="text-xl font-black text-yellow-800">{historyStats.late_days}</p>
                     </div>
                     <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 shadow-sm text-center">
                        <p className="text-[10px] font-bold text-blue-700 uppercase">Overtime</p>
                        <p className="text-xl font-black text-blue-800">{historyStats.overtime_days}</p>
                     </div>
                     <div className="bg-orange-50 p-3 rounded-xl border border-orange-100 shadow-sm text-center">
                        <p className="text-[10px] font-bold text-orange-700 uppercase">Half Days</p>
                        <p className="text-xl font-black text-orange-800">{historyStats.half_day}</p>
                     </div>
                     <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 shadow-sm text-center">
                        <p className="text-[10px] font-bold text-gray-500 uppercase">Net Hours</p>
                        <p className="text-xl font-black text-gray-800">{historyStats.total_net_hours.toFixed(1)}</p>
                     </div>
                     <div className="bg-gray-100 p-3 rounded-xl border border-gray-200 shadow-sm text-center">
                        <p className="text-[10px] font-bold text-gray-500 uppercase">Locked</p>
                        <p className="text-xl font-black text-gray-600">{historyStats.locked_days}</p>
                     </div>
                  </div>
               )}

               {/* Content Area */}
               {loading ? (
                  <div className="flex-1 flex items-center justify-center bg-white rounded-xl border border-gray-200 shadow-sm">
                     <div className="flex flex-col items-center gap-2 animate-pulse">
                        <div className="size-12 bg-gray-200 rounded-full"></div>
                        <p className="text-gray-400 font-medium">Loading history...</p>
                     </div>
                  </div>
               ) : historyData.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-xl border border-gray-200 shadow-sm text-gray-400">
                     <Icon name="search_off" className="text-5xl mb-2 opacity-50" />
                     <p>No records found. Select an employee and date range.</p>
                  </div>
               ) : historyViewType === 'table' ? (
                  // Table View
                  <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
                     <div className="overflow-x-auto flex-1">
                        <table className="w-full text-left text-sm">
                           <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase text-xs sticky top-0 z-10">
                              <tr>
                                 <th className="px-6 py-3">Date</th>
                                 <th className="px-6 py-3">Check In</th>
                                 <th className="px-6 py-3">Check Out</th>
                                 <th className="px-6 py-3">Net Hrs</th>
                                 <th className="px-6 py-3">Break</th>
                                 <th className="px-6 py-3">Late</th>
                                 <th className="px-6 py-3">OT</th>
                                 <th className="px-6 py-3">Status</th>
                                 <th className="px-6 py-3 text-center">Locked</th>
                                 <th className="px-6 py-3 text-right">Actions</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-gray-200">
                              {filteredHistoryData.map(row => (
                                 <tr key={row.date} className={`transition-colors cursor-pointer ${getRowClass(row)}`} onClick={() => openLogModal(row)}>
                                    <td className="px-6 py-4 font-mono font-medium text-gray-900">{new Date(row.date).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 font-mono">{formatTime(row.check_in)}</td>
                                    <td className="px-6 py-4 font-mono">{formatTime(row.check_out)}</td>
                                    <td className="px-6 py-4 font-bold">{row.net_hours}</td>
                                    <td className="px-6 py-4 text-gray-500">{row.break_minutes}m</td>
                                    <td className="px-6 py-4">{row.late_minutes > 0 ? <span className="text-red-600 font-bold">{row.late_minutes}m</span> : '-'}</td>
                                    <td className="px-6 py-4">{row.overtime_minutes > 0 ? <span className="text-blue-600 font-bold">{row.overtime_minutes}m</span> : '-'}</td>
                                    <td className="px-6 py-4">
                                       <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase ${getStatusBadge(row.status)}`}>
                                          {row.status}
                                       </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                       {row.is_payroll_locked && <Icon name="lock" className="text-gray-400 text-sm" />}
                                    </td>
                                    <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                       <div className="flex justify-end gap-2">
                                          <button onClick={() => handleLockToggle(row.employee_id, row.date, row.is_payroll_locked)} className="text-gray-400 hover:text-gray-600">
                                             <Icon name={row.is_payroll_locked ? "lock_open" : "lock"} />
                                          </button>
                                          {!row.is_payroll_locked && (
                                             <button onClick={() => openDrawer(row)} className="text-primary hover:text-primary-dark">
                                                <Icon name="edit" />
                                             </button>
                                          )}
                                       </div>
                                    </td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </div>
               ) : (
                  // Calendar View
                  <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 overflow-y-auto">
                     <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
                        {filteredHistoryData.map(row => (
                           <div
                              key={row.date}
                              onClick={() => openLogModal(row)}
                              className={`p-4 rounded-lg border flex flex-col gap-2 cursor-pointer hover:shadow-md transition-shadow relative ${getCalendarClass(row)}`}
                           >
                              {row.is_payroll_locked && <Icon name="lock" className="absolute top-2 right-2 text-gray-400 text-xs" />}
                              <div className="flex justify-between items-start">
                                 <span className="font-bold text-lg">{new Date(row.date).getDate()}</span>
                                 <span className="text-xs uppercase font-bold opacity-70">{new Date(row.date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                              </div>
                              <div className="text-xs mt-1 space-y-1">
                                 {row.status !== 'absent' && row.status !== 'on_leave' && (
                                    <>
                                       <div className="flex justify-between">
                                          <span className="opacity-70">In</span>
                                          <span className="font-mono font-medium">{formatTime(row.check_in)}</span>
                                       </div>
                                       <div className="flex justify-between">
                                          <span className="opacity-70">Out</span>
                                          <span className="font-mono font-medium">{formatTime(row.check_out)}</span>
                                       </div>
                                       <div className="flex justify-between border-t border-black/10 pt-1 mt-1">
                                          <span className="opacity-70">Net</span>
                                          <span className="font-bold">{row.net_hours}h</span>
                                       </div>
                                    </>
                                 )}
                                 <div className="text-center font-bold uppercase tracking-wide pt-2 opacity-80">
                                    {row.status.replace('_', ' ')}
                                 </div>
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
               )}
            </div>
         )}

         {/* --- REPORTS VIEWS --- */}
         {(viewMode === 'late_report' || viewMode === 'overtime_report') && (
            <div className="flex flex-col gap-6 h-full min-h-0">
               <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm w-fit">
                  <label className="text-sm font-bold text-gray-700">From:</label>
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary" />
                  <label className="text-sm font-bold text-gray-700">To:</label>
                  <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary" />
               </div>

               <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
                  <div className="overflow-x-auto flex-1">
                     <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase text-xs">
                           <tr>
                              <th className="px-6 py-3">Employee</th>
                              <th className="px-6 py-3">Department</th>
                              <th className="px-6 py-3">Date</th>
                              <th className="px-6 py-3">{viewMode === 'late_report' ? 'Late By (mins)' : 'Overtime (mins)'}</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                           {loading ? (
                              <tr><td colSpan={4} className="p-8 text-center text-gray-500">Generating Report...</td></tr>
                           ) : reportData.length === 0 ? (
                              <tr><td colSpan={4} className="p-8 text-center text-gray-500">No data found.</td></tr>
                           ) : (
                              reportData.map((item, i) => (
                                 <tr key={i} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium text-gray-900">{item.first_name} {item.last_name}</td>
                                    <td className="px-6 py-4 text-gray-500">{item.department || '-'}</td>
                                    <td className="px-6 py-4 text-gray-500">{new Date(item.date).toLocaleDateString()}</td>
                                    <td className={`px-6 py-4 font-bold ${viewMode === 'late_report' ? 'text-red-600' : 'text-blue-600'}`}>
                                       {viewMode === 'late_report' ? item.late_minutes : item.overtime_minutes}
                                    </td>
                                 </tr>
                              ))
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            </div>
         )}

         {/* --- EMPLOYEE DETAIL DRAWER (Edit/Override) --- */}
         {isDrawerOpen && selectedEmployee && (
            <div className="absolute inset-y-0 right-0 w-full md:w-[600px] bg-white shadow-2xl border-l border-gray-200 z-20 flex flex-col animate-slide-in">
               {/* Drawer Header */}
               <div className="p-6 border-b border-gray-200 bg-gray-50 flex justify-between items-start">
                  <div>
                     <h3 className="text-xl font-bold text-gray-900">{selectedEmployee.first_name} {selectedEmployee.last_name}</h3>
                     <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-bold text-gray-500 uppercase">{selectedEmployee.department}</span>
                        {selectedEmployee.is_payroll_locked && (
                           <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded flex items-center gap-1 font-bold">
                              <Icon name="lock" className="text-xs" /> Payroll Locked
                           </span>
                        )}
                     </div>
                  </div>
                  <button onClick={() => setIsDrawerOpen(false)} className="text-gray-400 hover:text-gray-600">
                     <Icon name="close" />
                  </button>
               </div>

               {/* Drawer Content */}
               <div className="flex-1 overflow-y-auto p-6 space-y-8">

                  {/* 1. Manual Override Panel */}
                  <div className={`p-4 rounded-xl border ${selectedEmployee.is_payroll_locked ? 'bg-gray-100 border-gray-200 opacity-70 pointer-events-none' : 'bg-white border-primary/20 ring-1 ring-primary/10'}`}>
                     <h4 className="text-xs font-bold text-gray-700 uppercase mb-3 flex items-center gap-2">
                        <Icon name="edit_calendar" /> Manual Override ({selectedEmployee.date})
                     </h4>
                     <form onSubmit={handleOverride} className="grid grid-cols-2 gap-4">
                        <div>
                           <label className="block text-xs font-medium text-gray-500 mb-1">Check In</label>
                           <input type="time" value={overrideForm.check_in} onChange={e => setOverrideForm({ ...overrideForm, check_in: e.target.value })} className="w-full rounded-lg border-gray-300 text-sm" />
                        </div>
                        <div>
                           <label className="block text-xs font-medium text-gray-500 mb-1">Check Out</label>
                           <input type="time" value={overrideForm.check_out} onChange={e => setOverrideForm({ ...overrideForm, check_out: e.target.value })} className="w-full rounded-lg border-gray-300 text-sm" />
                        </div>
                        <div>
                           <label className="block text-xs font-medium text-gray-500 mb-1">Net Hours</label>
                           <input type="number" step="0.1" value={overrideForm.net_hours} onChange={e => setOverrideForm({ ...overrideForm, net_hours: parseFloat(e.target.value) })} className="w-full rounded-lg border-gray-300 text-sm" />
                        </div>
                        <div>
                           <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
                           <select value={overrideForm.status} onChange={e => setOverrideForm({ ...overrideForm, status: e.target.value as any })} className="w-full rounded-lg border-gray-300 text-sm">
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                              <option value="on_leave">On Leave</option>
                              <option value="half_day">Half Day</option>
                           </select>
                        </div>
                        <div className="col-span-2 flex items-center gap-3 mt-2">
                           <button type="submit" className="flex-1 bg-primary text-white py-2 rounded-lg font-bold text-sm shadow-sm hover:bg-primary-dark">Save Changes</button>
                           {selectedEmployee.is_payroll_locked && <span className="text-xs text-red-500 font-medium">Unlock to edit</span>}
                        </div>
                     </form>
                  </div>

                  {/* 2. Audit Logs Timeline */}
                  <div>
                     <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Audit Logs</h4>
                     <div className="relative border-l-2 border-gray-200 ml-2 space-y-6">
                        {logs.length === 0 ? (
                           <p className="text-sm text-gray-400 italic pl-6">No logs available.</p>
                        ) : (
                           logs.map((log, i) => (
                              <div key={i} className="relative pl-6">
                                 <span className={`absolute -left-[5px] top-1 size-2.5 rounded-full border border-white ${log.event_type === 'check_in' ? 'bg-green-500' :
                                       log.event_type === 'check_out' ? 'bg-red-500' : 'bg-gray-400'
                                    }`}></span>
                                 <p className="text-xs text-gray-400 font-mono">{log.event_time.split('T')[1].substring(0, 5)}</p>
                                 <p className="text-sm font-bold text-gray-800 capitalize">{log.event_type.replace('_', ' ')}</p>
                                 <p className="text-xs text-gray-500">Source: {log.source}</p>
                              </div>
                           ))
                        )}
                     </div>
                  </div>

               </div>
            </div>
         )}

         {/* --- RAW LOGS MODAL --- */}
         {isLogModalOpen && selectedEmployee && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
               <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-in">
                  <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                     <div>
                        <h3 className="font-bold text-gray-900">Attendance Details</h3>
                        <p className="text-xs text-gray-500">{new Date(selectedEmployee.date).toLocaleDateString()}</p>
                     </div>
                     <button onClick={() => setIsLogModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                        <Icon name="close" />
                     </button>
                  </div>
                  <div className="p-6">
                     <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">Raw Timeline Logs</h4>
                     <div className="relative border-l-2 border-gray-200 ml-2 space-y-6">
                        {logs.length === 0 ? (
                           <p className="text-sm text-gray-400 italic pl-6">No raw logs found for this day.</p>
                        ) : (
                           logs.map((log, i) => (
                              <div key={i} className="relative pl-6">
                                 <span className={`absolute -left-[5px] top-1 size-2.5 rounded-full border border-white ${log.event_type === 'check_in' ? 'bg-green-500' :
                                       log.event_type === 'check_out' ? 'bg-red-500' : 'bg-gray-400'
                                    }`}></span>
                                 <p className="text-xs text-gray-400 font-mono">{log.event_time.split('T')[1].substring(0, 5)}</p>
                                 <p className="text-sm font-bold text-gray-800 capitalize">{log.event_type.replace('_', ' ')}</p>
                                 <p className="text-xs text-gray-500">Source: {log.source}</p>
                              </div>
                           ))
                        )}
                     </div>
                  </div>
                  <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
                     <button onClick={() => setIsLogModalOpen(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-100">
                        Close
                     </button>
                  </div>
               </div>
            </div>
         )}

      </div>
   );
};
