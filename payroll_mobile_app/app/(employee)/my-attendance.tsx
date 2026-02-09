// My Attendance Screen - Employee's personal attendance history
import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Badge, Loading } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';
import { apiClient, api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Attendance } from '../../types';

export default function MyAttendanceScreen() {
    const { user } = useAuth();
    const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [summary, setSummary] = useState({
        present: 0,
        absent: 0,
        late: 0,
        leave: 0,
    });

    const fetchAttendance = useCallback(async () => {
        if (!user?.employee_id) return;

        try {
            // Get current month's attendance
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
            const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

            const response = await apiClient.attendance.list({
                employee_id: user.employee_id,
            });

            const records = Array.isArray(response.data) ? response.data : [];
            setAttendanceRecords(records);

            // Calculate summary
            const summaryData = {
                present: records.filter((r: Attendance) => r.status === 'present').length,
                absent: records.filter((r: Attendance) => r.status === 'absent').length,
                late: records.filter((r: Attendance) => r.status === 'late').length,
                leave: records.filter((r: Attendance) => r.status === 'leave').length,
            };
            setSummary(summaryData);
        } catch (error) {
            console.error('Error fetching attendance:', error);
        } finally {
            setIsLoading(false);
        }
    }, [user?.employee_id]);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchAttendance();
        setRefreshing(false);
    }, [fetchAttendance]);

    const getStatusVariant = (status: string): 'success' | 'error' | 'warning' | 'info' => {
        switch (status) {
            case 'present': return 'success';
            case 'absent': return 'error';
            case 'late': return 'warning';
            case 'leave': return 'info';
            default: return 'info';
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    };

    const formatTime = (time: string | undefined) => {
        if (!time) return '--:--';
        return time.substring(0, 5);
    };

    if (isLoading) {
        return <Loading fullScreen text="Loading attendance..." />;
    }

    const currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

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
                    <Text style={styles.title}>My Attendance</Text>
                    <Text style={styles.subtitle}>{currentMonth}</Text>
                </View>

                {/* Summary Cards */}
                <View style={styles.summaryGrid}>
                    <Card style={StyleSheet.flatten([styles.summaryCard, { borderLeftColor: Colors.success.main }])}>
                        <Text style={styles.summaryValue}>{summary.present}</Text>
                        <Text style={styles.summaryLabel}>Present</Text>
                    </Card>
                    <Card style={StyleSheet.flatten([styles.summaryCard, { borderLeftColor: Colors.error.main }])}>
                        <Text style={styles.summaryValue}>{summary.absent}</Text>
                        <Text style={styles.summaryLabel}>Absent</Text>
                    </Card>
                    <Card style={StyleSheet.flatten([styles.summaryCard, { borderLeftColor: Colors.warning.main }])}>
                        <Text style={styles.summaryValue}>{summary.late}</Text>
                        <Text style={styles.summaryLabel}>Late</Text>
                    </Card>
                    <Card style={StyleSheet.flatten([styles.summaryCard, { borderLeftColor: Colors.info.main }])}>
                        <Text style={styles.summaryValue}>{summary.leave}</Text>
                        <Text style={styles.summaryLabel}>Leave</Text>
                    </Card>
                </View>

                {/* Attendance List */}
                <Text style={styles.sectionTitle}>Daily Records</Text>

                {attendanceRecords.length === 0 ? (
                    <Card style={styles.emptyCard}>
                        <Icon name="calendar" size={48} color={Colors.text.tertiary} />
                        <Text style={styles.emptyText}>No attendance records this month</Text>
                    </Card>
                ) : (
                    attendanceRecords.map((record) => (
                        <Card key={record.attendance_id} style={styles.recordCard}>
                            <View style={styles.recordHeader}>
                                <View>
                                    <Text style={styles.recordDate}>{formatDate(record.date)}</Text>
                                    <Badge
                                        text={record.status.toUpperCase()}
                                        variant={getStatusVariant(record.status)}
                                    />
                                </View>
                                <View style={styles.recordTimes}>
                                    <View style={styles.timeBlock}>
                                        <Text style={styles.timeLabel}>In</Text>
                                        <Text style={styles.timeValue}>{formatTime(record.check_in)}</Text>
                                    </View>
                                    <View style={styles.timeBlock}>
                                        <Text style={styles.timeLabel}>Out</Text>
                                        <Text style={styles.timeValue}>{formatTime(record.check_out)}</Text>
                                    </View>
                                    <View style={styles.timeBlock}>
                                        <Text style={styles.timeLabel}>Hours</Text>
                                        <Text style={styles.timeValue}>
                                            {record.work_hours?.toFixed(1) || '0.0'}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </Card>
                    ))
                )}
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
    subtitle: {
        fontSize: Typography.size.base,
        color: Colors.text.secondary,
        marginTop: Spacing.xs,
    },
    summaryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.md,
        marginBottom: Spacing.xl,
    },
    summaryCard: {
        width: '47%',
        padding: Spacing.lg,
        borderLeftWidth: 4,
    },
    summaryValue: {
        fontSize: Typography.size['2xl'],
        fontWeight: Typography.weight.bold,
        color: Colors.text.primary,
    },
    summaryLabel: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
        marginTop: Spacing.xs,
    },
    sectionTitle: {
        fontSize: Typography.size.lg,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
        marginBottom: Spacing.md,
    },
    recordCard: {
        padding: Spacing.lg,
        marginBottom: Spacing.md,
    },
    recordHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    recordDate: {
        fontSize: Typography.size.base,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
        marginBottom: Spacing.xs,
    },
    recordTimes: {
        flexDirection: 'row',
        gap: Spacing.lg,
    },
    timeBlock: {
        alignItems: 'center',
    },
    timeLabel: {
        fontSize: Typography.size.xs,
        color: Colors.text.tertiary,
    },
    timeValue: {
        fontSize: Typography.size.sm,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
        marginTop: 2,
    },
    emptyCard: {
        padding: Spacing['2xl'],
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        fontSize: Typography.size.base,
        color: Colors.text.secondary,
        marginTop: Spacing.md,
    },
});
