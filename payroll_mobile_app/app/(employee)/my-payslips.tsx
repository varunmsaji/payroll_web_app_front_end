// My Payslips Screen - Employee's personal payslips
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
import { Card, Badge, Loading } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Payroll } from '../../types';

export default function MyPayslipsScreen() {
    const { user } = useAuth();
    const [payslips, setPayslips] = useState<Payroll[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedPayslip, setSelectedPayslip] = useState<Payroll | null>(null);

    const fetchPayslips = useCallback(async () => {
        if (!user?.employee_id) return;

        try {
            const response = await apiClient.payroll.list({});
            const records = Array.isArray(response.data) ? response.data : [];
            // Sort by year and month descending
            records.sort((a: Payroll, b: Payroll) => {
                if (b.year !== a.year) return b.year - a.year;
                return b.month - a.month;
            });
            setPayslips(records);
        } catch (error) {
            console.error('Error fetching payslips:', error);
        } finally {
            setIsLoading(false);
        }
    }, [user?.employee_id]);

    useEffect(() => {
        fetchPayslips();
    }, [fetchPayslips]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchPayslips();
        setRefreshing(false);
    }, [fetchPayslips]);

    const getMonthName = (month: number) => {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return months[month - 1] || 'Unknown';
    };

    const getStatusVariant = (status: string): 'success' | 'warning' | 'info' => {
        switch (status) {
            case 'paid': return 'success';
            case 'generated': return 'warning';
            default: return 'info';
        }
    };

    const formatCurrency = (amount: number) => {
        return `₹${amount.toLocaleString('en-IN')}`;
    };

    if (isLoading) {
        return <Loading fullScreen text="Loading payslips..." />;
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
                    <Text style={styles.title}>My Payslips</Text>
                    <Text style={styles.subtitle}>View your salary history</Text>
                </View>

                {/* Payslip List */}
                {payslips.length === 0 ? (
                    <Card style={styles.emptyCard}>
                        <Icon name="wallet" size={48} color={Colors.text.tertiary} />
                        <Text style={styles.emptyText}>No payslips available</Text>
                    </Card>
                ) : (
                    payslips.map((payslip) => (
                        <Card
                            key={payslip.payroll_id}
                            style={styles.payslipCard}
                            onPress={() => setSelectedPayslip(
                                selectedPayslip?.payroll_id === payslip.payroll_id ? null : payslip
                            )}
                        >
                            <View style={styles.payslipHeader}>
                                <View style={styles.payslipMonth}>
                                    <Icon name="calendar" size={20} color={Colors.primary[600]} />
                                    <Text style={styles.monthText}>
                                        {getMonthName(payslip.month)} {payslip.year}
                                    </Text>
                                </View>
                                <Badge
                                    text={payslip.status.toUpperCase()}
                                    variant={getStatusVariant(payslip.status)}
                                />
                            </View>

                            <View style={styles.salaryRow}>
                                <Text style={styles.netLabel}>Net Salary</Text>
                                <Text style={styles.netAmount}>{formatCurrency(payslip.net_salary)}</Text>
                            </View>

                            {/* Expanded Details */}
                            {selectedPayslip?.payroll_id === payslip.payroll_id && (
                                <View style={styles.detailsSection}>
                                    <View style={styles.divider} />

                                    <Text style={styles.detailsTitle}>Salary Breakdown</Text>

                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Basic Salary</Text>
                                        <Text style={styles.detailValue}>{formatCurrency(payslip.basic_salary)}</Text>
                                    </View>

                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Present Days</Text>
                                        <Text style={styles.detailValue}>{payslip.present_days}</Text>
                                    </View>

                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Absent Days</Text>
                                        <Text style={[styles.detailValue, { color: Colors.error.main }]}>
                                            {payslip.absent_days}
                                        </Text>
                                    </View>

                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Overtime Hours</Text>
                                        <Text style={styles.detailValue}>{payslip.overtime_hours}h</Text>
                                    </View>

                                    <View style={styles.detailRow}>
                                        <Text style={[styles.detailLabel, { color: Colors.success.main }]}>
                                            Overtime Pay
                                        </Text>
                                        <Text style={[styles.detailValue, { color: Colors.success.main }]}>
                                            +{formatCurrency(payslip.overtime_pay)}
                                        </Text>
                                    </View>

                                    <View style={styles.detailRow}>
                                        <Text style={[styles.detailLabel, { color: Colors.error.main }]}>
                                            Deductions
                                        </Text>
                                        <Text style={[styles.detailValue, { color: Colors.error.main }]}>
                                            -{formatCurrency(payslip.deductions)}
                                        </Text>
                                    </View>

                                    <View style={styles.divider} />

                                    <View style={styles.detailRow}>
                                        <Text style={styles.totalLabel}>Net Salary</Text>
                                        <Text style={styles.totalValue}>{formatCurrency(payslip.net_salary)}</Text>
                                    </View>
                                </View>
                            )}

                            <View style={styles.expandHint}>
                                <Icon
                                    name={selectedPayslip?.payroll_id === payslip.payroll_id ? 'chevron-up' : 'chevron-down'}
                                    size={20}
                                    color={Colors.text.tertiary}
                                />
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
    payslipCard: {
        padding: Spacing.lg,
        marginBottom: Spacing.md,
    },
    payslipHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    payslipMonth: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    monthText: {
        fontSize: Typography.size.base,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
    },
    salaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    netLabel: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
    },
    netAmount: {
        fontSize: Typography.size.xl,
        fontWeight: Typography.weight.bold,
        color: Colors.primary[600],
    },
    detailsSection: {
        marginTop: Spacing.md,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border.light,
        marginVertical: Spacing.md,
    },
    detailsTitle: {
        fontSize: Typography.size.sm,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.secondary,
        marginBottom: Spacing.md,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    detailLabel: {
        fontSize: Typography.size.sm,
        color: Colors.text.secondary,
    },
    detailValue: {
        fontSize: Typography.size.sm,
        fontWeight: Typography.weight.medium,
        color: Colors.text.primary,
    },
    totalLabel: {
        fontSize: Typography.size.base,
        fontWeight: Typography.weight.semibold,
        color: Colors.text.primary,
    },
    totalValue: {
        fontSize: Typography.size.lg,
        fontWeight: Typography.weight.bold,
        color: Colors.primary[600],
    },
    expandHint: {
        alignItems: 'center',
        marginTop: Spacing.sm,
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
