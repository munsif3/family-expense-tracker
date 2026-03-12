import { useState, useEffect } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Transaction, UserProfile, PaymentMethod } from '@/types';
import { useAddTransaction } from './useAddTransaction';
import { paymentMethodService } from '@/lib/api/paymentMethods';
import { CATEGORIES } from '@/lib/constants';
import { DatePicker } from '@/components/ui/date-picker';
import { Controller } from 'react-hook-form';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface AddTransactionModalProps {
    transactionToEdit?: Transaction;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    defaultDate?: Date;
    onTransactionSaved?: () => void;
    /** If true, start in full mode (skip quick mode) */
    forceFullMode?: boolean;
    /** If true, pre-set isRecurring to true */
    defaultRecurring?: boolean;
}

const CATEGORY_EMOJI: Record<string, string> = {
    housing: '🏠',
    transportation: '🚗',
    food: '🍔',
    utilities: '⚡',
    healthcare: '💊',
    entertainment: '🎬',
    shopping: '🛍️',
    education: '📚',
    savings: '💰',
    personal: '💇',
    debt: '💳',
    gift: '🎁',
    travel: '✈️',
    salary: '💼',
    business: '🏢',
    investment_income: '📈',
    gift_received: '💶',
    other_income: '💵',
    other: '📦',
};

export function AddTransactionModal({
    transactionToEdit,
    open,
    onOpenChange,
    defaultDate,
    onTransactionSaved,
    forceFullMode,
    defaultRecurring,
}: AddTransactionModalProps) {
    const [quickMode, setQuickMode] = useState(!forceFullMode && !transactionToEdit);
    const { form, loading, submitTransaction } = useAddTransaction(
        transactionToEdit,
        !!open,
        onOpenChange || (() => {}),
        defaultDate,
        onTransactionSaved
    );

    // Reset quick mode state when modal opens/closes
    useEffect(() => {
        if (open) {
            setQuickMode(!forceFullMode && !transactionToEdit);
            if (defaultRecurring) {
                form.setValue('isRecurring', true);
            }
        }
    }, [open, forceFullMode, transactionToEdit, defaultRecurring, form]);

    const selectedType = form.watch('type');
    const filteredCategories = CATEGORIES.filter(c => c.type === selectedType);

    // Fetch household members for "Spent By"
    const { profile } = useAuth();
    const [members, setMembers] = useState<UserProfile[]>([]);
    useEffect(() => {
        const fetchMembers = async () => {
            if (profile?.householdId) {
                try {
                    const q = query(
                        collection(db, 'users'),
                        where('householdId', '==', profile.householdId)
                    );
                    const snapshot = await getDocs(q);
                    setMembers(snapshot.docs.map(d => d.data() as UserProfile));
                } catch (e) { console.error(e); }
            }
        };
        fetchMembers();
    }, [profile?.householdId]);

    // Fetch Payment Methods
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
    const [pmLoading, setPmLoading] = useState(false);

    useEffect(() => {
        const fetchPaymentMethods = async () => {
            if (profile?.householdId) {
                setPmLoading(true);
                try {
                    const methods = await paymentMethodService.getPaymentMethods(profile.householdId);
                    setPaymentMethods(methods);
                } catch (e) { console.error(e); }
                setPmLoading(false);
            }
        };
        fetchPaymentMethods();
    }, [profile?.householdId]);

    // Handle Payment Method Logic
    const selectedPaymentMethodId = form.watch('paymentMethodId');
    useEffect(() => {
        if (selectedPaymentMethodId) {
            const method = paymentMethods.find(m => m.id === selectedPaymentMethodId);
            if (method?.isCommon) {
                form.setValue('isPersonal', false);
            }
        }
    }, [selectedPaymentMethodId, paymentMethods, form]);

    const selectedCategoryId = form.watch('categoryId');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>
                        {transactionToEdit ? 'Edit Transaction' : quickMode ? 'Quick Add' : 'Add Transaction'}
                    </DialogTitle>
                </DialogHeader>
                <form onSubmit={form.handleSubmit(submitTransaction)} className="space-y-4 pt-2">

                    {quickMode ? (
                        /* ===================== QUICK MODE ===================== */
                        <>
                            {/* Type Toggle */}
                            <div className="flex justify-center mb-2">
                                <div className="bg-muted p-1 rounded-full flex gap-1">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            form.setValue('type', 'expense');
                                            form.setValue('categoryId', '');
                                        }}
                                        className={cn(
                                            "px-4 py-1.5 text-sm font-medium rounded-full transition-colors",
                                            selectedType === 'expense' ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                                        )}
                                    >
                                        Expense
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            form.setValue('type', 'income');
                                            form.setValue('categoryId', '');
                                        }}
                                        className={cn(
                                            "px-4 py-1.5 text-sm font-medium rounded-full transition-colors",
                                            selectedType === 'income' ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                                        )}
                                    >
                                        Income
                                    </button>
                                </div>
                            </div>

                            {/* Amount */}
                            <div className="py-4">
                                <Input
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    autoFocus
                                    className={cn(
                                        "text-5xl font-bold h-20 text-center border-none shadow-none focus-visible:ring-0 px-0",
                                        selectedType === 'income' ? "text-green-500" : ""
                                    )}
                                    {...form.register('amount')}
                                />
                                {form.formState.errors.amount && (
                                    <p className="text-sm text-destructive text-center mt-2">{form.formState.errors.amount.message}</p>
                                )}
                            </div>

                            {/* Category Chips */}
                            <div className="space-y-3 pb-2">
                                <div className="flex flex-wrap justify-center gap-2">
                                    {CATEGORIES.filter(c => c.type === selectedType).slice(0, 10).map(cat => (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() => form.setValue('categoryId', cat.id)}
                                            className={cn(
                                                "px-3 py-2 rounded-xl text-sm font-medium transition-all border flex items-center gap-1.5",
                                                "hover:scale-[1.02] active:scale-[0.98]",
                                                selectedCategoryId === cat.id
                                                    ? (selectedType === 'income' ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300 shadow-sm" : "bg-primary text-primary-foreground border-primary shadow-sm")
                                                    : "bg-muted/30 text-muted-foreground border-transparent hover:bg-muted hover:border-border"
                                            )}
                                        >
                                            <span className="text-base leading-none">{CATEGORY_EMOJI[cat.id] || (selectedType === 'income' ? '💵' : '📦')}</span>
                                            <span>{cat.name}</span>
                                        </button>
                                    ))}
                                </div>
                                {form.formState.errors.categoryId && (
                                    <p className="text-sm text-destructive text-center">{form.formState.errors.categoryId.message}</p>
                                )}
                            </div>

                            {/* Description */}
                            <div className="pt-2">
                                <Input 
                                    placeholder="Add a note (optional)..." 
                                    className="border-none bg-muted/50 focus-visible:ring-1 focus-visible:bg-background text-center shadow-none"
                                    {...form.register('description')} 
                                />
                            </div>

                            {/* Toggle to Full Mode */}
                            <button
                                type="button"
                                onClick={() => setQuickMode(false)}
                                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mx-auto mt-4"
                            >
                                <ChevronDown className="h-3 w-3" />
                                More details
                            </button>
                        </>
                    ) : (
                        /* ===================== FULL MODE ===================== */
                        <>
                            {/* Collapse back to quick mode */}
                            {!transactionToEdit && !forceFullMode && (
                                <button
                                    type="button"
                                    onClick={() => setQuickMode(true)}
                                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mx-auto mb-2"
                                >
                                    <ChevronUp className="h-3 w-3" />
                                    Quick mode
                                </button>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Type</Label>
                                    <Select
                                        onValueChange={(val) => {
                                            form.setValue('type', val as 'income' | 'expense');
                                            form.setValue('categoryId', '');
                                        }}
                                        defaultValue={form.getValues('type')}
                                        value={form.watch('type')}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="income">Income</SelectItem>
                                            <SelectItem value="expense">Expense</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2 flex flex-col">
                                    <Label>Date</Label>
                                    <Controller
                                        control={form.control}
                                        name="date"
                                        render={({ field }) => (
                                            <DatePicker
                                                date={field.value ? new Date(field.value) : undefined}
                                                setDate={field.onChange}
                                            />
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select
                                    onValueChange={(val) => form.setValue('categoryId', val)}
                                    value={form.watch('categoryId')}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {filteredCategories.map((cat) => (
                                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {form.formState.errors.categoryId && (
                                    <p className="text-sm text-destructive">{form.formState.errors.categoryId.message}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label>Amount</Label>
                                <Input type="number" step="0.01" placeholder="0.00" {...form.register('amount')} />
                                {form.formState.errors.amount && (
                                    <p className="text-sm text-destructive">{form.formState.errors.amount.message}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <Label>Payment Method</Label>
                                    {paymentMethods.length === 0 && !pmLoading && (
                                        <Link href="/settings" className="text-xs text-blue-600 hover:underline" onClick={() => onOpenChange?.(false)}>
                                            + Add Method
                                        </Link>
                                    )}
                                </div>
                                <Select
                                    onValueChange={(val) => form.setValue('paymentMethodId', val)}
                                    value={form.watch('paymentMethodId')}
                                    disabled={pmLoading || paymentMethods.length === 0}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={pmLoading ? "Loading..." : (paymentMethods.length === 0 ? "No methods set" : "Select payment method")} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {paymentMethods.map((method) => (
                                            <SelectItem key={method.id} value={method.id}>
                                                {method.name} {method.isCommon ? '(Common)' : '(Personal)'}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Spent By</Label>
                                <Select
                                    onValueChange={(val) => form.setValue('spentBy', val)}
                                    value={form.watch('spentBy') || profile?.uid}
                                    defaultValue={profile?.uid}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Who spent this?" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {members.map((m) => (
                                            <SelectItem key={m.uid} value={m.uid}>
                                                {m.displayName || m.email || 'Member'}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="isPersonal"
                                    className="h-4 w-4 rounded border-gray-300"
                                    {...form.register('isPersonal')}
                                />
                                <Label htmlFor="isPersonal" className="font-normal cursor-pointer">
                                    This is a personal expense (not shared)
                                </Label>
                            </div>
                            {selectedPaymentMethodId && paymentMethods.find(m => m.id === selectedPaymentMethodId)?.isCommon && (
                                <p className="text-xs text-muted-foreground ml-6">
                                    Common payment method selected. This is likely a shared expense.
                                </p>
                            )}

                            <div className="space-y-2">
                                <Label>Description</Label>
                                <Input placeholder="What was this for?" {...form.register('description')} />
                                {form.formState.errors.description && (
                                    <p className="text-sm text-destructive">{form.formState.errors.description.message}</p>
                                )}
                            </div>

                            {!transactionToEdit && (
                                <div className="flex items-center space-x-2 rounded-md border p-3">
                                    <div className="flex-1">
                                        <Label htmlFor="recurring" className="text-sm font-medium">Recurring Transaction?</Label>
                                        <p className="text-xs text-muted-foreground">Automatically create this transaction in the future.</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            id="recurring"
                                            className="h-4 w-4 rounded border-gray-300"
                                            {...form.register('isRecurring')}
                                        />
                                        {form.watch('isRecurring') && (
                                            <Select
                                                onValueChange={(val) => form.setValue('interval', val as 'weekly' | 'monthly' | 'yearly')}
                                                value={form.watch('interval')}
                                            >
                                                <SelectTrigger className="w-[110px] h-8 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="weekly">Weekly</SelectItem>
                                                    <SelectItem value="monthly">Monthly</SelectItem>
                                                    <SelectItem value="yearly">Yearly</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading && <LoadingSpinner size="sm" className="mr-2" />}
                        {transactionToEdit ? 'Update Transaction' : 'Save Transaction'}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
