import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthUser, UserRole } from '../types';
import api from './api';

interface AuthContextType {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (token: string, user: AuthUser) => void;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_USER_KEY = 'auth_user';
const ACCESS_TOKEN_KEY = 'access_token';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Restore auth state from localStorage on mount
    useEffect(() => {
        try {
            const storedUser = localStorage.getItem(AUTH_USER_KEY);
            const storedToken = localStorage.getItem(ACCESS_TOKEN_KEY);

            if (storedUser && storedToken) {
                setUser(JSON.parse(storedUser));
            }
        } catch (error) {
            console.error('Error restoring auth state:', error);
            localStorage.removeItem(AUTH_USER_KEY);
            localStorage.removeItem(ACCESS_TOKEN_KEY);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const login = (token: string, userData: AuthUser) => {
        localStorage.setItem(ACCESS_TOKEN_KEY, token);
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
        setUser(userData);
    };

    const logout = async () => {
        try {
            // Call backend logout endpoint
            await api.post('/auth/logout');
        } catch (error) {
            console.error('Logout API failed:', error);
        } finally {
            // Clear local storage
            localStorage.removeItem(ACCESS_TOKEN_KEY);
            localStorage.removeItem(AUTH_USER_KEY);
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: !!user,
                isLoading,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

// Helper function to get redirect path based on role
export const getRedirectPathForRole = (role: UserRole): string => {
    switch (role) {
        case 'admin':
            return '/admin/dashboard';
        case 'hr':
            return '/hr/dashboard';
        case 'employee':
            return '/employee/dashboard';
        default:
            return '/dashboard';
    }
};
