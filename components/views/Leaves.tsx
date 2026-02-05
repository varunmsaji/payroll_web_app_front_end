
import React, { useState, useEffect } from 'react';
import { Icon } from '../Icon';
import api from '../../lib/api';

const MANAGER_ID = 101; // Hardcoded as per testing script

interface LeaveRequest {
  leave_id: number;
  employee_id: number;
  leave_type_id: number;
  leave_type_name: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  applied_on: string;
}

interface Employee {
  employee_id: number;
  first_name: string;
  last_name: string;
  designation: string;
}

interface LeaveBalance {
  leave_type: string;
  total: number;
  used: number;
  balance: number;
}

export const Leaves: React.FC = () => {
  // Main Data States
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [employeesMap, setEmployeesMap] = useState<Record<number, Employee>>({});
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('All Requests');

  // Stats State
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });

  // Detail View States
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);
  const [employeeHistory, setEmployeeHistory] = useState<LeaveRequest[]>([]);
  const [employeeBalance, setEmployeeBalance] = useState<LeaveBalance[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      // 1. Fetch Employees to map IDs to Names
      const empRes = await api.get('/hrms/employees');
      const empData = empRes.data;

      const empMap: Record<number, Employee> = {};
      const empList = empData.data || []; // Access the list via .data

      empList.forEach((e: any) => {
        empMap[e.employee_id] = e;
      });
      setEmployeesMap(empMap);

      // 2. Fetch All Requests
      const reqRes = await api.get('/hrms/leaves/requests');
      const reqData = reqRes.data;
      setRequests(reqData);

      // 3. Calculate Stats
      const newStats = {
        total: reqData.length,
        pending: reqData.filter((r: any) => r.status === 'pending').length,
        approved: reqData.filter((r: any) => r.status === 'approved').length,
        rejected: reqData.filter((r: any) => r.status === 'rejected').length,
      };
      setStats(newStats);

    } catch (error: any) {
      console.error("Error fetching data:", error.response?.data?.detail || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveReject = async (id: number, action: 'approve' | 'reject') => {
    if (!window.confirm(`Are you sure you want to ${action} this leave request?`)) return;

    try {
      await api.post(`/hrms/leaves/${action}/${id}`, { manager_id: MANAGER_ID });

      // Refresh list
      const reqRes = await api.get('/hrms/leaves/requests');
      const reqData = reqRes.data;
      setRequests(reqData);

      // Update stats
      setStats({
        total: reqData.length,
        pending: reqData.filter((r: any) => r.status === 'pending').length,
        approved: reqData.filter((r: any) => r.status === 'approved').length,
        rejected: reqData.filter((r: any) => r.status === 'rejected').length,
      });

      // Also update history if in detailed view
      if (selectedEmployeeId) {
        fetchEmployeeDetails(selectedEmployeeId);
      }
    } catch (error: any) {
      console.error(`Error ${action} leave:`, error);
      alert(error.response?.data?.detail || `Failed to ${action} leave`);
    }
  };

  const fetchEmployeeDetails = async (empId: number) => {
    try {
      setLoadingDetails(true);
      const year = new Date().getFullYear();

      const [histRes, balRes] = await Promise.allSettled([
        api.get(`/hrms/leaves/history/${empId}`),
        api.get(`/hrms/leaves/balance/${empId}/${year}`)
      ]);

      if (histRes.status === 'fulfilled') setEmployeeHistory(histRes.value.data);
      if (balRes.status === 'fulfilled') setEmployeeBalance(balRes.value.data);

    } catch (error: any) {
      console.error("Error fetching details:", error.response?.data?.detail || error.message);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleEmployeeClick = (empId: number) => {
    setSelectedEmployeeId(empId);
    fetchEmployeeDetails(empId);
  };

  const handleBack = () => {
    setSelectedEmployeeId(null);
    setEmployeeHistory([]);
    setEmployeeBalance([]);
  };

  // Helper to get employee info
  const getEmployee = (id: number) => employeesMap[id] || { first_name: 'Unknown', last_name: 'Employee', designation: '-' };

  // Helper for status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-orange-100 text-orange-800';
    }
  };

  const filteredRequests = requests.filter(req => {
    if (filterStatus === 'All Requests') return true;
    return (req.status || '').toLowerCase() === filterStatus.toLowerCase();
  });

  // --- DETAIL VIEW ---
  if (selectedEmployeeId) {
    const emp = getEmployee(selectedEmployeeId);
    return (
      <div className="p-6 md:p-8 h-full flex flex-col animate-fade-in">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={handleBack}
            className="flex items-center justify-center size-10 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors shadow-sm"
          >
            <Icon name="arrow_back" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{emp.first_name} {emp.last_name}'s Leaves</h2>
            <p className="text-sm text-gray-500">History and Balance Overview</p>
          </div>
        </div>

        {loadingDetails ? (
          <div className="p-12 text-center text-gray-500">Loading details...</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Balance Card */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                  <Icon name="account_balance_wallet" /> Leave Balance ({new Date().getFullYear()})
                </h4>
                {employeeBalance.length > 0 ? (
                  <div className="space-y-4">
                    {employeeBalance.map((bal, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="font-medium text-gray-700">{bal.leave_type}</span>
                        <div className="text-right">
                          <span className="text-lg font-bold text-primary">{bal.balance}</span>
                          <span className="text-xs text-gray-500 block">Available</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic">No balance record found.</p>
                )}
              </div>
            </div>

            {/* History Table */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                  <h4 className="font-bold text-gray-700">Leave History</h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-white border-b border-gray-200 text-gray-500 font-semibold">
                      <tr>
                        <th className="px-6 py-3">Type</th>
                        <th className="px-6 py-3">Dates</th>
                        <th className="px-6 py-3">Days</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {employeeHistory.length === 0 ? (
                        <tr><td colSpan={5} className="p-6 text-center text-gray-500">No leave history found.</td></tr>
                      ) : (
                        employeeHistory.map((req) => (
                          <tr key={req.leave_id}>
                            <td className="px-6 py-4 font-medium">{req.leave_type_name}</td>
                            <td className="px-6 py-4 text-gray-600">
                              {new Date(req.start_date).toLocaleDateString()} - {new Date(req.end_date).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4">{req.total_days}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(req.status)} capitalize`}>
                                {req.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              {req.status === 'pending' ? (
                                <div className="flex justify-end gap-2">
                                  <button
                                    onClick={() => handleApproveReject(req.leave_id, 'approve')}
                                    className="size-8 rounded-lg bg-green-50 text-green-600 flex items-center justify-center hover:bg-green-100 transition-colors shadow-sm"
                                    title="Approve"
                                  >
                                    <Icon name="check" className="text-lg" />
                                  </button>
                                  <button
                                    onClick={() => handleApproveReject(req.leave_id, 'reject')}
                                    className="size-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100 transition-colors shadow-sm"
                                    title="Reject"
                                  >
                                    <Icon name="close" className="text-lg" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-gray-400 text-xs italic">Completed</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- LIST VIEW ---
  return (
    <div className="p-6 md:p-8 h-full flex flex-col gap-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Leave Requests</h2>
          <p className="text-gray-500 mt-1">Manage and review employee leave applications.</p>
        </div>
        <div className="flex gap-2">
          <button className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-colors shadow-sm">
            <Icon name="add" /> Assign Leave
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-gray-500 text-xs font-bold uppercase">Total</p>
          <p className="text-2xl font-black text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 shadow-sm">
          <p className="text-orange-600 text-xs font-bold uppercase">Pending</p>
          <p className="text-2xl font-black text-orange-700">{stats.pending}</p>
        </div>
        <div className="bg-green-50 p-4 rounded-xl border border-green-100 shadow-sm">
          <p className="text-green-600 text-xs font-bold uppercase">Approved</p>
          <p className="text-2xl font-black text-green-700">{stats.approved}</p>
        </div>
        <div className="bg-red-50 p-4 rounded-xl border border-red-100 shadow-sm">
          <p className="text-red-600 text-xs font-bold uppercase">Rejected</p>
          <p className="text-2xl font-black text-red-700">{stats.rejected}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-gray-200">
        {['All Requests', 'Pending', 'Approved', 'Rejected'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilterStatus(tab)}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${filterStatus === tab ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Requests Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
              <tr>
                <th className="px-6 py-4">Employee</th>
                <th className="px-6 py-4">Leave Type</th>
                <th className="px-6 py-4">Duration</th>
                <th className="px-6 py-4">Days</th>
                <th className="px-6 py-4">Reason</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-gray-500">Loading requests...</td></tr>
              ) : filteredRequests.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-gray-500">No requests found.</td></tr>
              ) : (
                filteredRequests.map((req) => {
                  const emp = getEmployee(req.employee_id);
                  const avatar = `https://ui-avatars.com/api/?name=${emp.first_name}+${emp.last_name}&background=random&color=fff`;

                  return (
                    <tr key={req.leave_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 cursor-pointer" onClick={() => handleEmployeeClick(req.employee_id)}>
                        <div className="flex items-center gap-3">
                          <img src={avatar} alt="" className="size-9 rounded-full object-cover border border-gray-200" />
                          <div>
                            <p className="font-semibold text-gray-900 hover:text-primary transition-colors">{emp.first_name} {emp.last_name}</p>
                            <p className="text-xs text-gray-500">{emp.designation}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-700">{req.leave_type_name}</td>
                      <td className="px-6 py-4 text-gray-500">
                        {new Date(req.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - {new Date(req.end_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </td>
                      <td className="px-6 py-4 text-gray-700 font-medium">{req.total_days}</td>
                      <td className="px-6 py-4 text-gray-500 truncate max-w-[150px]" title={req.reason}>{req.reason}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(req.status)} capitalize`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {req.status === 'pending' ? (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleApproveReject(req.leave_id, 'approve')}
                              className="size-8 rounded-lg bg-green-50 text-green-600 flex items-center justify-center hover:bg-green-100 transition-colors shadow-sm"
                              title="Approve"
                            >
                              <Icon name="check" className="text-lg" />
                            </button>
                            <button
                              onClick={() => handleApproveReject(req.leave_id, 'reject')}
                              className="size-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100 transition-colors shadow-sm"
                              title="Reject"
                            >
                              <Icon name="close" className="text-lg" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs italic">Completed</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
