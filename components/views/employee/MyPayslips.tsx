// My Payslips - Employee's personal payslip history
import React, { useEffect, useState, useCallback } from 'react';
import { Icon } from '../../Icon';
import { useAuth } from '../../../lib/auth';
import apiClient from '../../../lib/api';

interface Payslip {
    payroll_id: number;
    month: number;
    year: number;
    basic_salary: number;
    present_days: number;
    absent_days: number;
    overtime_hours: number;
    overtime_pay: number;
    deductions: number;
    net_salary: number;
    status: string;
}

export const MyPayslipsView: React.FC = () => {
    const { user } = useAuth();
    const [payslips, setPayslips] = useState<Payslip[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [expandedId, setExpandedId] = useState<number | null>(null);

    const fetchPayslips = useCallback(async () => {
        if (!user?.employee_id) return;

        setIsLoading(true);
        try {
            const response = await apiClient.get(`/payroll?employee_id=${user.employee_id}`);
            const data = Array.isArray(response.data) ? response.data : [];
            // Sort by year and month descending
            data.sort((a: Payslip, b: Payslip) => {
                if (b.year !== a.year) return b.year - a.year;
                return b.month - a.month;
            });
            setPayslips(data);
        } catch (error) {
            console.error('Error fetching payslips:', error);
        } finally {
            setIsLoading(false);
        }
    }, [user?.employee_id]);

    useEffect(() => {
        fetchPayslips();
    }, [fetchPayslips]);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'paid': return 'bg-green-100 text-green-700';
            case 'generated': return 'bg-yellow-100 text-yellow-700';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">My Payslips</h1>
                <p className="text-gray-500">View your salary history</p>
            </div>

            {/* Payslips List */}
            {isLoading ? (
                <div className="flex items-center justify-center h-48">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : payslips.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                    <Icon name="wallet" className="text-5xl text-gray-300 mb-4" />
                    <p className="text-gray-500">No payslips available</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {payslips.map((payslip) => (
                        <div
                            key={payslip.payroll_id}
                            className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
                        >
                            {/* Payslip Header */}
                            <div
                                className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                                onClick={() => setExpandedId(expandedId === payslip.payroll_id ? null : payslip.payroll_id)}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="bg-primary/10 p-3 rounded-lg">
                                        <Icon name="receipt" className="text-primary text-xl" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-900">
                                            {months[payslip.month - 1]} {payslip.year}
                                        </p>
                                        <span className={`inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(payslip.status)}`}>
                                            {payslip.status.toUpperCase()}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="text-right">
                                        <p className="text-sm text-gray-500">Net Salary</p>
                                        <p className="text-xl font-bold text-primary">{formatCurrency(payslip.net_salary)}</p>
                                    </div>
                                    <Icon
                                        name={expandedId === payslip.payroll_id ? 'expand_less' : 'expand_more'}
                                        className="text-gray-400"
                                    />
                                </div>
                            </div>

                            {/* Expanded Details */}
                            {expandedId === payslip.payroll_id && (
                                <div className="border-t border-gray-200 p-4 bg-gray-50">
                                    <h4 className="text-sm font-medium text-gray-500 mb-3">Salary Breakdown</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                        <DetailItem label="Basic Salary" value={formatCurrency(payslip.basic_salary)} />
                                        <DetailItem label="Present Days" value={`${payslip.present_days} days`} />
                                        <DetailItem label="Absent Days" value={`${payslip.absent_days} days`} color="text-red-600" />
                                        <DetailItem label="Overtime Hours" value={`${payslip.overtime_hours} hrs`} />
                                        <DetailItem label="Overtime Pay" value={`+${formatCurrency(payslip.overtime_pay)}`} color="text-green-600" />
                                        <DetailItem label="Deductions" value={`-${formatCurrency(payslip.deductions)}`} color="text-red-600" />
                                    </div>
                                    <div className="mt-4 pt-4 border-t border-gray-200 flex justify-between items-center">
                                        <span className="font-medium text-gray-900">Net Salary</span>
                                        <span className="text-xl font-bold text-primary">{formatCurrency(payslip.net_salary)}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

interface DetailItemProps {
    label: string;
    value: string;
    color?: string;
}

const DetailItem: React.FC<DetailItemProps> = ({ label, value, color }) => (
    <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className={`font-medium ${color || 'text-gray-900'}`}>{value}</p>
    </div>
);
