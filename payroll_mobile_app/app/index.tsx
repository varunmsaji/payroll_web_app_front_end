// Entry point - redirect based on auth state and user role
import { Redirect } from 'expo-router';
import { useAuth } from '../lib/auth';
import { Loading } from '../components/ui';

export default function Index() {
    const { isAuthenticated, isLoading, user } = useAuth();

    if (isLoading) {
        return <Loading fullScreen text="Loading..." />;
    }

    if (isAuthenticated && user) {
        // Redirect based on user role
        switch (user.role) {
            case 'admin':
                return <Redirect href="/(admin)/dashboard" />;
            case 'hr':
                return <Redirect href="/(hr)/dashboard" />;
            case 'employee':
                return <Redirect href="/(employee)/home" />;
            default:
                // Fallback for unknown roles
                return <Redirect href="/login" />;
        }
    }

    return <Redirect href="/login" />;
}

