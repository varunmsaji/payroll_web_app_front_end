import React, { useEffect, useState } from "react";
import { Icon } from '../Icon';
import api from '../../lib/api';

// --- Interfaces ---

interface PayrollPolicy {
  id?: number;
  late_grace_minutes: number;
  late_lop_threshold_minutes: number;
  early_exit_grace_minutes: number;
  early_exit_lop_threshold_minutes: number;
  overtime_enabled: boolean;
  overtime_multiplier: number;
  holiday_double_pay: boolean;
  weekend_paid_only_if_worked: boolean;
  night_shift_allowance: number;
  is_active: boolean;
  created_at: string;
}

interface AttendancePolicy {
  id?: number;
  late_grace_minutes: number;
  early_exit_grace_minutes: number;
  full_day_fraction: number;
  half_day_fraction: number;
  night_shift_enabled: boolean;
  overtime_enabled: boolean;
  is_active: boolean;
  created_at: string;
}

interface ToastState {
  show: boolean;
  msg: string;
  type: 'success' | 'error';
}

// --- Helper Components ---

const Toast: React.FC<ToastState> = ({ msg, type, show }) => {
  if (!show) return null;
  return (
    <div className={`fixed top-24 right-6 z-50 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-in border ${type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
      }`}>
      <Icon name={type === 'success' ? 'check_circle' : 'error'} className="text-lg" />
      <p className="text-sm font-bold">{msg}</p>
    </div>
  );
};

const formatDate = (dateStr?: string) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const Toggle: React.FC<{ label: string, checked: boolean, onChange: (v: boolean) => void }> = ({ label, checked, onChange }) => (
  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
    <span className="text-sm font-medium text-gray-700">{label}</span>
    <button
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${checked ? 'bg-primary' : 'bg-gray-300'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  </div>
);

const InputField: React.FC<{ label: string, value: number, onChange: (v: number) => void, type?: string, suffix?: string, step?: string }> = ({ label, value, onChange, type = "number", suffix, step }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">{label}</label>
    <div className="relative">
      <input
        type={type}
        step={step}
        value={value ?? ''}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="block w-full rounded-lg border border-gray-300 focus:border-primary focus:ring-primary sm:text-sm py-2 px-3 transition-shadow"
      />
      {suffix && (
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <span className="text-gray-500 sm:text-sm">{suffix}</span>
        </div>
      )}
    </div>
  </div>
);

const Slider: React.FC<{ label: string, value: number, onChange: (v: number) => void }> = ({ label, value, onChange }) => (
  <div className="flex flex-col gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
    <div className="flex justify-between">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <span className="text-sm font-bold text-primary">{value}</span>
    </div>
    <input
      type="range"
      min="0.1"
      max="1.0"
      step="0.1"
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer accent-primary"
    />
  </div>
);

const StatusBadge: React.FC<{ active: boolean }> = ({ active }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
    {active ? 'Active' : 'Inactive'}
  </span>
);


// ====================================================================
// 1. Payroll Policy View (Settings Editor)
// ====================================================================

export const PayrollPolicyView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastState, setToastState] = useState<ToastState>({ show: false, msg: '', type: 'success' });
  const [payrollPolicy, setPayrollPolicy] = useState<PayrollPolicy | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToastState({ show: true, msg, type });
    setTimeout(() => setToastState(prev => ({ ...prev, show: false })), 3000);
  };

  useEffect(() => {
    const fetchPayrollPolicy = async () => {
      setLoading(true);
      try {
        const res = await api.get('/hrms/settings/payroll-policy');
        setPayrollPolicy(res.data);
      } catch (error: any) {
        showToast(error.response?.data?.detail || "Failed to load payroll policy", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchPayrollPolicy();
  }, []);

  const savePayrollPolicy = async () => {
    if (!payrollPolicy) return;
    setSaving(true);
    try {
      const res = await api.put('/hrms/settings/payroll-policy', payrollPolicy);
      showToast("Payroll policy updated", "success");
      setPayrollPolicy(res.data);
    } catch (error: any) {
      showToast(error.response?.data?.detail || "Failed to update policy", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8">
      <Toast {...toastState} />
      <h2 className="text-3xl font-black text-gray-900 tracking-tight">Payroll Policy</h2>
      <p className="text-gray-500 mt-1 mb-8">Manage global configurations for payroll calculations.</p>

      {loading ? (
        <div className="text-center p-10 text-gray-500">Loading Policy...</div>
      ) : payrollPolicy ? (
        <div className="max-w-4xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Payroll Configuration</h3>
              <p className="text-xs text-gray-500 mt-1">Last Updated: {formatDate(payrollPolicy.created_at)}</p>
            </div>
            <StatusBadge active={payrollPolicy.is_active} />
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            <div className="space-y-6">
              <h4 className="text-xs font-bold text-gray-400 uppercase border-b pb-2">Time Deductions</h4>
              <InputField label="Late Grace Period" value={payrollPolicy.late_grace_minutes} onChange={v => setPayrollPolicy({ ...payrollPolicy, late_grace_minutes: v })} suffix="min" />
              <InputField label="Late LOP Threshold" value={payrollPolicy.late_lop_threshold_minutes} onChange={v => setPayrollPolicy({ ...payrollPolicy, late_lop_threshold_minutes: v })} suffix="min" />
              <InputField label="Early Exit Grace" value={payrollPolicy.early_exit_grace_minutes} onChange={v => setPayrollPolicy({ ...payrollPolicy, early_exit_grace_minutes: v })} suffix="min" />
              <InputField label="Early Exit LOP Threshold" value={payrollPolicy.early_exit_lop_threshold_minutes} onChange={v => setPayrollPolicy({ ...payrollPolicy, early_exit_lop_threshold_minutes: v })} suffix="min" />
            </div>
            <div className="space-y-6">
              <h4 className="text-xs font-bold text-gray-400 uppercase border-b pb-2">Allowances & OT</h4>
              <div className="space-y-3">
                <Toggle label="Enable Overtime" checked={payrollPolicy.overtime_enabled} onChange={v => setPayrollPolicy({ ...payrollPolicy, overtime_enabled: v })} />
                {payrollPolicy.overtime_enabled && (
                  <InputField label="Overtime Multiplier" step="0.1" value={payrollPolicy.overtime_multiplier} onChange={v => setPayrollPolicy({ ...payrollPolicy, overtime_multiplier: v })} suffix="x Rate" />
                )}
              </div>
              <InputField label="Night Shift Allowance" value={payrollPolicy.night_shift_allowance} onChange={v => setPayrollPolicy({ ...payrollPolicy, night_shift_allowance: v })} suffix="₹" />
              <div className="space-y-3 pt-2">
                <Toggle label="Double Pay on Holidays" checked={payrollPolicy.holiday_double_pay} onChange={v => setPayrollPolicy({ ...payrollPolicy, holiday_double_pay: v })} />
                <Toggle label="Pay Weekend Only If Worked" checked={payrollPolicy.weekend_paid_only_if_worked} onChange={v => setPayrollPolicy({ ...payrollPolicy, weekend_paid_only_if_worked: v })} />
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end">
            <button
              onClick={savePayrollPolicy}
              disabled={saving}
              className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-6 py-2.5 rounded-lg font-bold text-sm shadow-sm transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {saving ? <Icon name="sync" className="animate-spin" /> : <Icon name="save" />}
              Save Changes
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center p-10 text-gray-500">Could not load policy.</div>
      )}
    </div>
  );
};


// ====================================================================
// 2. Attendance Policy View (Settings Editor)
// ====================================================================

export const AttendancePolicyView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastState, setToastState] = useState<ToastState>({ show: false, msg: '', type: 'success' });
  const [attendancePolicy, setAttendancePolicy] = useState<AttendancePolicy | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToastState({ show: true, msg, type });
    setTimeout(() => setToastState(prev => ({ ...prev, show: false })), 3000);
  };

  useEffect(() => {
    const fetchAttendancePolicy = async () => {
      setLoading(true);
      try {
        const res = await api.get('/hrms/settings/attendance-policy');
        setAttendancePolicy(res.data);
      } catch (error: any) {
        showToast(error.response?.data?.detail || "Failed to load attendance policy", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchAttendancePolicy();
  }, []);

  const saveAttendancePolicy = async () => {
    if (!attendancePolicy) return;
    setSaving(true);
    try {
      const res = await api.put('/hrms/settings/attendance-policy', attendancePolicy);
      showToast("Attendance policy updated", "success");
      setAttendancePolicy(res.data);
    } catch (error: any) {
      showToast(error.response?.data?.detail || "Failed to update policy", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 animate-fade-in">
      <Toast {...toastState} />
      <h2 className="text-3xl font-black text-gray-900 tracking-tight">Attendance Policy</h2>
      <p className="text-gray-500 mt-1 mb-8">Define rules for daily attendance calculations.</p>

      {loading ? (
        <div className="text-center p-10 text-gray-500">Loading Policy...</div>
      ) : attendancePolicy ? (
        <div className="max-w-4xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Attendance Rules</h3>
              <p className="text-xs text-gray-500 mt-1">Last Updated: {formatDate(attendancePolicy.created_at)}</p>
            </div>
            <StatusBadge active={attendancePolicy.is_active} />
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            <div className="space-y-6">
              <h4 className="text-xs font-bold text-gray-400 uppercase border-b pb-2">Grace Periods</h4>
              <InputField label="Late Entry Grace" value={attendancePolicy.late_grace_minutes} onChange={v => setAttendancePolicy({ ...attendancePolicy, late_grace_minutes: v })} suffix="min" />
              <InputField label="Early Exit Grace" value={attendancePolicy.early_exit_grace_minutes} onChange={v => setAttendancePolicy({ ...attendancePolicy, early_exit_grace_minutes: v })} suffix="min" />
            </div>
            <div className="space-y-6">
              <h4 className="text-xs font-bold text-gray-400 uppercase border-b pb-2">Day Calculations</h4>
              <Slider label="Full Day Present Fraction" value={attendancePolicy.full_day_fraction} onChange={v => setAttendancePolicy({ ...attendancePolicy, full_day_fraction: v })} />
              <Slider label="Half Day Present Fraction" value={attendancePolicy.half_day_fraction} onChange={v => setAttendancePolicy({ ...attendancePolicy, half_day_fraction: v })} />
            </div>
            <div className="col-span-1 md:col-span-2 space-y-4 pt-4 border-t border-gray-100">
              <h4 className="text-xs font-bold text-gray-400 uppercase">Features Enabled</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Toggle label="Enable Night Shift Tracking" checked={attendancePolicy.night_shift_enabled} onChange={v => setAttendancePolicy({ ...attendancePolicy, night_shift_enabled: v })} />
                <Toggle label="Enable Overtime Tracking" checked={attendancePolicy.overtime_enabled} onChange={v => setAttendancePolicy({ ...attendancePolicy, overtime_enabled: v })} />
              </div>
            </div>
          </div>

          <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end">
            <button
              onClick={saveAttendancePolicy}
              disabled={saving}
              className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-6 py-2.5 rounded-lg font-bold text-sm shadow-sm transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {saving ? <Icon name="sync" className="animate-spin" /> : <Icon name="save" />}
              Save Changes
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center p-10 text-gray-500">Could not load policy.</div>
      )}
    </div>
  );
};
