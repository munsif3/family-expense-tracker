import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Asset } from '@/types';
import { useAddAsset } from './useAddAsset';
import { DatePicker } from '@/components/ui/date-picker';
import { Controller } from 'react-hook-form';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { cn } from '@/lib/utils';

interface AddAssetModalProps {
    assetToEdit?: Asset;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

const TYPE_CARDS: { value: string; label: string; emoji: string; description: string }[] = [
    { value: 'FD', label: 'Fixed Deposit', emoji: '🏦', description: 'Bank FDs with interest' },
    { value: 'Gold', label: 'Gold / Silver', emoji: '🥇', description: 'Physical or digital gold' },
    { value: 'Stock', label: 'Stocks / MFs', emoji: '📈', description: 'Stocks & mutual funds' },
    { value: 'Property', label: 'Real Estate', emoji: '🏠', description: 'Land, flat, or house' },
    { value: 'Crypto', label: 'Crypto', emoji: '₿', description: 'Bitcoin, Ethereum, etc.' },
    { value: 'Jewellery', label: 'Jewellery', emoji: '💎', description: 'Gold, diamond jewellery' },
    { value: 'MonthlySaving', label: 'Monthly Saving', emoji: '🐖', description: 'SIP or recurring deposit' },
    { value: 'Bank', label: 'Bank Account', emoji: '💳', description: 'Savings or current account' },
];

export function AddAssetModal({ assetToEdit, open: controlledOpen, onOpenChange }: AddAssetModalProps) {
    const [internalOpen, setInternalOpen] = useState(false);
    const [step, setStep] = useState(assetToEdit ? 2 : 1); // Skip step 1 if editing

    const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
    const setOpen = (val: boolean) => {
        if (!val) setStep(assetToEdit ? 2 : 1); // Reset on close
        (onOpenChange || setInternalOpen)(val);
    };

    const { form, loading, submitAsset, ASSET_TYPES, members } = useAddAsset(assetToEdit, isOpen, setOpen);
    const selectedType = form.watch('type');
    const isForeign = form.watch('isForeignCurrency');

    // Auto-calculate home currency amount
    const originalAmount = form.watch('originalAmount');
    const exchangeRate = form.watch('exchangeRate');
    if (isForeign && originalAmount && exchangeRate) {
        const calculated = (parseFloat(originalAmount) * parseFloat(exchangeRate)).toFixed(2);
        if (!isNaN(parseFloat(calculated)) && form.getValues('amountInvested') !== calculated) {
            form.setValue('amountInvested', calculated, { shouldValidate: true });
        }
    }

    const handleTypeSelect = (type: string) => {
        form.setValue('type', type);
        setStep(2);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setOpen}>
            {!assetToEdit && controlledOpen === undefined && (
                <DialogTrigger asChild>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" /> Add Investment
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {assetToEdit ? 'Edit Investment' : step === 1 ? 'Choose Asset Type' : step === 2 ? `Add ${TYPE_CARDS.find(t => t.value === selectedType)?.label || 'Investment'}` : 'Review & Save'}
                    </DialogTitle>
                    <DialogDescription>
                        {step === 1 ? 'What type of investment do you want to track?' : step === 2 ? 'Fill in the details for your asset.' : 'Review your entry before saving.'}
                    </DialogDescription>
                </DialogHeader>

                {/* Step Indicator */}
                {!assetToEdit && (
                    <div className="flex items-center justify-center gap-2 py-2">
                        {[1, 2, 3].map(s => (
                            <div key={s} className={cn(
                                "w-8 h-1 rounded-full transition-all",
                                s <= step ? "bg-primary" : "bg-muted"
                            )} />
                        ))}
                    </div>
                )}

                {/* ====== STEP 1: Type Picker ====== */}
                {step === 1 && (
                    <div className="grid grid-cols-2 gap-3 py-2">
                        {TYPE_CARDS.map(card => (
                            <button
                                key={card.value}
                                type="button"
                                onClick={() => handleTypeSelect(card.value)}
                                className={cn(
                                    "flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all",
                                    "hover:border-primary hover:bg-primary/5 hover:scale-[1.02] active:scale-[0.98]",
                                    selectedType === card.value
                                        ? "border-primary bg-primary/5 shadow-sm"
                                        : "border-muted bg-background"
                                )}
                            >
                                <span className="text-2xl">{card.emoji}</span>
                                <span className="text-sm font-semibold">{card.label}</span>
                                <span className="text-[10px] text-muted-foreground text-center leading-tight">{card.description}</span>
                            </button>
                        ))}
                    </div>
                )}

                {/* ====== STEP 2: Asset Details ====== */}
                {step === 2 && (
                    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
                    <form id="asset-form" onSubmit={form.handleSubmit(submitAsset as any)} className="space-y-4 py-2">
                        {/* Common Fields */}
                        <div className="space-y-2">
                            <Label>Name</Label>
                            <Input placeholder="Asset Name" {...form.register('name')} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Amount Invested</Label>
                                <Input
                                    type="number" step="0.01" placeholder="0.00"
                                    {...form.register('amountInvested')}
                                    readOnly={!!isForeign}
                                    className={isForeign ? "bg-muted" : ""}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Current Value</Label>
                                <Input type="number" step="0.01" placeholder="(Optional)" {...form.register('currentValue')} />
                            </div>
                        </div>

                        <div className="flex items-center space-x-2">
                            <input type="checkbox" id="isForeign" className="h-4 w-4 rounded border-gray-300 accent-primary" {...form.register('isForeignCurrency')} />
                            <Label htmlFor="isForeign" className="font-normal text-xs text-muted-foreground cursor-pointer">Paid in foreign currency?</Label>
                        </div>

                        {isForeign && (
                            <div className="p-3 bg-muted/30 rounded-md space-y-3 border border-dashed">
                                <div className="grid grid-cols-3 gap-2">
                                    <Input type="number" step="0.01" placeholder="Amount" {...form.register('originalAmount')} />
                                    <Input placeholder="Currency (SGD)" {...form.register('originalCurrency')} />
                                    <Input type="number" step="0.01" placeholder="Rate" {...form.register('exchangeRate')} />
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Buy Date</Label>
                            <Controller
                                control={form.control}
                                name="buyDate"
                                render={({ field }) => (
                                    <DatePicker date={field.value ? new Date(field.value) : undefined} setDate={(date) => field.onChange(date ? date.toISOString().split('T')[0] : '')} />
                                )}
                            />
                        </div>

                        {/* ---- Type-Specific Fields ---- */}
                        {selectedType === 'FD' && (
                            <div className="space-y-3 p-3 rounded-lg bg-muted/20 border">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">FD Details</p>
                                <Input placeholder="Bank Name" {...form.register('bankName')} />
                                <Input placeholder="Interest Rate %" {...form.register('interestRate')} />
                                <div className="space-y-1">
                                    <Label className="text-xs">Maturity Date</Label>
                                    <Controller
                                        control={form.control}
                                        name="maturityDate"
                                        render={({ field }) => (
                                            <DatePicker date={field.value ? new Date(field.value) : undefined} setDate={(date) => field.onChange(date ? date.toISOString().split('T')[0] : '')} />
                                        )}
                                    />
                                </div>
                            </div>
                        )}

                        {selectedType === 'Gold' && (
                            <div className="space-y-3 p-3 rounded-lg bg-muted/20 border">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Gold Details</p>
                                <Input placeholder="Weight in grams" {...form.register('weightInGrams')} />
                                <Input placeholder="Purity (e.g. 24K)" {...form.register('purityInKarats')} />
                            </div>
                        )}

                        {selectedType === 'Stock' && (
                            <div className="space-y-3 p-3 rounded-lg bg-muted/20 border">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stock Details</p>
                                <Input placeholder="Ticker Symbol" {...form.register('ticker')} />
                                <Input placeholder="Quantity" {...form.register('quantity')} />
                            </div>
                        )}

                        {selectedType === 'Property' && (
                            <div className="space-y-3 p-3 rounded-lg bg-muted/20 border">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Property Details</p>
                                <Input placeholder="Location" {...form.register('location')} />
                                <Input placeholder="Area (sqft)" {...form.register('areaInSqFt')} />
                            </div>
                        )}

                        {selectedType === 'MonthlySaving' && (
                            <div className="space-y-3 p-3 rounded-lg bg-muted/20 border">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">SIP Details</p>
                                <Input placeholder="Monthly Amount" {...form.register('monthlyAmount')} />
                                <div className="space-y-1">
                                    <Label className="text-xs">Start Date</Label>
                                    <Controller
                                        control={form.control}
                                        name="startDate"
                                        render={({ field }) => (
                                            <DatePicker date={field.value ? new Date(field.value) : undefined} setDate={(date) => field.onChange(date ? date.toISOString().split('T')[0] : '')} />
                                        )}
                                    />
                                </div>
                            </div>
                        )}

                        {selectedType === 'Crypto' && (
                            <div className="space-y-3 p-3 rounded-lg bg-muted/20 border">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Crypto Details</p>
                                <Input placeholder="Symbol (e.g. BTC)" {...form.register('symbol')} />
                                <Input placeholder="Quantity" {...form.register('quantity')} />
                                <Input placeholder="Wallet (optional)" {...form.register('wallet')} />
                            </div>
                        )}

                        {selectedType === 'Jewellery' && (
                            <div className="space-y-3 p-3 rounded-lg bg-muted/20 border">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Jewellery Details</p>
                                <Input placeholder="Description" {...form.register('description')} />
                                <Input placeholder="Weight (g)" {...form.register('weightInGrams')} />
                                <Input placeholder="Valuation" {...form.register('valuation')} />
                            </div>
                        )}

                        {/* Source */}
                        <div className="space-y-2">
                            <Label>Source</Label>
                            <Input placeholder="e.g. Savings from Bank A" {...form.register('source')} />
                        </div>

                        {/* Owners */}
                        <div className="space-y-2">
                            <Label>Owners</Label>
                            <div className="space-y-2 border rounded-md p-3">
                                {members.length === 0 && <p className="text-sm text-muted-foreground">Loading members...</p>}
                                {members.map(member => (
                                    <div key={member.uid} className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            id={`owner-${member.uid}`}
                                            checked={form.watch('ownerIds')?.includes(member.uid)}
                                            onChange={(e) => {
                                                const checked = e.target.checked;
                                                const current = form.getValues('ownerIds') || [];
                                                if (checked) {
                                                    form.setValue('ownerIds', [...current, member.uid], { shouldValidate: true });
                                                } else {
                                                    form.setValue('ownerIds', current.filter(id => id !== member.uid), { shouldValidate: true });
                                                }
                                            }}
                                            className="h-4 w-4 rounded border-gray-300 accent-primary"
                                        />
                                        <Label htmlFor={`owner-${member.uid}`} className="cursor-pointer">
                                            {member.displayName || member.email || 'Unknown User'}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {Object.keys(form.formState.errors).length > 0 && (
                            <div className="text-red-500 text-xs text-center border border-red-200 bg-red-50 p-2 rounded">
                                Please check all required fields above
                            </div>
                        )}
                    </form>
                )}

                {/* ====== STEP 3: Review ====== */}
                {step === 3 && (
                    <div className="space-y-4 py-2">
                        <div className="rounded-lg border p-4 space-y-3">
                            <div className="flex items-center gap-3 pb-3 border-b">
                                <span className="text-2xl">{TYPE_CARDS.find(t => t.value === selectedType)?.emoji}</span>
                                <div>
                                    <p className="font-bold">{form.getValues('name') || 'Unnamed Asset'}</p>
                                    <p className="text-sm text-muted-foreground">{TYPE_CARDS.find(t => t.value === selectedType)?.label}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <span className="text-muted-foreground">Invested</span>
                                    <p className="font-semibold">{form.getValues('amountInvested') || '0'}</p>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">Current Value</span>
                                    <p className="font-semibold">{form.getValues('currentValue') || 'Not set'}</p>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">Buy Date</span>
                                    <p className="font-semibold">{form.getValues('buyDate') || 'Not set'}</p>
                                </div>
                                {form.getValues('source') && (
                                    <div>
                                        <span className="text-muted-foreground">Source</span>
                                        <p className="font-semibold">{form.getValues('source')}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex items-center justify-between pt-2">
                    {step > 1 && !assetToEdit ? (
                        <Button type="button" variant="outline" onClick={() => setStep(step - 1)} className="gap-1">
                            <ArrowLeft className="h-4 w-4" /> Back
                        </Button>
                    ) : <div />}

                    {step === 2 && !assetToEdit ? (
                        <Button type="button" onClick={() => setStep(3)} className="gap-1">
                            Review <ArrowRight className="h-4 w-4" />
                        </Button>
                    ) : step === 3 || assetToEdit ? (
                        <Button type="submit" form="asset-form" disabled={loading} className="gap-1">
                            {loading ? <LoadingSpinner size="sm" className="mr-1" /> : <Check className="h-4 w-4" />}
                            {assetToEdit ? 'Update Asset' : 'Save Asset'}
                        </Button>
                    ) : null}
                </div>
            </DialogContent>
        </Dialog>
    );
}
