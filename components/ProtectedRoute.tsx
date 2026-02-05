import React from 'react';
import { useAuth } from '../lib/auth';
import { UserRole } from '../types';

interface ProtectedRouteProps {
    children: React.ReactNode;
    allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
    children,
    allowedRoles
}) => {
    const { user, isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="animate-pulse flex flex-col items-center gap-4">
                    <div className="size-12 rounded-full bg-gray-200"></div>
                    <div className="h-4 w-32 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        // Not authenticated - this should trigger login view
        return null;
    }

    // Check role-based access if allowedRoles is specified
    if (allowedRoles && allowedRoles.length > 0 && user) {
        if (!allowedRoles.includes(user.role)) {
            return (
                <div className="flex h-full items-center justify-center p-8">
                    <div className="text-center">
                        <div className="text-6xl mb-4">🚫</div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Not Authorized</h2>
                        <p className="text-gray-500">
                            You don't have permission to access this page.
                        </p>
                        <p className="text-sm text-gray-400 mt-2">
                            Required role: {allowedRoles.join(' or ')} | Your role: {user.role}
                        </p>
                    </div>
                </div>
            );
        }
    }

    return <>{children}</>;
};

export default ProtectedRoute;
