'use client';

import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip } from '@/components/ui/tooltip';
import { SavingsScoreResult } from './useSavingsScore';

interface SavingsScoreGaugeProps {
    result: SavingsScoreResult;
    className?: string;
}

const colorMap = {
    red: {
        stroke: 'stroke-red-500',
        text: 'text-red-600 dark:text-red-400',
        bg: 'bg-red-50 dark:bg-red-950/20',
        border: 'border-red-200 dark:border-red-900',
        glow: 'shadow-red-200/40 dark:shadow-red-900/20',
    },
    yellow: {
        stroke: 'stroke-amber-500',
        text: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-950/20',
        border: 'border-amber-200 dark:border-amber-900',
        glow: 'shadow-amber-200/40 dark:shadow-amber-900/20',
    },
    green: {
        stroke: 'stroke-emerald-500',
        text: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-950/20',
        border: 'border-emerald-200 dark:border-emerald-900',
        glow: 'shadow-emerald-200/40 dark:shadow-emerald-900/20',
    },
};

export function SavingsScoreGauge({ result, className }: SavingsScoreGaugeProps) {
    const { score, breakdown, color, label } = result;
    const colors = colorMap[color];

    // SVG circular progress
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const progress = (score / 100) * circumference;
    const dashOffset = circumference - progress;

    return (
        <Card className={cn("overflow-hidden border", colors.border, colors.bg, className)}>
            <CardContent className="p-6">
                <div className="flex items-center gap-6">
                    {/* Circular Gauge */}
                    <div className="relative flex-shrink-0">
                        <svg width="130" height="130" viewBox="0 0 130 130">
                            {/* Background circle */}
                            <circle
                                cx="65" cy="65" r={radius}
                                fill="none"
                                strokeWidth="10"
                                className="stroke-muted/30"
                            />
                            {/* Progress circle */}
                            <circle
                                cx="65" cy="65" r={radius}
                                fill="none"
                                strokeWidth="10"
                                strokeLinecap="round"
                                className={cn(colors.stroke, "transition-all duration-1000 ease-out")}
                                strokeDasharray={circumference}
                                strokeDashoffset={dashOffset}
                                transform="rotate(-90 65 65)"
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className={cn("text-3xl font-black tabular-nums", colors.text)}>
                                {score}
                            </span>
                            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                Score
                            </span>
                        </div>
                    </div>

                    {/* Breakdown */}
                    <div className="flex-1 space-y-3">
                        <div>
                            <h3 className={cn("text-lg font-bold", colors.text)}>
                                Monthly Health: {label}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Your financial score this month
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <ScoreRow label="Budget" value={breakdown.budgetAdherence} max={40} />
                            <ScoreRow label="Savings" value={breakdown.savingsRate} max={30} />
                            <ScoreRow label="Logging" value={breakdown.loggingConsistency} max={20} />
                            <ScoreRow label="Goals" value={breakdown.goalContribution} max={10} />
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function ScoreRow({ label, value, max }: { label: string; value: number; max: number }) {
    const pct = max > 0 ? (value / max) * 100 : 0;

    return (
        <Tooltip content={`${value}/${max} points`} side="top">
            <div className="flex items-center gap-2 cursor-help">
                <span className="text-[11px] font-medium text-muted-foreground w-14 text-right">
                    {label}
                </span>
                <div className="flex-1 h-1.5 bg-muted/40 rounded-full overflow-hidden">
                    <div
                        className={cn(
                            "h-full rounded-full transition-all duration-700",
                            pct >= 70 ? "bg-emerald-500" : pct >= 40 ? "bg-amber-500" : "bg-red-500"
                        )}
                        style={{ width: `${pct}%` }}
                    />
                </div>
                <span className="text-[10px] font-mono text-muted-foreground w-7">
                    {value}/{max}
                </span>
            </div>
        </Tooltip>
    );
}
