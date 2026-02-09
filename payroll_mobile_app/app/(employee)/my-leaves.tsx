// My Leaves Screen - Employee's leave requests and applications
import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    RefreshControl,
    TouchableOpacity,
    Modal,
    TextInput,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Badge, Loading, Button } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Leave } from '../../types';

const LEAVE_TYPES = ['Casual', 'Sick', 'Annual', 'Maternity', 'Paternity', 'Unpaid'];

export default function MyLeavesScreen() {
    const { user } = useAuth();
    const [leaves, setLeaves] = useState<Leave[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [showApplyModal, setShowApplyModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form state
    const [leaveType, setLeaveType] = useState('Casual');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [reason, setReason] = useState('');

    const fetchLeaves = useCallback(async () => {
        if (!user?.employee_id) return;

        try {
            const response = await apiClient.leaves.list({ employee_id: user.employee_id });
            const records = Array.isArray(response.data) ? response.data : [];
            // Sort by created_at descending
            records.sort((a: Leave, b: Leave) =>
                new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            setLeaves(records);
        } catch (error) {
            console.error('Error fetching leaves:', error);
        } finally {
            setIsLoading(false);
        }
    }, [user?.employee_id]);

    useEffect(() => {
        fetchLeaves();
    }, [fetchLeaves]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchLeaves();
        setRefreshing(false);
    }, [fetchLeaves]);

    const handleApplyLeave = async () => {
        if (!startDate || !endDate || !reason.trim()) {
            alert('Please fill all fields');
            return;
        }

        setIsSubmitting(true);
        try {
            await apiClient.leaves.create({
                employee_id: user?.employee_id,
                leave_type: leaveType,
                start_date: startDate,
                end_date: endDate,
                reason: reason.trim(),
            });

            setShowApplyModal(false);
            resetForm();
            await fetchLeaves();
        } catch (error: any) {
            alert(error.response?.data?.detail || 'Failed to apply for leave');
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetForm = () => {
        setLeaveType('Casual');
        setStartDate('');
        setEndDate('');
        setReason('');
    };

    const getStatusVariant = (status: string): 'success' | 'error' | 'warning' => {
        switch (status) {
            case 'approved': return 'success';
            case 'rejected': return 'error';
            default: return 'warning';
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const calculateDays = (start: string, end: string) => {
        const startDate = new Date(start);
        const endDate = new Date(end);
        const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return diffDays;
    };

    // Count leaves by status
    const pendingCount = leaves.filter(l => l.status === 'pending').length;
    const approvedCount = leaves.filter(l => l.status === 'approved').length;
    const rejectedCount = leaves.filter(l => l.status === 'rejected').length;

    if (isLoading) {
        return <Loading fullScreen text="Loading leaves..." />;
    }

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
                        <Text style={styles.title}>My Leaves</Text>
                        <Text style={styles.subtitle}>Manage your leave requests</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.applyButton}
                        onPress={() => setShowApplyModal(true)}
                    >
                        <Icon name="plus" size={20} color={Colors.text.inverse} />
                        <Text style={styles.applyButtonText}>Apply</Text>
                    </TouchableOpacity>
                </View>

                {/* Summary Cards */}
                <View style={styles.summaryRow}>
                    <Card style={StyleSheet.flatten([styles.summaryCard, { borderTopColor: Colors.warning.main }])}>
                        <Text style={styles.summaryValue}>{pendingCount}</Text>
                        <Text style={styles.summaryLabel}>Pending</Text>
                    </Card>
                    <Card style={StyleSheet.flatten([styles.summaryCard, { borderTopColor: Colors.success.main }])}>
                        <Text style={styles.summaryValue}>{approvedCount}</Text>
                        <Text style={styles.summaryLabel}>Approved</Text>
                    </Card>
                    <Card style={StyleSheet.flatten([styles.summaryCard, { borderTopColor: Colors.error.main }])}>
                        <Text style={styles.summaryValue}>{rejectedCount}</Text>
                        <Text style={styles.summaryLabel}>Rejected</Text>
                    </Card>
                </View>

                {/* Leave List */}
                <Text style={styles.sectionTitle}>Leave History</Text>

                {leaves.length === 0 ? (
                    <Card style={styles.emptyCard}>
                        <Icon name="calendar-check" size={48} color={Colors.text.tertiary} />
                        <Text style={styles.emptyText}>No leave requests</Text>
                        <Text style={styles.emptySubtext}>Tap "Apply" to request leave</Text>
                    </Card>
                ) : (
                    leaves.map((leave) => (
                        <Card key={leave.leave_id} style={styles.leaveCard}>
                            <View style={styles.leaveHeader}>
                                <View>
                                    <Text style={styles.leaveType}>{leave.leave_type} Leave</Text>
                                    <Text style={styles.leaveDates}>
                                        {formatDate(leave.start_date)} - {formatDate(leave.end_date)}
                                    </Text>
                                </View>
                                <Badge
                                    text={leave.status.toUpperCase()}
                                    variant={getStatusVariant(leave.status)}
                                />
                            </View>

                            <View style={styles.leaveDetails}>
                                <View style={styles.leaveDetail}>
                                    <Icon name="calendar" size={16} color={Colors.text.tertiary} />
                                    <Text style={styles.leaveDetailText}>
                                        {calculateDays(leave.start_date, leave.end_date)} day(s)
                                    </Text>
                                </View>
                                {leave.reason && (
                                    <Text style={styles.leaveReason} numberOfLines={2}>
                                        {leave.reason}
                                    </Text>
                                )}
                            </View>
                        </Card>
                    ))
                )}
            </ScrollView>

            {/* Apply Leave Modal */}
            <Modal
                visible={showApplyModal}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowApplyModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Apply for Leave</Text>
                            <TouchableOpacity onPress={() => setShowApplyModal(false)}>
                                <Icon name="close" size={24} color={Colors.text.primary} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody}>
                            {/* Leave Type */}
                            <Text style={styles.inputLabel}>Leave Type</Text>
                            <View style={styles.typeSelector}>
                                {LEAVE_TYPES.map((type) => (
                                    <TouchableOpacity
                                        key={type}
                                        style={[
                                            styles.typeOption,
                                            leaveType === type && styles.typeOptionSelected
                                        ]}
                                        onPress={() => setLeaveType(type)}
                                    >
                                        <Text style={[
                                            styles.typeOptionText,
                                            leaveType === type && styles.typeOptionTextSelected
                                        ]}>
                                            {type}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* Start Date */}
                            <Text style={styles.inputLabel}>Start Date</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={Colors.text.tertiary}
                                value={startDate}
                                onChangeText={setStartDate}
                            />

                            {/* End Date */}
                            <Text style={styles.inputLabel}>End Date</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={Colors.text.tertiary}
                                value={endDate}
                                onChangeText={setEndDate}
                            />

                            {/* Reason */}
                            <Text style={styles.inputLabel}>Reason</Text>
                            <TextInput
                                style={[styles.input, styles.textArea]}
                                placeholder="Enter reason for leave..."
                                placeholderTextColor={Colors.text.tertiary}
                                value={reason}
                                onChangeText={setReason}
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                            />
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <Button
                                title="Cancel"
                                variant="outline"
                                onPress={() => setShowApplyModal(false)}
                                style={{ flex: 1 }}
                            />
                            <Button
                                title="Submit"
                                onPress={handleApplyLeave}
                                loading={isSubmitting}
                                style={{ flex: 1 }}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
    applyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary[600],
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.lg,
        gap: Spacing.xs,
    },
    applyButtonText: {
        color: Colors.text.inverse,
        fontWeight: Typography.weight.semibold,
        fontSize: Typography.size.sm,
    },
    summaryRow: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginBottom: Spacing.xl,
    },
    summaryCard: {
        flex: 1,
        padding: Spacing.md,
        borderTopWidth: 3,
        alignItems: 'center',
    },
    summaryValue: {
        fontSize: Typography.size.xl,
        fontWeight: Typography.weight.bold,
        color: Colors.text.primary,
    },
    summaryLabel: {
        fontSize: Typography.size.xs,
        color: Colors.text.secondary,
        marginTop: Spacing.xs,
    },
    sectionTitle: {
        fontSize: Typography.size.lg,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
        marginBottom: Spacing.md,
    },
    leaveCard: {
        padding: Spacing.lg,
        marginBottom: Spacing.md,
    },
    leaveHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: Spacing.md,
    },
    leaveType: {
        fontSize: Typography.size.base,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
    },
    leaveDates: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
        marginTop: Spacing.xs,
    },
    leaveDetails: {
        gap: Spacing.sm,
    },
    leaveDetail: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
    },
    leaveDetailText: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
    },
    leaveReason: {
        fontSize: Typography.size.sm,
        color: Colors.text.tertiary,
        fontStyle: 'italic',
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
    emptySubtext: {
        fontSize: Typography.size.sm,
        color: Colors.text.tertiary,
        marginTop: Spacing.xs,
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.background.primary,
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border.light,
    },
    modalTitle: {
        fontSize: Typography.size.lg,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
    },
    modalBody: {
        padding: Spacing.lg,
    },
    modalFooter: {
        flexDirection: 'row',
        gap: Spacing.md,
        padding: Spacing.lg,
        borderTopWidth: 1,
        borderTopColor: Colors.border.light,
    },
    inputLabel: {
        fontSize: Typography.size.sm,
        fontWeight: Typography.weight.medium,
        color: Colors.text.primary,
        marginBottom: Spacing.sm,
        marginTop: Spacing.md,
    },
    input: {
        backgroundColor: Colors.background.secondary,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        fontSize: Typography.size.base,
        color: Colors.text.primary,
        borderWidth: 1,
        borderColor: Colors.border.light,
    },
    textArea: {
        height: 100,
    },
    typeSelector: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
    },
    typeOption: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.background.secondary,
        borderWidth: 1,
        borderColor: Colors.border.light,
    },
    typeOptionSelected: {
        backgroundColor: Colors.primary[600],
        borderColor: Colors.primary[600],
    },
    typeOptionText: {
        fontSize: Typography.size.sm,
        color: Colors.text.primary,
    },
    typeOptionTextSelected: {
        color: Colors.text.inverse,
    },
});
