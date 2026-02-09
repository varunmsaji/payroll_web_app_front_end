// Employee Home Screen - Personal Dashboard
import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    RefreshControl,
    TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Card, Badge, Loading } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Attendance, Shift, Leave } from '../../types';

interface TodayStatus {
    attendance: Attendance | null;
    shift: Shift | null;
    leaveBalance: number;
    pendingLeaves: number;
}

interface QuickActionProps {
    title: string;
    icon: string;
    color: string;
    onPress: () => void;
}

const QuickAction: React.FC<QuickActionProps> = ({ title, icon, color, onPress }) => (
    <TouchableOpacity style={styles.quickAction} onPress={onPress}>
        <View style={[styles.quickActionIcon, { backgroundColor: color + '20' }]}>
            <Icon name={icon} size={24} color={color} />
        </View>
        <Text style={styles.quickActionText}>{title}</Text>
    </TouchableOpacity>
);

export default function EmployeeHomeScreen() {
    const { user } = useAuth();
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [todayStatus, setTodayStatus] = useState<TodayStatus>({
        attendance: null,
        shift: null,
        leaveBalance: 0,
        pendingLeaves: 0,
    });

    const fetchTodayData = useCallback(async () => {
        try {
            // Fetch today's attendance for the employee
            const today = new Date().toISOString().split('T')[0];

            // Get employee's attendance for today
            try {
                const attendanceResponse = await apiClient.attendance.list({
                    employee_id: user?.employee_id ?? undefined,
                });
                if (attendanceResponse.data && attendanceResponse.data.length > 0) {
                    setTodayStatus(prev => ({ ...prev, attendance: attendanceResponse.data[0] }));
                }
            } catch (e) {
                console.log('No attendance record for today');
            }

            // Get employee's current shift
            try {
                const shiftResponse = await apiClient.shifts.assignments.list({
                    employee_id: user?.employee_id ?? undefined,
                });
                if (shiftResponse.data && shiftResponse.data.length > 0) {
                    setTodayStatus(prev => ({ ...prev, shift: shiftResponse.data[0] }));
                }
            } catch (e) {
                console.log('No shift assigned');
            }

            // Get pending leaves count
            try {
                const leavesResponse = await apiClient.leaves.list({
                    employee_id: user?.employee_id ?? undefined,
                    status: 'pending',
                });
                if (leavesResponse.data) {
                    setTodayStatus(prev => ({
                        ...prev,
                        pendingLeaves: Array.isArray(leavesResponse.data) ? leavesResponse.data.length : 0
                    }));
                }
            } catch (e) {
                console.log('Error fetching leaves');
            }

        } catch (error) {
            console.error('Error fetching today data:', error);
        } finally {
            setIsLoading(false);
        }
    }, [user?.employee_id]);

    useEffect(() => {
        if (user?.employee_id) {
            fetchTodayData();
        } else {
            setIsLoading(false);
        }
    }, [fetchTodayData, user?.employee_id]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchTodayData();
        setRefreshing(false);
    }, [fetchTodayData]);

    const getAttendanceStatus = () => {
        if (!todayStatus.attendance) {
            return { label: 'Not Checked In', color: Colors.warning.main, icon: 'clock' };
        }
        if (todayStatus.attendance.check_out) {
            return { label: 'Checked Out', color: Colors.success.main, icon: 'check-circle' };
        }
        return { label: 'Checked In', color: Colors.success.main, icon: 'check-circle' };
    };

    const formatTime = (time: string | undefined) => {
        if (!time) return '--:--';
        return time.substring(0, 5);
    };

    if (isLoading) {
        return <Loading fullScreen text="Loading..." />;
    }

    const attendanceStatus = getAttendanceStatus();

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>Good {getGreeting()},</Text>
                        <Text style={styles.userName}>Employee</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.avatarContainer}
                        onPress={() => router.push('/(employee)/profile')}
                    >
                        <Icon name="user" size={24} color={Colors.text.inverse} />
                    </TouchableOpacity>
                </View>

                {/* Today's Status Card */}
                <Card style={styles.statusCard}>
                    <View style={styles.statusHeader}>
                        <Text style={styles.statusTitle}>Today's Status</Text>
                        <Badge
                            text={attendanceStatus.label}
                            variant={todayStatus.attendance ? 'success' : 'warning'}
                        />
                    </View>

                    <View style={styles.statusDetails}>
                        <View style={styles.statusItem}>
                            <Icon name="clock" size={20} color={Colors.text.tertiary} />
                            <View>
                                <Text style={styles.statusLabel}>Check In</Text>
                                <Text style={styles.statusValue}>
                                    {formatTime(todayStatus.attendance?.check_in)}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.statusDivider} />

                        <View style={styles.statusItem}>
                            <Icon name="clock" size={20} color={Colors.text.tertiary} />
                            <View>
                                <Text style={styles.statusLabel}>Check Out</Text>
                                <Text style={styles.statusValue}>
                                    {formatTime(todayStatus.attendance?.check_out)}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.statusDivider} />

                        <View style={styles.statusItem}>
                            <Icon name="clock" size={20} color={Colors.text.tertiary} />
                            <View>
                                <Text style={styles.statusLabel}>Work Hours</Text>
                                <Text style={styles.statusValue}>
                                    {todayStatus.attendance?.work_hours?.toFixed(1) || '0.0'}h
                                </Text>
                            </View>
                        </View>
                    </View>
                </Card>

                {/* Current Shift Card */}
                {todayStatus.shift && (
                    <Card style={styles.shiftCard}>
                        <View style={styles.shiftHeader}>
                            <Icon name="clock" size={24} color={Colors.primary[600]} />
                            <View style={styles.shiftInfo}>
                                <Text style={styles.shiftTitle}>Current Shift</Text>
                                <Text style={styles.shiftName}>
                                    {(todayStatus.shift as any).shift_name || 'Regular Shift'}
                                </Text>
                            </View>
                        </View>
                        <Text style={styles.shiftTime}>
                            {todayStatus.shift.start_time} - {todayStatus.shift.end_time}
                        </Text>
                    </Card>
                )}

                {/* Quick Actions */}
                <Text style={styles.sectionTitle}>Quick Actions</Text>
                <View style={styles.quickActionsGrid}>
                    <QuickAction
                        title="My Attendance"
                        icon="calendar"
                        color={Colors.primary[600]}
                        onPress={() => router.push('/(employee)/my-attendance')}
                    />
                    <QuickAction
                        title="Apply Leave"
                        icon="calendar-check"
                        color={Colors.success.main}
                        onPress={() => router.push('/(employee)/my-leaves')}
                    />
                    <QuickAction
                        title="My Payslips"
                        icon="wallet"
                        color={Colors.warning.main}
                        onPress={() => router.push('/(employee)/my-payslips')}
                    />
                    <QuickAction
                        title="Profile"
                        icon="user"
                        color={Colors.info.main}
                        onPress={() => router.push('/(employee)/profile')}
                    />
                </View>

                {/* Pending Leaves Alert */}
                {todayStatus.pendingLeaves > 0 && (
                    <Card
                        style={styles.alertCard}
                        onPress={() => router.push('/(employee)/my-leaves')}
                    >
                        <View style={styles.alertContent}>
                            <View style={[styles.alertIcon, { backgroundColor: Colors.info.light }]}>
                                <Icon name="info" size={20} color={Colors.info.main} />
                            </View>
                            <View style={styles.alertText}>
                                <Text style={styles.alertTitle}>
                                    {todayStatus.pendingLeaves} Leave Request{todayStatus.pendingLeaves > 1 ? 's' : ''} Pending
                                </Text>
                                <Text style={styles.alertSubtitle}>Waiting for approval</Text>
                            </View>
                            <Icon name="chevron-right" size={20} color={Colors.text.tertiary} />
                        </View>
                    </Card>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Morning';
    if (hour < 17) return 'Afternoon';
    return 'Evening';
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    greeting: {
        fontSize: Typography.size.base,
        color: Colors.text.secondary,
    },
    userName: {
        fontSize: Typography.size['2xl'],
        fontWeight: Typography.weight.bold,
        color: Colors.text.primary,
    },
    avatarContainer: {
        width: 48,
        height: 48,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.primary[600],
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusCard: {
        padding: Spacing.lg,
    },
    statusHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    statusTitle: {
        fontSize: Typography.size.lg,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
    },
    statusDetails: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statusItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    statusLabel: {
        fontSize: Typography.size.xs,
        color: Colors.text.tertiary,
    },
    statusValue: {
        fontSize: Typography.size.base,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
    },
    statusDivider: {
        width: 1,
        backgroundColor: Colors.border.light,
    },
    shiftCard: {
        padding: Spacing.lg,
        marginTop: Spacing.md,
    },
    shiftHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        marginBottom: Spacing.sm,
    },
    shiftInfo: {
        flex: 1,
    },
    shiftTitle: {
        fontSize: Typography.size.sm,
        color: Colors.text.tertiary,
    },
    shiftName: {
        fontSize: Typography.size.base,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
    },
    shiftTime: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
        marginLeft: 36,
    },
    sectionTitle: {
        fontSize: Typography.size.lg,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
        marginBottom: Spacing.md,
        marginTop: Spacing.xl,
    },
    quickActionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.md,
    },
    quickAction: {
        width: '47%',
        backgroundColor: Colors.background.primary,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        alignItems: 'center',
        gap: Spacing.sm,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    quickActionIcon: {
        width: 48,
        height: 48,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quickActionText: {
        fontSize: Typography.size.sm,
        fontWeight: Typography.weight.medium,
        color: Colors.text.primary,
        textAlign: 'center',
    },
    alertCard: {
        padding: 0,
        marginTop: Spacing.lg,
    },
    alertContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: Spacing.lg,
        gap: Spacing.md,
    },
    alertIcon: {
        width: 40,
        height: 40,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    alertText: {
        flex: 1,
    },
    alertTitle: {
        fontSize: Typography.size.base,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
    },
    alertSubtitle: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
        marginTop: 2,
    },
});
