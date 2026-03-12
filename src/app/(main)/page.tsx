'use client';

import { startOfMonth } from 'date-fns';

import { useState, useMemo } from 'react';
import { useTransactionsList } from '@/features/transactions/useTransactionsList';
import { useAuth } from '@/features/auth/AuthContext';
import { CashflowChart } from '@/features/dashboard/CashflowChart';
import { CategoryPieChart } from '@/features/dashboard/CategoryPieChart';
import { TrendChart } from '@/features/dashboard/TrendChart';
import { TransactionList } from '@/features/transactions/TransactionList';
import { Card, CardContent, CardTitle, CardHeader } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ArrowDownLeft, ArrowUpRight, Wallet, Plus } from 'lucide-react';
import { formatCurrency, toJsDate } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useFinancialInsights } from '@/features/insights/useFinancialInsights';
import { InsightsWidget } from '@/features/insights/InsightsWidget';
import { useDashboardMetrics } from '@/features/dashboard/useDashboardMetrics';
import { useStreak } from '@/features/gamification/useStreak';
import { StreakBadge } from '@/features/gamification/StreakBadge';
import { useSavingsScore } from '@/features/gamification/useSavingsScore';
import { SavingsScoreGauge } from '@/features/gamification/SavingsScoreGauge';
import { useBudget } from '@/features/budget/useBudget';
import { AddTransactionModal } from '@/features/transactions/AddTransactionModal';

export default function DashboardPage() {
    const [isAddOpen, setIsAddOpen] = useState(false);
    const { transactions, loading } = useTransactionsList();
    const { household, user } = useAuth();
    const [viewMode, setViewMode] = useState<'family' | 'personal'>('family');
    const currency = household?.currency || 'USD';



    const displayedTransactions = useMemo(() => {
        if (viewMode === 'family') {
            // Family view: Show all EXCEPT personal expenses
            return transactions.filter(t => !t.isPersonal);
        }
        // Personal view: Show ONLY personal transactions spent by ME
        return transactions.filter(t => t.isPersonal && (t.spentBy === user?.uid || (!t.spentBy && t.userId === user?.uid)));
    }, [transactions, viewMode, user]);

    const { insights, stats } = useFinancialInsights(displayedTransactions);

    // Filter for current month for the summary cards
    const currentMonthTransactions = useMemo(() => {
        const now = new Date();
        const start = startOfMonth(now);
        return displayedTransactions.filter(t => {
            return toJsDate(t.date) >= start;
        });
    }, [displayedTransactions]);

    // Calculate summary using hook
    const summary = useDashboardMetrics(currentMonthTransactions);

    // Gamification
    const { streak, milestoneLevel } = useStreak();
    const { budgetStatus } = useBudget();
    const savingsScore = useSavingsScore({
        transactions: displayedTransactions,
        budgetStatus: budgetStatus.map(b => ({ spent: b.spent, budgetAnnual: b.budgetAnnual })),
        hasGoalContribution: false, // Will be wired to goals in Phase 2
    });

    if (loading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <LoadingSpinner size="lg" text="Loading dashboard..." />
            </div>
        );
    }


    return (
        <div className="space-y-8 pb-20 md:pb-0">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
                        <p className="text-muted-foreground mt-1">Overview of your family finances</p>
                    </div>
                    <StreakBadge currentStreak={streak.currentStreak} milestoneLevel={milestoneLevel} />
                </div>
                <div className="flex items-center gap-4">
                    <Tabs value={viewMode} onValueChange={(v: string) => setViewMode(v as 'family' | 'personal')}>
                        <TabsList>
                            <Tooltip content="All household transactions excluding personal expenses." side="bottom">
                                <TabsTrigger value="family">Family View</TabsTrigger>
                            </Tooltip>
                            <Tooltip content="All transactions spent by you (Strictly Personal)." side="bottom">
                                <TabsTrigger value="personal">My View</TabsTrigger>
                            </Tooltip>
                        </TabsList>
                    </Tabs>
                    <Button onClick={() => setIsAddOpen(true)} className="hidden md:flex gap-2">
                        <Plus className="h-4 w-4" />
                        Add Transaction
                    </Button>
                </div>
            </div>

            <AddTransactionModal 
                open={isAddOpen} 
                onOpenChange={setIsAddOpen} 
            />

            {/* Monthly Savings Score */}
            <SavingsScoreGauge result={savingsScore} />

            <InsightsWidget insights={insights} />

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <Tooltip
                        content={viewMode === 'family'
                            ? "Total Household Income - Shared Expenses"
                            : "Your Total Income - Your Total Spending"}
                        side="top"
                    >
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 cursor-help">
                            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
                            <Wallet className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                    </Tooltip>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(summary.balance, currency)}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Current month net flow
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <Tooltip
                        content={viewMode === 'family'
                            ? "All income sources from household members"
                            : "Income strictly attributed to you (Personal)"}
                        side="top"
                    >
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 cursor-help">
                            <CardTitle className="text-sm font-medium">Income</CardTitle>
                            <ArrowDownLeft className="h-4 w-4 text-green-500" />
                        </CardHeader>
                    </Tooltip>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">+{formatCurrency(summary.income, currency)}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            This month
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <Tooltip
                        content={viewMode === 'family'
                            ? "Shared household expenses (excludes personal items)"
                            : "Your strictly personal expenses (excludes shared items)"}
                        side="top"
                    >
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 cursor-help">
                            <CardTitle className="text-sm font-medium">Expenses</CardTitle>
                            <ArrowUpRight className="h-4 w-4 text-red-500" />
                        </CardHeader>
                    </Tooltip>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">-{formatCurrency(summary.expenses, currency)}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            This month
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                {/* Cashflow Bar Chart */}
                <div className="col-span-4">
                    <CashflowChart transactions={currentMonthTransactions} currency={currency} />
                </div>

                {/* Recent Transactions List */}
                <div className="col-span-3">
                    <TransactionList transactions={displayedTransactions} compact />
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <CategoryPieChart transactions={currentMonthTransactions} currency={currency} />
                <TrendChart transactions={currentMonthTransactions} currency={currency} />
            </div>
        </div>
    );
}
// Force rebuild
