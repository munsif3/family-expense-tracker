'use client';

import { cn } from '@/lib/utils';

interface StreakBadgeProps {
    currentStreak: number;
    milestoneLevel: 'bronze' | 'silver' | 'gold' | null;
    className?: string;
}

const milestoneColors = {
    bronze: 'from-amber-600 to-orange-500',
    silver: 'from-slate-400 to-slate-300',
    gold: 'from-yellow-400 to-amber-300',
};

const milestoneEmoji = {
    bronze: '🥉',
    silver: '🥈',
    gold: '🥇',
};

export function StreakBadge({ currentStreak, milestoneLevel, className }: StreakBadgeProps) {
    if (currentStreak === 0) return null;

    return (
        <div className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold transition-all",
            milestoneLevel
                ? `bg-gradient-to-r ${milestoneColors[milestoneLevel]} text-white shadow-lg shadow-amber-200/50 dark:shadow-amber-900/30`
                : "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400",
            className
        )}>
            <span className="text-base animate-pulse">🔥</span>
            <span>{currentStreak}</span>
            {milestoneLevel && (
                <span className="text-xs ml-0.5">{milestoneEmoji[milestoneLevel]}</span>
            )}
        </div>
    );
}
