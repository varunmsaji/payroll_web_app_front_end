// Employee Dashboard - Premium mobile-style home screen
import React, { useEffect, useState } from 'react';
import { Icon } from '../../Icon';
import { useAuth } from '../../../lib/auth';
import api from '../../../lib/api';

interface TodayAttendance {
    attendance_id: number | null;
    check_in: string | null;
    check_out: string | null;
    status: string;
    work_hours: number | null;
}

interface ShiftDetails {
    shift_name: string;
    start_time: string;
    end_time: string;
}

export const EmployeeDashboard: React.FC = () => {
    const { user } = useAuth();
    const [todayAttendance, setTodayAttendance] = useState<TodayAttendance>({
        attendance_id: null,
        check_in: null,
        check_out: null,
        status: 'not_checked_in',
        work_hours: null,
    });
    const [shiftDetails, setShiftDetails] = useState<ShiftDetails | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isPunching, setIsPunching] = useState(false);
    const [pendingLeaves, setPendingLeaves] = useState(0);

    const today = new Date();
    const formattedDate = today.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
    });

    useEffect(() => {
        fetchData();
    }, [user?.employee_id]);

    const fetchData = async () => {
        if (!user?.employee_id) {
            setIsLoading(false);
            return;
        }

        try {
            // Fetch today's attendance
            const attendanceRes = await api.get(`/hrms/attendance/employee/${user.employee_id}/today`);
            if (attendanceRes.data) {
                setTodayAttendance({
                    attendance_id: attendanceRes.data.attendance_id,
                    check_in: attendanceRes.data.check_in,
                    check_out: attendanceRes.data.check_out,
                    status: attendanceRes.data.status || 'not_checked_in',
                    work_hours: attendanceRes.data.net_hours || attendanceRes.data.work_hours,
                });
            }

            // Fetch shift details
            try {
                const shiftRes = await api.get(`/hrms/shifts/employee/${user.employee_id}`);
                if (shiftRes.data) {
                    setShiftDetails({
                        shift_name: shiftRes.data.shift_name,
                        start_time: shiftRes.data.start_time,
                        end_time: shiftRes.data.end_time,
                    });
                }
            } catch (e) {
                // Use default shift if not found
                setShiftDetails({
                    shift_name: 'General Shift',
                    start_time: '09:00:00',
                    end_time: '18:00:00',
                });
            }

            // Fetch pending leaves count
            const leavesRes = await api.get(`/hrms/leaves?employee_id=${user.employee_id}&status=pending`);
            if (Array.isArray(leavesRes.data)) {
                setPendingLeaves(leavesRes.data.length);
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handlePunch = async () => {
        if (!user?.employee_id || isPunching) return;

        setIsPunching(true);
        try {
            if (!todayAttendance.check_in) {
                // Check In
                await api.post(`/hrms/attendance/check-in/${user.employee_id}`);
            } else if (!todayAttendance.check_out) {
                // Check Out
                await api.post(`/hrms/attendance/check-out/${user.employee_id}`);
            }
            await fetchData();
        } catch (error: any) {
            console.error('Punch error:', error);
            alert(error.response?.data?.detail || 'Failed to punch');
        } finally {
            setIsPunching(false);
        }
    };

    const formatTime = (time: string | null) => {
        if (!time) return '--:--';
        const [hours, minutes] = time.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes.padStart(2, '0')} ${ampm}`;
    };

    const formatHours = (hours: number | null) => {
        if (!hours) return '00:00';
        const h = Math.floor(hours);
        const m = Math.round((hours - h) * 60);
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    };

    const getStatusBadge = () => {
        if (!todayAttendance.check_in) {
            return { text: 'Not Checked In', color: 'bg-slate-100 text-slate-600' };
        }
        if (todayAttendance.status === 'late') {
            return { text: 'Late', color: 'bg-amber-100 text-amber-700' };
        }
        return { text: 'On Time', color: 'bg-green-100 text-green-700' };
    };

    const getPunchButtonState = () => {
        if (!todayAttendance.check_in) {
            return { text: 'PUNCH IN', subtitle: shiftDetails ? formatTime(shiftDetails.start_time) : '09:00 AM' };
        }
        if (!todayAttendance.check_out) {
            return { text: 'PUNCH OUT', subtitle: shiftDetails ? formatTime(shiftDetails.end_time) : '06:00 PM' };
        }
        return { text: 'COMPLETED', subtitle: 'Great job!' };
    };

    const statusBadge = getStatusBadge();
    const punchState = getPunchButtonState();
    const isCompleted = !!todayAttendance.check_in && !!todayAttendance.check_out;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto p-6 space-y-6">
            {/* Date & Status Header */}
            <div>
                <div className="flex items-baseline justify-between mb-1">
                    <h1 className="text-2xl font-bold text-slate-900">{formattedDate}</h1>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadge.color}`}>
                        {statusBadge.text}
                    </span>
                </div>
                {shiftDetails && (
                    <div className="flex items-center text-slate-500 text-sm font-medium gap-2">
                        <Icon name="schedule" className="text-primary text-lg" />
                        <span>Shift: {formatTime(shiftDetails.start_time)} - {formatTime(shiftDetails.end_time)}</span>
                    </div>
                )}
            </div>

            {/* Central Attendance Card */}
            <div className="bg-white rounded-2xl p-6 shadow-lg relative overflow-hidden">
                {/* Background decorative element */}
                <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none"></div>

                <div className="flex flex-col items-center justify-center text-center gap-6 relative z-10">
                    {/* Status Text */}
                    <div className="space-y-1">
                        <p className="text-slate-500 text-sm font-medium">Current Status</p>
                        <h3 className="text-slate-900 text-xl font-bold">
                            {!todayAttendance.check_in ? 'Not Checked In' :
                                !todayAttendance.check_out ? 'Checked In' : 'Checked Out'}
                        </h3>
                    </div>

                    {/* Hero Punch Button */}
                    <div className="relative">
                        {/* Ripple effect */}
                        {!isCompleted && (
                            <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping"></div>
                        )}
                        <button
                            onClick={handlePunch}
                            disabled={isCompleted || isPunching}
                            className={`relative flex flex-col items-center justify-center w-40 h-40 rounded-full text-white shadow-xl transition-transform active:scale-95 ${isCompleted
                                    ? 'bg-gradient-to-b from-green-400 to-green-600 cursor-default'
                                    : 'bg-gradient-to-b from-[#3b9eff] to-[#137fec] hover:shadow-2xl'
                                }`}
                        >
                            {isPunching ? (
                                <div className="animate-spin rounded-full h-10 w-10 border-4 border-white border-t-transparent"></div>
                            ) : (
                                <>
                                    <Icon name={isCompleted ? 'check_circle' : 'touch_app'} className="text-4xl mb-1" />
                                    <span className="text-lg font-bold tracking-wide">{punchState.text}</span>
                                    <span className="text-xs opacity-80 mt-1 font-medium">{punchState.subtitle}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center text-center gap-1">
                    <div className="p-2 bg-blue-50 rounded-lg text-primary mb-1">
                        <Icon name="login" className="text-xl" />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">Clock In</span>
                    <span className="text-slate-900 font-bold text-lg">{formatTime(todayAttendance.check_in)}</span>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center text-center gap-1">
                    <div className="p-2 bg-orange-50 rounded-lg text-orange-500 mb-1">
                        <Icon name="logout" className="text-xl" />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">Clock Out</span>
                    <span className="text-slate-900 font-bold text-lg">{formatTime(todayAttendance.check_out)}</span>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center text-center gap-1">
                    <div className="p-2 bg-purple-50 rounded-lg text-purple-500 mb-1">
                        <Icon name="hourglass_top" className="text-xl" />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">Total Hrs</span>
                    <span className="text-slate-900 font-bold text-lg">{formatHours(todayAttendance.work_hours)}</span>
                </div>
            </div>

            {/* Secondary Actions */}
            <div className="grid grid-cols-2 gap-4">
                <button className="group flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm border border-slate-100 hover:border-primary/50 transition-all text-left">
                    <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                        <Icon name="face" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900">Face Scan</span>
                        <span className="text-xs text-slate-500">Verify ID</span>
                    </div>
                </button>
                <button className="group flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm border border-slate-100 hover:border-primary/50 transition-all text-left">
                    <div className="w-10 h-10 rounded-full bg-teal-50 flex items-center justify-center text-teal-600 group-hover:scale-110 transition-transform">
                        <Icon name="map" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900">Geo Log</span>
                        <span className="text-xs text-slate-500">Location Check</span>
                    </div>
                </button>
            </div>

            {/* Pending Leaves Alert */}
            {pendingLeaves > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-4">
                    <div className="bg-amber-100 rounded-full p-2">
                        <Icon name="info" className="text-amber-600" />
                    </div>
                    <div>
                        <p className="font-medium text-amber-800">
                            {pendingLeaves} Leave Request{pendingLeaves > 1 ? 's' : ''} Pending
                        </p>
                        <p className="text-sm text-amber-600">Waiting for approval from your manager</p>
                    </div>
                </div>
            )}
        </div>
    );
};
