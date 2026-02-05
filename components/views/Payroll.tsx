import React, { useState, useEffect, useMemo } from 'react';
import { Icon } from '../Icon';
import api from '../../lib/api';

// --- Interfaces ---

interface PayrollRecord {
  payroll_id: number;
  employee_id: number;
  employee_name: string;
  designation: string;
  department: string;
  month: number;
  year: number;
  working_days: number;
  present_days: number;
  lop_days: number;
  gross_salary: number;
  net_salary: number;
  overtime_pay: number;
  lop_deduction: number;
  night_shift_allowance: number;
  status: 'generated' | 'paid' | 'pending';
  generated_at: string;
}

interface PayrollSlip {
  employee_id: number;
  employee_name: string;
  designation: string;
  join_date: string;
  month: number;
  year: number;
  basic_salary: number;
  hra: number;
  allowances: number;
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
  lop_days: number;
  lop_deduction: number;
  late_penalty: number;
  early_penalty: number;
  overtime_hours: number;
  overtime_pay: number;
  night_shift_count: number;
  night_shift_allowance: number;
  holiday_pay: number;
  professional_tax: number;
  income_tax: number;
}

export const Payroll: React.FC = () => {
  // --- State ---
  const [viewMode, setViewMode] = useState<'dashboard' | 'slip'>('dashboard');
  const [loading, setLoading] = useState(false);

  // Selectors
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [month, setMonth] = useState<number>(new Date().getMonth() + 1); // 1-12

  // Data
  const [payrollList, setPayrollList] = useState<PayrollRecord[]>([]);
  const [selectedSlip, setSelectedSlip] = useState<PayrollSlip | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // --- Effects ---
  useEffect(() => {
    if (viewMode === 'dashboard') {
      fetchPayrollList();
    }
  }, [year, month, viewMode]);

  // --- API Calls ---

  const fetchPayrollList = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hrms/payroll/month/list', { params: { year, month } });
      setPayrollList(res.data || []);
    } catch (error: any) {
      console.error("Fetch error:", error.response?.data?.detail || error.message);
      setPayrollList([]); // Clear on 404 or error
    } finally {
      setLoading(false);
    }
  };

  const fetchSlip = async (employeeId: number) => {
    setLoading(true);
    try {
      const res = await api.get(`/hrms/payroll/${employeeId}`, { params: { year, month } });
      setSelectedSlip(res.data);
      setViewMode('slip');
    } catch (error: any) {
      console.error("Slip fetch error:", error.response?.data?.detail || error.message);
    } finally {
      setLoading(false);
    }
  };

  const generatePayroll = async (employeeId?: number) => {
    const endpoint = employeeId ? 'generate' : 'generate-bulk';
    const payload = employeeId
      ? { employee_id: employeeId, year, month }
      : { year, month };

    if (!employeeId && !confirm(`Generate payroll for ALL employees for ${month}/${year}? This may take a moment.`)) return;

    setLoading(true);
    try {
      await api.post(`/hrms/payroll/${endpoint}`, payload);

      fetchPayrollList(); // Refresh
      if (employeeId) alert("Payroll recalculated successfully");
      else alert("Bulk payroll generation complete");
    } catch (error: any) {
      console.error("Generation error:", error);
      alert(error.response?.data?.detail || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  // --- Calculations ---

  const kpiStats = useMemo(() => {
    return {
      count: payrollList.length,
      gross: payrollList.reduce((sum, p) => sum + (p.gross_salary || 0), 0),
      net: payrollList.reduce((sum, p) => sum + (p.net_salary || 0), 0),
      ot: payrollList.reduce((sum, p) => sum + (p.overtime_pay || 0), 0),
      lop: payrollList.reduce((sum, p) => sum + (p.lop_deduction || 0), 0),
      night: payrollList.reduce((sum, p) => sum + (p.night_shift_allowance || 0), 0),
    };
  }, [payrollList]);

  const filteredList = payrollList.filter(p =>
    (p.employee_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (p.designation?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const formatCurrency = (val: number) => `₹${(val || 0).toLocaleString('en-IN')}`;

  // --- RENDER ---

  if (viewMode === 'slip' && selectedSlip) {
    return (
      <div className="p-6 md:p-8 h-full flex flex-col animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button onClick={() => setViewMode('dashboard')} className="p-2 rounded-lg bg-white border hover:bg-gray-50">
              <Icon name="arrow_back" />
            </button>
            <h2 className="text-2xl font-bold text-gray-900">Payslip: {selectedSlip.employee_name}</h2>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-bold hover:bg-gray-800">
            <Icon name="download" /> Download PDF
          </button>
        </div>

        <div className="max-w-3xl mx-auto w-full bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          {/* Slip Header */}
          <div className="bg-gray-50 p-6 border-b border-gray-200 flex justify-between items-center">
            <div>
              <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide">Confidential Pay Slip</h1>
              <p className="text-gray-500 text-sm mt-1">{new Date(0, selectedSlip.month - 1).toLocaleString('default', { month: 'long' })} {selectedSlip.year}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-bold text-gray-800">Payroll Inc.</p>
              <p className="text-gray-500">Employee ID: {selectedSlip.employee_id}</p>
              <p className="text-gray-500">{selectedSlip.designation}</p>
            </div>
          </div>

          {/* Slip Content */}
          <div className="p-8 grid grid-cols-2 gap-12">

            {/* Earnings */}
            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase mb-4 border-b pb-2">Earnings</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Basic Salary</span>
                  <span className="font-medium text-gray-900">{formatCurrency(selectedSlip.basic_salary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">House Rent Allowance</span>
                  <span className="font-medium text-gray-900">{formatCurrency(selectedSlip.hra)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Special Allowances</span>
                  <span className="font-medium text-gray-900">{formatCurrency(selectedSlip.allowances)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Overtime Pay ({selectedSlip.overtime_hours}h)</span>
                  <span className="font-medium text-blue-600">{formatCurrency(selectedSlip.overtime_pay)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Night Shift ({selectedSlip.night_shift_count} days)</span>
                  <span className="font-medium text-blue-600">{formatCurrency(selectedSlip.night_shift_allowance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Holiday Pay</span>
                  <span className="font-medium text-blue-600">{formatCurrency(selectedSlip.holiday_pay)}</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between font-bold">
                <span>Gross Earnings</span>
                <span>{formatCurrency(selectedSlip.gross_salary)}</span>
              </div>
            </div>

            {/* Deductions */}
            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase mb-4 border-b pb-2">Deductions</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Loss of Pay ({selectedSlip.lop_days} days)</span>
                  <span className="font-medium text-red-600">{formatCurrency(selectedSlip.lop_deduction)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Late Penalty</span>
                  <span className="font-medium text-red-600">{formatCurrency(selectedSlip.late_penalty)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Professional Tax</span>
                  <span className="font-medium text-gray-900">{formatCurrency(selectedSlip.professional_tax)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Income Tax (TDS)</span>
                  <span className="font-medium text-gray-900">{formatCurrency(selectedSlip.income_tax)}</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between font-bold">
                <span>Total Deductions</span>
                <span className="text-red-600">{formatCurrency(selectedSlip.total_deductions)}</span>
              </div>
            </div>
          </div>

          {/* Net Pay */}
          <div className="bg-primary/5 p-6 border-t border-primary/10 flex justify-between items-center">
            <div>
              <p className="text-sm text-gray-600">Net Payable Amount</p>
              <p className="text-xs text-gray-400">Paid directly to bank account</p>
            </div>
            <span className="text-3xl font-black text-primary">{formatCurrency(selectedSlip.net_salary)}</span>
          </div>
        </div>
      </div>
    );
  }

  // --- DASHBOARD RENDER ---
  return (
    <div className="p-6 md:p-8 h-full flex flex-col gap-6 animate-fade-in">

      {/* Header Controls */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Payroll Management</h2>
          <p className="text-gray-500 mt-1">Manage salaries, slips, and payout policies.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-gray-300">
            <select value={month} onChange={e => setMonth(+e.target.value)} className="border-none bg-transparent text-sm font-bold focus:ring-0 cursor-pointer">
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
              ))}
            </select>
            <select value={year} onChange={e => setYear(+e.target.value)} className="border-none bg-transparent text-sm font-bold focus:ring-0 cursor-pointer border-l border-gray-200">
              <option value="2024">2024</option>
              <option value="2025">2025</option>
            </select>
          </div>

          <button onClick={() => generatePayroll()} className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm">
            <Icon name="bolt" /> Run Bulk Payroll
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Employees Paid', val: kpiStats.count, color: 'text-gray-900', bg: 'bg-white' },
          { label: 'Total Gross', val: formatCurrency(kpiStats.gross), color: 'text-gray-900', bg: 'bg-white' },
          { label: 'Total Net', val: formatCurrency(kpiStats.net), color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Overtime Pay', val: formatCurrency(kpiStats.ot), color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Night Shift', val: formatCurrency(kpiStats.night), color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'LOP Deductions', val: formatCurrency(kpiStats.lop), color: 'text-red-600', bg: 'bg-red-50' },
        ].map((kpi, i) => (
          <div key={i} className={`${kpi.bg} p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-center`}>
            <p className="text-xs font-bold uppercase text-gray-500 mb-1">{kpi.label}</p>
            <p className={`text-lg font-black ${kpi.color} truncate`}>{kpi.val}</p>
          </div>
        ))}
      </div>

      {/* Main Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
        {/* Table Toolbar */}
        <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
          <div className="relative">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
            <input
              type="text"
              placeholder="Search employee..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary w-64"
            />
          </div>
          <span className="text-xs font-bold text-gray-500 uppercase">
            {filteredList.length} Records Found
          </span>
        </div>

        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm">
            <thead className="bg-white border-b border-gray-200 text-gray-500 font-semibold uppercase text-xs sticky top-0 z-10">
              <tr>
                <th className="px-6 py-4">Employee</th>
                <th className="px-6 py-4">Days</th>
                <th className="px-6 py-4">Gross</th>
                <th className="px-6 py-4">Net Salary</th>
                <th className="px-6 py-4">Overtime</th>
                <th className="px-6 py-4">LOP</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={8} className="p-12 text-center text-gray-500">Processing Payroll Data...</td></tr>
              ) : filteredList.length === 0 ? (
                <tr><td colSpan={8} className="p-12 text-center text-gray-500">No payroll records generated for {new Date(0, month - 1).toLocaleString('default', { month: 'long' })} {year}.</td></tr>
              ) : (
                filteredList.map((row) => (
                  <tr key={row.payroll_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-gray-900">{row.employee_name}</p>
                      <p className="text-xs text-gray-500">{row.designation}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col text-xs">
                        <span className="text-gray-900 font-bold">{row.present_days} / {row.working_days}</span>
                        <span className="text-red-500">LOP: {row.lop_days}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-600">{formatCurrency(row.gross_salary)}</td>
                    <td className="px-6 py-4 font-black text-gray-900">{formatCurrency(row.net_salary)}</td>
                    <td className="px-6 py-4 text-blue-600 font-medium">+{formatCurrency(row.overtime_pay)}</td>
                    <td className="px-6 py-4 text-red-500 font-medium">-{formatCurrency(row.lop_deduction)}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase bg-green-100 text-green-700">
                        Generated
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => fetchSlip(row.employee_id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-600 text-xs font-bold transition-colors"
                        >
                          <Icon name="visibility" className="text-sm" /> Slip
                        </button>
                        <button
                          onClick={() => generatePayroll(row.employee_id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                          title="Recalculate"
                        >
                          <Icon name="refresh" className="text-lg" />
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
  );
};
