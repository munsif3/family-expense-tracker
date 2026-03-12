import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '@/features/auth/AuthContext';
import { Transaction } from '@/types';
import { transactionService } from '@/lib/api/transactions';
import { CATEGORIES } from '@/lib/constants';

const transactionSchema = z.object({
    type: z.enum(['income', 'expense']),
    amount: z.string().min(1, "Amount is required"),
    categoryId: z.string().min(1, "Category is required"),
    description: z.string().min(1, "Description is required"),
    date: z.date(),
    isRecurring: z.boolean().optional(),
    interval: z.enum(['weekly', 'monthly', 'yearly']).optional(),
    spentBy: z.string().optional(),
    isPersonal: z.boolean().optional(),
    paymentMethodId: z.string().optional(),
});

export type TransactionFormValues = z.infer<typeof transactionSchema>;

export function useAddTransaction(
    transactionToEdit?: Transaction,
    open?: boolean,
    onOpenChange?: (open: boolean) => void,
    defaultDate?: Date,
    onTransactionSaved?: () => void,
) {
    const { user, profile, household } = useAuth();
    const [loading, setLoading] = useState(false);

    // Load last-used payment method from localStorage
    const lastPaymentMethod = typeof window !== 'undefined'
        ? localStorage.getItem('lastPaymentMethod') || ''
        : '';

    const form = useForm<TransactionFormValues>({
        resolver: zodResolver(transactionSchema),
        defaultValues: {
            type: 'expense',
            date: new Date(),
            categoryId: '',
            amount: '',
            description: '',
            isRecurring: false,
            interval: 'monthly',
            paymentMethodId: lastPaymentMethod,
        },
    });

    useEffect(() => {
        if (transactionToEdit) {
            form.reset({
                type: transactionToEdit.type,
                amount: transactionToEdit.amount.toString(),
                categoryId: transactionToEdit.categoryId,
                description: transactionToEdit.description,
                date: transactionToEdit.date.toDate(),
                spentBy: transactionToEdit.spentBy,
                isPersonal: transactionToEdit.isPersonal || false,
                isRecurring: false, // Editing recurrence not supported in this modal yet
                paymentMethodId: transactionToEdit.paymentMethodId || '',
            });
        } else {
            if (open) {
                form.reset({
                    type: 'expense',
                    amount: '',
                    categoryId: '',
                    description: '',
                    date: defaultDate || new Date(),
                    isRecurring: false,
                    interval: 'monthly',
                    paymentMethodId: '',
                });
            }
        }
    }, [transactionToEdit, open, form, defaultDate]);

    const submitTransaction = async (data: TransactionFormValues) => {
        if (!user || !profile?.householdId) return;
        setLoading(true);

        try {
            const payload = {
                type: data.type,
                amount: parseFloat(data.amount),
                currency: household?.currency || 'USD',
                categoryId: data.categoryId,
                categoryName: CATEGORIES.find(c => c.id === data.categoryId)?.name || 'Other',
                description: data.description,
                date: data.date,
                spentBy: data.spentBy || user.uid, // Fallback to current user if missing
                isPersonal: data.isPersonal || false,
                paymentMethodId: data.paymentMethodId,
            };

            const fullPayload = {
                ...payload,
                householdId: profile.householdId,
                userId: user.uid,
                isRecurring: !!data.isRecurring,
                attachments: [] as any[]
            };

            if (transactionToEdit) {
                await transactionService.updateTransaction(transactionToEdit.id, payload);

                // Update Budget Aggregates: Remove old, Add new
                const { updateBudgetAggregate } = await import('@/features/budget/budgetAggregations');
                await updateBudgetAggregate(transactionToEdit, 'remove', profile.householdId);
                await updateBudgetAggregate(fullPayload as unknown as Transaction, 'add', profile.householdId);
            } else {
                await transactionService.addTransaction(payload, profile.householdId, user.uid);

                // Update Budget Aggregates: Add new
                const { updateBudgetAggregate } = await import('@/features/budget/budgetAggregations');
                await updateBudgetAggregate(fullPayload as unknown as Transaction, 'add', profile.householdId);

                // Handle Recurring creation
                if (data.isRecurring && data.interval) {
                    await transactionService.addRecurringTransaction(
                        payload,
                        profile.householdId,
                        data.interval
                    );
                }
            }

            onOpenChange?.(false);
            if (!transactionToEdit) form.reset();

            // Save last-used payment method for smart defaults
            if (data.paymentMethodId) {
                localStorage.setItem('lastPaymentMethod', data.paymentMethodId);
            }

            // Notify parent (used for streak updates, etc.)
            onTransactionSaved?.();
        } catch (error) {
            console.error("Error saving transaction:", error);
        } finally {
            setLoading(false);
        }
    };

    return {
        form,
        loading,
        submitTransaction,
    };
}
