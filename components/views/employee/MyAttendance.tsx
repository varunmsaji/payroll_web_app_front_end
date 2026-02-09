// My Attendance - Premium timeline-style attendance history
import React, { useEffect, useState, useCallback } from 'react';
import { Icon } from '../../Icon';
import { useAuth } from '../../../lib/auth';
import api from '../../../lib/api';

interface AttendanceRecord {
    attendance_id: number;
    date: string;
    check_in: string | null;
    check_out: string | null;
    status: string;
    work_hours: number | null;
    net_hours?: number | null;
}

interface MonthlySummary {
    present: number;
    absent: number;
    late: number;
    leave: number;
}

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const MyAttendanceView: React.FC = () => {
    const { user } = useAuth();
    const [records, setRecords] = useState<AttendanceRecord[]>([]);
    const [summary, setSummary] = useState<MonthlySummary>({ present: 0, absent: 0, late: 0, leave: 0 });
    const [isLoading, setIsLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    const fetchAttendance = useCallback(async () => {
        if (!user?.employee_id) return;

        setIsLoading(true);
        try {
            const response = await api.get(`/hrms/attendance?employee_id=${user.employee_id}`);
            const data = Array.isArray(response.data) ? response.data : [];

            // Filter by selected month/year
            const filtered = data.filter((r: AttendanceRecord) => {
                const date = new Date(r.date);
                return date.getMonth() === selectedMonth && date.getFullYear() === selectedYear;
            });

            // Sort by date descending
            filtered.sort((a: AttendanceRecord, b: AttendanceRecord) =>
                new Date(b.date).getTime() - new Date(a.date).getTime()
            );

            setRecords(filtered);

            // Calculate summary
            setSummary({
                present: filtered.filter((r: AttendanceRecord) => r.status === 'present').length,
                absent: filtered.filter((r: AttendanceRecord) => r.status === 'absent').length,
                late: filtered.filter((r: AttendanceRecord) => r.status === 'late').length,
                leave: filtered.filter((r: AttendanceRecord) => r.status === 'leave').length,
            });
        } catch (error) {
            console.error('Error fetching attendance:', error);
        } finally {
            setIsLoading(false);
        }
    }, [user?.employee_id, selectedMonth, selectedYear]);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });
    };

    const formatTime = (time: string | null) => {
        if (!time) return '--:--';
        const [hours, minutes] = time.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes} ${ampm}`;
    };

    const formatHours = (hours: number | null) => {
        if (!hours) return '0h 0m';
        const h = Math.floor(hours);
        const m = Math.round((hours - h) * 60);
        return `${h}h ${m.toString().padStart(2, '0')}m`;
    };

    const getStatusConfig = (status: string) => {
        switch (status) {
            case 'present':
                return { text: 'Present', bgColor: 'bg-emerald-50', textColor: 'text-emerald-700', dotColor: 'bg-emerald-500' };
            case 'absent':
                return { text: 'Absent', bgColor: 'bg-rose-50', textColor: 'text-rose-700', dotColor: 'bg-rose-500' };
            case 'late':
                return { text: 'Late', bgColor: 'bg-amber-50', textColor: 'text-amber-700', dotColor: 'bg-amber-500' };
            case 'leave':
                return { text: 'On Leave', bgColor: 'bg-blue-50', textColor: 'text-blue-700', dotColor: 'bg-blue-500' };
            default:
                return { text: status, bgColor: 'bg-slate-50', textColor: 'text-slate-700', dotColor: 'bg-slate-500' };
        }
    };

    const navigateMonth = (direction: number) => {
        let newMonth = selectedMonth + direction;
        let newYear = selectedYear;

        if (newMonth < 0) {
            newMonth = 11;
            newYear--;
        } else if (newMonth > 11) {
            newMonth = 0;
            newYear++;
        }

        setSelectedMonth(newMonth);
        setSelectedYear(newYear);
    };

    return (
        <div className="max-w-2xl mx-auto p-6 space-y-6">
            {/* Month Selector */}
            <div className="flex items-center justify-between rounded-xl bg-slate-100 p-2">
                <button
                    onClick={() => navigateMonth(-1)}
                    className="flex w-8 h-8 items-center justify-center rounded-lg hover:bg-white shadow-sm transition-all text-slate-500"
                >
                    <Icon name="chevron_left" />
                </button>
                <div className="flex items-center gap-2 cursor-pointer group">
                    <span className="text-slate-900 text-base font-semibold">
                        {months[selectedMonth]} {selectedYear}
                    </span>
                </div>
                <button
                    onClick={() => navigateMonth(1)}
                    className="flex w-8 h-8 items-center justify-center rounded-lg hover:bg-white shadow-sm transition-all text-slate-500"
                >
                    <Icon name="chevron_right" />
                </button>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                    <div className="flex w-8 h-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-1">
                        <Icon name="check_circle" className="text-lg" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900 leading-none">{summary.present}</p>
                    <p className="text-xs font-medium text-slate-500">Present</p>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                    <div className="flex w-8 h-8 items-center justify-center rounded-full bg-amber-100 text-amber-600 mb-1">
                        <Icon name="schedule" className="text-lg" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900 leading-none">{summary.late}</p>
                    <p className="text-xs font-medium text-slate-500">Late</p>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
                    <div className="flex w-8 h-8 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-1">
                        <Icon name="cancel" className="text-lg" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900 leading-none">{summary.absent}</p>
                    <p className="text-xs font-medium text-slate-500">Absent</p>
                </div>
            </div>

            {/* Timeline */}
            {isLoading ? (
                <div className="flex items-center justify-center h-48">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : records.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-500 bg-white rounded-2xl border border-slate-100">
                    <Icon name="calendar_month" className="text-4xl mb-2" />
                    <p>No attendance records for this month</p>
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    {records.map((record, index) => {
                        const config = getStatusConfig(record.status);
                        const isAbsent = record.status === 'absent';

                        return (
                            <div
                                key={record.attendance_id}
                                className="relative pl-4 border-l-2 border-slate-200 pb-2 last:border-0 last:pb-0"
                            >
                                {/* Timeline dot */}
                                <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-white bg-slate-300"></div>

                                {/* Date header */}
                                <div className="mb-3">
                                    <h3 className="text-sm font-semibold text-slate-900">{formatDate(record.date)}</h3>
                                </div>

                                {/* Card */}
                                <div className={`rounded-2xl p-4 shadow-sm border flex flex-col gap-3 ${isAbsent ? 'bg-rose-50 border-rose-100' : 'bg-white border-slate-100'
                                    }`}>
                                    <div className="flex items-center justify-between">
                                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${config.bgColor} ${config.textColor}`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${config.dotColor}`}></span>
                                            {config.text}
                                        </span>
                                        {!isAbsent && (
                                            <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                                                <Icon name="timer" className="text-sm" />
                                                {formatHours(record.net_hours || record.work_hours)}
                                            </span>
                                        )}
                                    </div>

                                    {isAbsent ? (
                                        <div className="flex items-center gap-3 text-rose-800">
                                            <Icon name="warning" />
                                            <p className="text-sm">No check-in record found for this date.</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">Check In</p>
                                                <p className="text-base font-semibold text-slate-900">{formatTime(record.check_in)}</p>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    {record.status === 'late' ? (
                                                        <span className="text-rose-500 font-medium">Late arrival</span>
                                                    ) : (
                                                        'On time'
                                                    )}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">Check Out</p>
                                                <p className="text-base font-semibold text-slate-900">{formatTime(record.check_out)}</p>
                                                <p className="text-xs text-slate-500 mt-0.5">Office</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
