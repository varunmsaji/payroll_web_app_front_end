// Web app permissions hook - mirrors mobile app's usePermissions
import { useAuth } from './auth';
import { UserRole } from '../types';

export interface Permissions {
    // Role checks
    isAdmin: boolean;
    isHR: boolean;
    isEmployee: boolean;

    // Feature access
    canViewDashboard: boolean;
    canManageEmployees: boolean;
    canManageShifts: boolean;
    canViewAllAttendance: boolean;
    canManageLeaves: boolean;
    canManagePayroll: boolean;
    canViewReports: boolean;
    canManageSettings: boolean;
    canManageWorkflows: boolean;

    // Employee self-service
    canViewOwnAttendance: boolean;
    canViewOwnPayslips: boolean;
    canApplyLeave: boolean;
}

export const usePermissions = (): Permissions => {
    const { user } = useAuth();
    const role: UserRole | null = user?.role || null;

    const isAdmin = role === 'admin';
    const isHR = role === 'hr';
    const isEmployee = role === 'employee';
    const isAdminOrHR = isAdmin || isHR;

    return {
        // Role checks
        isAdmin,
        isHR,
        isEmployee,

        // Admin and HR can manage most things
        canViewDashboard: true,
        canManageEmployees: isAdminOrHR,
        canManageShifts: isAdminOrHR,
        canViewAllAttendance: isAdminOrHR,
        canManageLeaves: isAdminOrHR,
        canManagePayroll: isAdminOrHR,
        canViewReports: isAdminOrHR,

        // Only admin can manage settings and workflows
        canManageSettings: isAdmin,
        canManageWorkflows: isAdmin,

        // All employees can do self-service
        canViewOwnAttendance: true,
        canViewOwnPayslips: true,
        canApplyLeave: true,
    };
};
