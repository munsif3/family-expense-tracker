'use client';

import { useMemo } from 'react';
import { startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { Transaction } from '@/types';
import { toJsDate } from '@/lib/utils';

interface SavingsScoreInput {
    transactions: Transaction[];
    /** Budget status array: each item has `spent` and `budgetAnnual` (for the year, so monthly = budgetAnnual / 12) */
    budgetStatus: { spent: number; budgetAnnual: number }[];
    /** Has the user made any goal contribution this month? */
    hasGoalContribution: boolean;
}

export interface SavingsScoreResult {
    score: number; // 0-100
    breakdown: {
        budgetAdherence: number;   // 0-40
        savingsRate: number;       // 0-30
        loggingConsistency: number; // 0-20
        goalContribution: number;  // 0-10
    };
    color: 'red' | 'yellow' | 'green';
    label: string;
}

export function useSavingsScore({
    transactions,
    budgetStatus,
    hasGoalContribution,
}: SavingsScoreInput): SavingsScoreResult {
    return useMemo(() => {
        const now = new Date();
        const monthStart = startOfMonth(now);
        const monthEnd = endOfMonth(now);
        const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
        const daysSoFar = eachDayOfInterval({ start: monthStart, end: now });

        // Filter to current month
        const monthTransactions = transactions.filter(t => {
            const d = toJsDate(t.date);
            return d >= monthStart && d <= monthEnd;
        });

        // 1. Budget Adherence (40 points)
        // % of categories that are under budget (monthly = annual / 12)
        let budgetAdherence = 0;
        if (budgetStatus.length > 0) {
            const underBudgetCount = budgetStatus.filter(b => {
                const monthlyBudget = b.budgetAnnual / 12;
                return monthlyBudget <= 0 || b.spent <= monthlyBudget;
            }).length;
            budgetAdherence = Math.round((underBudgetCount / budgetStatus.length) * 40);
        } else {
            budgetAdherence = 20; // Give half credit if no budgets set
        }

        // 2. Savings Rate (30 points)
        // (Income - Expenses) / Income
        const income = monthTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        const expenses = monthTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        let savingsRate = 0;
        if (income > 0) {
            const rate = (income - expenses) / income;
            // Map: rate >= 0.3 → full 30, rate <= 0 → 0, linear between
            savingsRate = Math.round(Math.min(Math.max(rate / 0.3, 0), 1) * 30);
        } else if (monthTransactions.length === 0) {
            savingsRate = 15; // Give half credit if no data
        }

        // 3. Logging Consistency (20 points)
        // Days with at least 1 transaction / days so far this month
        const daysWithLogs = new Set<string>();
        monthTransactions.forEach(t => {
            const d = toJsDate(t.date);
            daysWithLogs.add(d.toDateString());
        });
        const consistencyRatio = daysSoFar.length > 0
            ? daysWithLogs.size / daysSoFar.length
            : 0;
        const loggingConsistency = Math.round(consistencyRatio * 20);

        // 4. Goal Contribution (10 points)
        const goalContribution = hasGoalContribution ? 10 : 0;

        // Total
        const score = budgetAdherence + savingsRate + loggingConsistency + goalContribution;

        const color = score >= 70 ? 'green' : score >= 40 ? 'yellow' : 'red';
        const label = score >= 70 ? 'Great' : score >= 40 ? 'Fair' : 'Needs Work';

        return {
            score,
            breakdown: {
                budgetAdherence,
                savingsRate,
                loggingConsistency,
                goalContribution,
            },
            color,
            label,
        };
    }, [transactions, budgetStatus, hasGoalContribution]);
}
