// My Leaves - Premium leave management with balance cards
import React, { useEffect, useState, useCallback } from 'react';
import { Icon } from '../../Icon';
import { useAuth } from '../../../lib/auth';
import api from '../../../lib/api';

interface Leave {
    leave_id: number;
    leave_type: string;
    start_date: string;
    end_date: string;
    reason: string;
    status: string;
    created_at: string;
}

interface LeaveBalance {
    leave_type: string;
    total: number;
    used: number;
    remaining: number;
}

const LEAVE_TYPES = ['Annual', 'Sick', 'Casual', 'Unpaid'];
const LEAVE_ICONS: Record<string, { icon: string; bgColor: string; textColor: string }> = {
    'Annual': { icon: 'beach_access', bgColor: 'bg-blue-50', textColor: 'text-blue-600' },
    'Casual': { icon: 'beach_access', bgColor: 'bg-blue-50', textColor: 'text-blue-600' },
    'Sick': { icon: 'sick', bgColor: 'bg-rose-50', textColor: 'text-rose-600' },
    'Earned': { icon: 'work_history', bgColor: 'bg-teal-50', textColor: 'text-teal-600' },
    'Unpaid': { icon: 'money_off', bgColor: 'bg-slate-50', textColor: 'text-slate-600' },
};

export const MyLeavesView: React.FC = () => {
    const { user } = useAuth();
    const [leaves, setLeaves] = useState<Leave[]>([]);
    const [balances, setBalances] = useState<LeaveBalance[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form state
    const [formData, setFormData] = useState({
        leaveType: 'Annual',
        startDate: '',
        endDate: '',
        reason: '',
    });

    const fetchData = useCallback(async () => {
        if (!user?.employee_id) return;

        setIsLoading(true);
        try {
            // Fetch leave requests
            const leavesRes = await api.get(`/hrms/leaves?employee_id=${user.employee_id}`);
            const leavesData = Array.isArray(leavesRes.data) ? leavesRes.data : [];
            leavesData.sort((a: Leave, b: Leave) =>
                new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            setLeaves(leavesData);

            // Fetch leave balances
            const year = new Date().getFullYear();
            try {
                const balanceRes = await api.get(`/hrms/leaves/balance/${user.employee_id}/${year}`);
                if (balanceRes.data && typeof balanceRes.data === 'object') {
                    // Convert balance object to array
                    const balanceArray: LeaveBalance[] = Object.entries(balanceRes.data).map(([type, data]: [string, any]) => ({
                        leave_type: type,
                        total: data.total || 0,
                        used: data.used || 0,
                        remaining: data.remaining || data.total - data.used || 0,
                    }));
                    setBalances(balanceArray);
                }
            } catch (e) {
                // Use default balances if not available
                setBalances([
                    { leave_type: 'Annual', total: 15, used: 0, remaining: 15 },
                    { leave_type: 'Sick', total: 10, used: 0, remaining: 10 },
                    { leave_type: 'Casual', total: 5, used: 0, remaining: 5 },
                ]);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setIsLoading(false);
        }
    }, [user?.employee_id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.startDate || !formData.endDate || !formData.reason.trim()) {
            alert('Please fill all required fields');
            return;
        }

        setIsSubmitting(true);
        try {
            await api.post('/hrms/leaves', {
                employee_id: user?.employee_id,
                leave_type: formData.leaveType,
                start_date: formData.startDate,
                end_date: formData.endDate,
                reason: formData.reason.trim(),
            });
            setShowModal(false);
            setFormData({ leaveType: 'Annual', startDate: '', endDate: '', reason: '' });
            await fetchData();
        } catch (error: any) {
            alert(error.response?.data?.detail || 'Failed to apply for leave');
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const calculateDays = (start: string, end: string) => {
        const startDate = new Date(start);
        const endDate = new Date(end);
        return Math.ceil(Math.abs(endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    };

    const getStatusConfig = (status: string) => {
        switch (status) {
            case 'approved':
                return { text: 'Approved', bgColor: 'bg-green-100', textColor: 'text-green-700', iconBg: 'bg-green-50', iconColor: 'text-green-600', icon: 'check_circle' };
            case 'rejected':
                return { text: 'Rejected', bgColor: 'bg-red-100', textColor: 'text-red-700', iconBg: 'bg-red-50', iconColor: 'text-red-600', icon: 'cancel' };
            default:
                return { text: 'Pending', bgColor: 'bg-orange-100', textColor: 'text-orange-700', iconBg: 'bg-orange-50', iconColor: 'text-orange-600', icon: 'hourglass_top' };
        }
    };

    const totalAvailable = balances.reduce((sum, b) => sum + b.remaining, 0);
    const pendingCount = leaves.filter(l => l.status === 'pending').length;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto p-6 pb-24 space-y-6">
            {/* Summary Section */}
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-start justify-between mb-2">
                        <span className="text-primary bg-primary/10 p-2 rounded-lg">
                            <Icon name="calendar_month" />
                        </span>
                        <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                            Year {new Date().getFullYear()}
                        </span>
                    </div>
                    <p className="text-slate-500 text-sm font-medium">Total Available</p>
                    <p className="text-2xl font-bold text-slate-900">{totalAvailable} <span className="text-sm font-normal text-slate-400">days</span></p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-start justify-between mb-2">
                        <span className="text-orange-500 bg-orange-500/10 p-2 rounded-lg">
                            <Icon name="history_edu" />
                        </span>
                    </div>
                    <p className="text-slate-500 text-sm font-medium">Pending Requests</p>
                    <p className="text-2xl font-bold text-slate-900">{pendingCount} <span className="text-sm font-normal text-slate-400">request{pendingCount !== 1 ? 's' : ''}</span></p>
                </div>
            </div>

            {/* Balance Cards */}
            <section className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">My Balances</h2>
                {balances.map((balance) => {
                    const config = LEAVE_ICONS[balance.leave_type] || LEAVE_ICONS['Annual'];
                    const percentage = balance.total > 0 ? (balance.used / balance.total) * 100 : 0;

                    return (
                        <div key={balance.leave_type} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full ${config.bgColor} flex items-center justify-center ${config.textColor}`}>
                                        <Icon name={config.icon} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-base">{balance.leave_type} Leave</h3>
                                        <p className="text-xs text-slate-500">Paid time off</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className={`block text-2xl font-bold ${config.textColor}`}>{balance.remaining}</span>
                                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">Left</span>
                                </div>
                            </div>

                            {/* Progress Bar */}
                            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mb-4">
                                <div
                                    className={`h-full rounded-full ${config.textColor.replace('text-', 'bg-')}`}
                                    style={{ width: `${percentage}%` }}
                                ></div>
                            </div>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                                <div className="text-center border-r border-slate-100">
                                    <p className="text-xs text-slate-500 mb-0.5">Total</p>
                                    <p className="font-semibold text-slate-900">{balance.total}</p>
                                </div>
                                <div className="text-center border-r border-slate-100">
                                    <p className="text-xs text-slate-500 mb-0.5">Used</p>
                                    <p className="font-semibold text-slate-900">{balance.used}</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-xs text-slate-500 mb-0.5">Remaining</p>
                                    <p className={`font-semibold ${config.textColor}`}>{balance.remaining}</p>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </section>

            {/* Recent History */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900">Recent Requests</h2>
                </div>

                {leaves.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 text-center border border-slate-100">
                        <Icon name="flight_takeoff" className="text-4xl text-slate-300 mb-2" />
                        <p className="text-slate-500">No leave requests yet</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {leaves.slice(0, 5).map((leave) => {
                            const config = getStatusConfig(leave.status);

                            return (
                                <div key={leave.leave_id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
                                    <div className="flex items-start justify-between">
                                        <div className="flex gap-4">
                                            <div className={`w-12 h-12 rounded-xl ${config.iconBg} flex items-center justify-center ${config.iconColor}`}>
                                                <Icon name={config.icon} />
                                            </div>
                                            <div>
                                                <h4 className="text-base font-bold text-slate-900">
                                                    {formatDate(leave.start_date)} - {formatDate(leave.end_date)}
                                                </h4>
                                                <p className="text-sm text-slate-500 mt-0.5">
                                                    {leave.leave_type} Leave • {calculateDays(leave.start_date, leave.end_date)} Days
                                                </p>
                                            </div>
                                        </div>
                                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.bgColor} ${config.textColor}`}>
                                            {config.text}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Floating Action Button */}
            <div className="fixed bottom-6 right-6 left-6 max-w-2xl mx-auto">
                <button
                    onClick={() => setShowModal(true)}
                    className="w-full h-14 bg-primary hover:bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 text-lg transition-all active:scale-[0.98]"
                >
                    <Icon name="add" />
                    Apply for Leave
                </button>
            </div>

            {/* Apply Leave Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
                        <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-slate-900">New Request</h3>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                                <Icon name="close" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-4 space-y-4">
                            {/* Leave Type */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Leave Type</label>
                                <select
                                    value={formData.leaveType}
                                    onChange={(e) => setFormData({ ...formData, leaveType: e.target.value })}
                                    className="w-full bg-slate-50 border-0 text-slate-900 rounded-xl px-4 py-4 text-base font-medium ring-1 ring-slate-200 focus:ring-2 focus:ring-primary focus:outline-none"
                                >
                                    {LEAVE_TYPES.map(type => (
                                        <option key={type} value={type}>{type}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Dates */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Start Date</label>
                                    <input
                                        type="date"
                                        value={formData.startDate}
                                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                        className="w-full bg-slate-50 border-0 text-slate-900 rounded-xl px-4 py-4 text-base ring-1 ring-slate-200 focus:ring-2 focus:ring-primary focus:outline-none"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">End Date</label>
                                    <input
                                        type="date"
                                        value={formData.endDate}
                                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                        className="w-full bg-slate-50 border-0 text-slate-900 rounded-xl px-4 py-4 text-base ring-1 ring-slate-200 focus:ring-2 focus:ring-primary focus:outline-none"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Duration Info */}
                            {formData.startDate && formData.endDate && (
                                <div className="bg-primary/5 rounded-lg p-3 flex items-center gap-3 border border-primary/10">
                                    <Icon name="info" className="text-primary" />
                                    <p className="text-sm text-slate-600">
                                        Total duration: <span className="font-bold text-slate-900">{calculateDays(formData.startDate, formData.endDate)} days</span>
                                    </p>
                                </div>
                            )}

                            {/* Reason */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">Reason</label>
                                <textarea
                                    value={formData.reason}
                                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                                    placeholder="Briefly explain why you are taking leave..."
                                    rows={3}
                                    className="w-full bg-slate-50 border-0 text-slate-900 rounded-xl px-4 py-4 text-base ring-1 ring-slate-200 focus:ring-2 focus:ring-primary focus:outline-none resize-none"
                                    required
                                />
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full bg-primary hover:bg-blue-600 text-white font-bold text-lg py-4 rounded-xl shadow-lg shadow-primary/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {isSubmitting ? 'Submitting...' : 'Submit Application'}
                                {!isSubmitting && <Icon name="send" />}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
