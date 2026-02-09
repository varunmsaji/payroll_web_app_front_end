// Profile & Settings - Employee profile and preferences
import React, { useState, useEffect } from 'react';
import { Icon } from '../../Icon';
import { useAuth } from '../../../lib/auth';
import api from '../../../lib/api';

interface ShiftDetails {
    shift_name: string;
    start_time: string;
    end_time: string;
}

export const Profile: React.FC = () => {
    const { user, logout } = useAuth();
    const [shiftDetails, setShiftDetails] = useState<ShiftDetails | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [darkMode, setDarkMode] = useState(false);
    const [notifications, setNotifications] = useState(true);

    useEffect(() => {
        const fetchShift = async () => {
            if (!user?.employee_id) {
                setIsLoading(false);
                return;
            }
            try {
                const response = await api.get(`/hrms/shifts/employee/${user.employee_id}`);
                if (response.data) {
                    setShiftDetails({
                        shift_name: response.data.shift_name || 'General Shift',
                        start_time: response.data.start_time || '09:00:00',
                        end_time: response.data.end_time || '18:00:00',
                    });
                }
            } catch (error) {
                console.error('Error fetching shift:', error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchShift();
    }, [user?.employee_id]);

    const handleLogout = async () => {
        await logout();
    };

    const formatTime = (time: string) => {
        const [hours, minutes] = time.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes} ${ampm}`;
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto p-6 space-y-6">
            {/* Profile Section */}
            <div className="flex flex-col items-center gap-4 py-6">
                <div className="relative">
                    <div
                        className="w-32 h-32 rounded-full bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center text-white text-4xl font-bold shadow-lg ring-4 ring-white"
                    >
                        {user?.employee_id ? 'U' : 'A'}
                    </div>
                    <button className="absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full shadow-lg border-2 border-white flex items-center justify-center hover:bg-blue-600 transition-colors">
                        <Icon name="edit" className="text-sm" />
                    </button>
                </div>
                <div className="text-center space-y-1">
                    <h2 className="text-2xl font-bold text-slate-900">User</h2>
                    <div className="flex items-center justify-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                            {user?.role?.toUpperCase() || 'EMPLOYEE'}
                        </span>
                    </div>
                    <p className="text-slate-500 text-sm font-medium">ID: #EMP-{user?.employee_id || '0000'}</p>
                </div>
            </div>

            {/* Schedule Card */}
            <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 px-1">My Schedule</h3>
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 flex flex-col sm:flex-row gap-4">
                    <div className="flex items-start gap-3 flex-1">
                        <div className="bg-blue-50 p-2.5 rounded-lg text-primary">
                            <Icon name="calendar_month" />
                        </div>
                        <div>
                            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Work Week</p>
                            <p className="text-slate-900 text-lg font-bold">Mon - Fri</p>
                        </div>
                    </div>
                    <div className="hidden sm:block w-px bg-slate-100 mx-2"></div>
                    <div className="w-full h-px bg-slate-100 sm:hidden"></div>
                    <div className="flex items-start gap-3 flex-1">
                        <div className="bg-blue-50 p-2.5 rounded-lg text-primary">
                            <Icon name="schedule" />
                        </div>
                        <div>
                            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Hours</p>
                            <p className="text-slate-900 text-lg font-bold">
                                {shiftDetails ? `${formatTime(shiftDetails.start_time)} - ${formatTime(shiftDetails.end_time)}` : '09:00 AM - 06:00 PM'}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Preferences Section */}
            <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 px-1">Preferences</h3>
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden divide-y divide-slate-100">
                    {/* Dark Mode Toggle */}
                    <div className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-slate-100 p-2 rounded-lg text-slate-600">
                                <Icon name="dark_mode" />
                            </div>
                            <span className="text-slate-900 font-medium">Dark Mode</span>
                        </div>
                        <button
                            onClick={() => setDarkMode(!darkMode)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${darkMode ? 'bg-primary' : 'bg-slate-300'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${darkMode ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>

                    {/* Notifications Toggle */}
                    <div className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-slate-100 p-2 rounded-lg text-slate-600">
                                <Icon name="notifications" />
                            </div>
                            <span className="text-slate-900 font-medium">Push Notifications</span>
                        </div>
                        <button
                            onClick={() => setNotifications(!notifications)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notifications ? 'bg-primary' : 'bg-slate-300'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notifications ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>

                    {/* Email Alerts Link */}
                    <button className="flex items-center justify-between p-4 w-full hover:bg-slate-50 transition-colors group">
                        <div className="flex items-center gap-3">
                            <div className="bg-slate-100 p-2 rounded-lg text-slate-600 group-hover:bg-blue-50 group-hover:text-primary transition-colors">
                                <Icon name="mail" />
                            </div>
                            <span className="text-slate-900 font-medium">Email Alerts</span>
                        </div>
                        <Icon name="chevron_right" className="text-slate-400" />
                    </button>
                </div>
            </section>

            {/* Account Section */}
            <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 px-1">Account</h3>
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden divide-y divide-slate-100">
                    <button className="flex items-center justify-between p-4 w-full hover:bg-slate-50 transition-colors group">
                        <div className="flex items-center gap-3">
                            <div className="bg-slate-100 p-2 rounded-lg text-slate-600 group-hover:bg-blue-50 group-hover:text-primary transition-colors">
                                <Icon name="lock" />
                            </div>
                            <span className="text-slate-900 font-medium">Change Password</span>
                        </div>
                        <Icon name="chevron_right" className="text-slate-400" />
                    </button>
                    <button className="flex items-center justify-between p-4 w-full hover:bg-slate-50 transition-colors group">
                        <div className="flex items-center gap-3">
                            <div className="bg-slate-100 p-2 rounded-lg text-slate-600 group-hover:bg-blue-50 group-hover:text-primary transition-colors">
                                <Icon name="description" />
                            </div>
                            <span className="text-slate-900 font-medium">Terms of Service</span>
                        </div>
                        <Icon name="chevron_right" className="text-slate-400" />
                    </button>
                </div>
            </section>

            {/* Logout Button */}
            <div className="pt-4">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-white border border-red-100 p-4 text-red-600 font-bold hover:bg-red-50 active:scale-[0.98] transition-all shadow-sm"
                >
                    <Icon name="logout" />
                    Log Out
                </button>
                <p className="text-center text-slate-400 text-xs mt-6 font-medium">App Version 1.0.0</p>
            </div>
        </div>
    );
};
