import React, { useEffect, useState } from 'react';
import { Icon } from '../Icon';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../../lib/api';

interface DashboardState {
  employees: { total: number; active: number };
  attendance: { present: number; absent: number; late: number };
  overtime: number;
  recentEvents: Array<{
    employee_id: number;
    employee_name: string;
    event_type: string;
    event_time: string;
    source: string;
  }>;
  shifts: Array<{ shift_name: string; employees_assigned: number }>;
  loading: boolean;
}

export const Dashboard: React.FC = () => {
  const [data, setData] = useState<DashboardState>({
    employees: { total: 0, active: 0 },
    attendance: { present: 0, absent: 0, late: 0 },
    overtime: 0,
    recentEvents: [],
    shifts: [],
    loading: true,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/hrms/admin/dashboard/overview');
        const resData = response.data;

        setData({
          employees: {
            total: resData.employees?.total || 0,
            active: resData.employees?.active || 0
          },
          attendance: {
            present: resData.attendance_today?.present || 0,
            absent: resData.attendance_today?.absent || 0,
            late: resData.attendance_today?.late || 0
          },
          overtime: resData.overtime_today_hours || 0,
          recentEvents: resData.recent_activity || [],
          shifts: resData.shift_distribution || [],
          loading: false
        });
      } catch (error: any) {
        console.error("Failed to fetch dashboard data:", error.response?.data?.detail || error.message);
        setData(prev => ({ ...prev, loading: false }));
      }
    };

    fetchData();
  }, []);

  // Transform shift data for Chart
  const shiftChartData = data.shifts.map((s) => ({
    name: s.shift_name,
    value: s.employees_assigned
  }));

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} mins ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'check_in': return 'login';
      case 'check_out': return 'logout';
      case 'break_start': return 'coffee';
      case 'break_end': return 'work';
      default: return 'event';
    }
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'check_in': return 'text-green-600 bg-green-50';
      case 'check_out': return 'text-red-600 bg-red-50';
      case 'break_start': return 'text-orange-600 bg-orange-50';
      default: return 'text-blue-600 bg-blue-50';
    }
  };

  const getEventText = (type: string) => {
    switch (type) {
      case 'check_in': return 'checked in';
      case 'check_out': return 'checked out';
      case 'break_start': return 'started break';
      case 'break_end': return 'ended break';
      default: return type.replace('_', ' ');
    }
  };

  if (data.loading) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="size-12 rounded-full bg-gray-200"></div>
          <div className="h-4 w-48 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  // Helper to safely calculate percentage
  const calcPercentage = (val: number, total: number) => {
    if (!total || total === 0) return '0%';
    return `${((val / total) * 100).toFixed(1)}%`;
  };

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8 animate-fade-in">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Welcome back, Admin!</h2>
          <p className="text-gray-500 mt-1">Here's a quick overview of your system today.</p>
        </div>
        <button className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-semibold text-sm transition-colors shadow-sm">
          View Full Report
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            label: 'Total Employees',
            value: data.employees.total,
            sub: `${data.employees.active} Active`,
            subColor: 'text-primary'
          },
          {
            label: 'Present Today',
            value: data.attendance.present,
            sub: calcPercentage(data.attendance.present, data.employees.total),
            subColor: 'text-green-500'
          },
          {
            label: 'Absent Today',
            value: data.attendance.absent,
            sub: calcPercentage(data.attendance.absent, data.employees.total),
            subColor: 'text-red-500'
          },
          {
            label: 'Late Arrivals',
            value: data.attendance.late,
            sub: 'Need Attention',
            subColor: 'text-orange-500'
          },
          {
            label: 'Overtime Hours',
            value: (data.overtime || 0).toFixed(1),
            sub: 'Today',
            subColor: 'text-blue-500'
          },
        ].map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col gap-1">
            <span className="text-sm font-medium text-gray-500">{stat.label}</span>
            <span className="text-3xl font-bold text-gray-900 tracking-tight">{stat.value}</span>
            {stat.sub && (
              <span className={`text-sm font-medium ${stat.subColor || 'text-gray-500'}`}>
                {stat.sub}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Shift Distribution Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Shift Distribution</h3>
              <p className="text-sm text-gray-500">Employee allocation by shift</p>
            </div>
            <div className="flex items-center gap-2">
              <Icon name="groups" className="text-gray-400" />
              <span className="text-sm font-medium text-gray-600">Total: {data.employees.total}</span>
            </div>
          </div>

          <div className="h-64 w-full min-h-0">
            {shiftChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={shiftChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="name"
                    type="category"
                    axisLine={false}
                    tickLine={false}
                    width={100}
                    tick={{ fill: '#4B5563', fontSize: 13, fontWeight: 500 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F3F4F6' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" fill="#197fe6" radius={[0, 4, 4, 0]} barSize={32}>
                    {shiftChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#197fe6' : '#50E3C2'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                No shift data available
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col max-h-[500px]">
          <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center justify-between">
            Recent Activity
            <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full">Live</span>
          </h3>
          <div className="space-y-6 overflow-y-auto pr-2 custom-scrollbar">
            {data.recentEvents.length > 0 ? (
              data.recentEvents.map((event, idx) => (
                <div key={idx} className="flex gap-4 group">
                  <div className={`size-10 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${getEventColor(event.event_type)}`}>
                    <Icon name={getEventIcon(event.event_type)} className="text-xl" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 truncate">
                      <span className="font-semibold">{event.employee_name}</span> {getEventText(event.event_type)}.
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-xs text-gray-500">{formatTimeAgo(event.event_time)}</p>
                      <span className="text-[10px] text-gray-400 px-1.5 py-0.5 bg-gray-50 rounded border border-gray-100 capitalize">
                        {event.source}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 text-sm py-4">No recent activity</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};