// Centralized permission checking hook for role-based access control
import { useAuth } from '../lib/auth';
import { UserRole } from '../types';

interface Permissions {
    // Management permissions
    canManageEmployees: boolean;
    canViewAllEmployees: boolean;
    canProcessPayroll: boolean;
    canViewAllPayroll: boolean;
    canApproveLeaves: boolean;
    canViewAllLeaves: boolean;
    canManageShifts: boolean;
    canViewAllAttendance: boolean;
    canAccessSettings: boolean;
    canManageWorkflows: boolean;

    // Employee-specific
    canViewOwnAttendance: boolean;
    canViewOwnPayslips: boolean;
    canApplyForLeave: boolean;
    canViewOwnShift: boolean;

    // Role checks
    isAdmin: boolean;
    isHR: boolean;
    isEmployee: boolean;
    role: UserRole | undefined;
}

export const usePermissions = (): Permissions => {
    const { user } = useAuth();
    const role = user?.role;

    const isAdmin = role === 'admin';
    const isHR = role === 'hr';
    const isEmployee = role === 'employee';
    const isAdminOrHR = isAdmin || isHR;

    return {
        // Management permissions (Admin & HR)
        canManageEmployees: isAdminOrHR,
        canViewAllEmployees: isAdminOrHR,
        canProcessPayroll: isAdminOrHR,
        canViewAllPayroll: isAdminOrHR,
        canApproveLeaves: isAdminOrHR,
        canViewAllLeaves: isAdminOrHR,
        canManageShifts: isAdminOrHR,
        canViewAllAttendance: isAdminOrHR,
        canManageWorkflows: isAdminOrHR,

        // Admin-only
        canAccessSettings: isAdmin,

        // Employee permissions
        canViewOwnAttendance: isEmployee,
        canViewOwnPayslips: isEmployee,
        canApplyForLeave: isEmployee,
        canViewOwnShift: isEmployee,

        // Role checks
        isAdmin,
        isHR,
        isEmployee,
        role,
    };
};

export default usePermissions;
