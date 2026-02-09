// Profile Screen - Employee's personal profile and settings
import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Card } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';
import { useAuth } from '../../lib/auth';

interface MenuItemProps {
    icon: string;
    title: string;
    subtitle?: string;
    onPress: () => void;
    showChevron?: boolean;
    danger?: boolean;
}

const MenuItem: React.FC<MenuItemProps> = ({
    icon,
    title,
    subtitle,
    onPress,
    showChevron = true,
    danger = false
}) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
        <View style={[styles.menuIcon, danger && { backgroundColor: Colors.error.light }]}>
            <Icon name={icon} size={20} color={danger ? Colors.error.main : Colors.primary[600]} />
        </View>
        <View style={styles.menuContent}>
            <Text style={[styles.menuTitle, danger && { color: Colors.error.main }]}>
                {title}
            </Text>
            {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
        </View>
        {showChevron && (
            <Icon name="chevron-right" size={20} color={Colors.text.tertiary} />
        )}
    </TouchableOpacity>
);

export default function ProfileScreen() {
    const { user, logout } = useAuth();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to logout?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                        setIsLoggingOut(true);
                        try {
                            await logout();
                            router.replace('/login');
                        } catch (error) {
                            console.error('Logout error:', error);
                        } finally {
                            setIsLoggingOut(false);
                        }
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Profile</Text>
                </View>

                {/* Profile Card */}
                <Card style={styles.profileCard}>
                    <View style={styles.avatarLarge}>
                        <Icon name="user" size={48} color={Colors.text.inverse} />
                    </View>
                    <Text style={styles.profileName}>Employee</Text>
                    <Text style={styles.profileRole}>Employee ID: {user?.employee_id || 'N/A'}</Text>
                </Card>

                {/* Menu Section */}
                <Text style={styles.sectionTitle}>Account</Text>
                <Card style={styles.menuCard}>
                    <MenuItem
                        icon="user"
                        title="Personal Information"
                        subtitle="View your personal details"
                        onPress={() => {/* Navigate to personal info */ }}
                    />
                    <View style={styles.menuDivider} />
                    <MenuItem
                        icon="clock"
                        title="My Shift"
                        subtitle="View your assigned shift"
                        onPress={() => {/* Navigate to shift details */ }}
                    />
                </Card>

                <Text style={styles.sectionTitle}>Quick Access</Text>
                <Card style={styles.menuCard}>
                    <MenuItem
                        icon="calendar"
                        title="My Attendance"
                        subtitle="View attendance history"
                        onPress={() => router.push('/(employee)/my-attendance')}
                    />
                    <View style={styles.menuDivider} />
                    <MenuItem
                        icon="wallet"
                        title="My Payslips"
                        subtitle="View salary history"
                        onPress={() => router.push('/(employee)/my-payslips')}
                    />
                    <View style={styles.menuDivider} />
                    <MenuItem
                        icon="calendar-check"
                        title="My Leaves"
                        subtitle="Manage leave requests"
                        onPress={() => router.push('/(employee)/my-leaves')}
                    />
                </Card>

                <Text style={styles.sectionTitle}>Settings</Text>
                <Card style={styles.menuCard}>
                    <MenuItem
                        icon="bell"
                        title="Notifications"
                        subtitle="Manage notification preferences"
                        onPress={() => {/* Navigate to notifications */ }}
                    />
                    <View style={styles.menuDivider} />
                    <MenuItem
                        icon="shield"
                        title="Privacy & Security"
                        subtitle="Manage your security settings"
                        onPress={() => {/* Navigate to security */ }}
                    />
                    <View style={styles.menuDivider} />
                    <MenuItem
                        icon="info"
                        title="About"
                        subtitle="App version and info"
                        onPress={() => {/* Navigate to about */ }}
                    />
                </Card>

                {/* Logout */}
                <Card style={StyleSheet.flatten([styles.menuCard, { marginTop: Spacing.xl }])}>
                    <MenuItem
                        icon="logout"
                        title="Logout"
                        onPress={handleLogout}
                        showChevron={false}
                        danger
                    />
                </Card>

                {/* App Version */}
                <Text style={styles.versionText}>PayrollPro v1.0.0</Text>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background.secondary,
    },
    scrollContent: {
        padding: Spacing.lg,
        paddingBottom: Spacing['5xl'],
    },
    header: {
        marginBottom: Spacing.xl,
    },
    title: {
        fontSize: Typography.size['2xl'],
        fontWeight: Typography.weight.bold,
        color: Colors.text.primary,
    },
    profileCard: {
        padding: Spacing.xl,
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    avatarLarge: {
        width: 80,
        height: 80,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.primary[600],
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: Spacing.md,
    },
    profileName: {
        fontSize: Typography.size.xl,
        fontWeight: Typography.weight.bold,
        color: Colors.text.primary,
    },
    profileRole: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
        marginTop: Spacing.xs,
    },
    sectionTitle: {
        fontSize: Typography.size.sm,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.tertiary,
        marginBottom: Spacing.sm,
        marginTop: Spacing.md,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    menuCard: {
        padding: 0,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: Spacing.lg,
        gap: Spacing.md,
    },
    menuIcon: {
        width: 40,
        height: 40,
        borderRadius: BorderRadius.md,
        backgroundColor: Colors.primary[50],
        alignItems: 'center',
        justifyContent: 'center',
    },
    menuContent: {
        flex: 1,
    },
    menuTitle: {
        fontSize: Typography.size.base,
        fontWeight: Typography.weight.medium,
        color: Colors.text.primary,
    },
    menuSubtitle: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
        marginTop: 2,
    },
    menuDivider: {
        height: 1,
        backgroundColor: Colors.border.light,
        marginHorizontal: Spacing.lg,
    },
    versionText: {
        textAlign: 'center',
        fontSize: Typography.size.sm,
        color: Colors.text.tertiary,
        marginTop: Spacing.xl,
    },
});
