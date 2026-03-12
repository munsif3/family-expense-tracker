'use client';

import { useState, useEffect, useCallback } from 'react';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/features/auth/AuthContext';

export interface StreakData {
    currentStreak: number;
    longestStreak: number;
    lastLogDate: string; // ISO date string (YYYY-MM-DD)
    freezesUsedThisWeek: number;
    weekStartDate: string; // ISO date string for the Monday of the current week
}

const getToday = () => new Date().toISOString().split('T')[0];

const getWeekStart = (date: Date = new Date()): string => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
    d.setDate(diff);
    return d.toISOString().split('T')[0];
};

const daysBetween = (date1: string, date2: string): number => {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffTime = Math.abs(d2.getTime() - d1.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
};

const DEFAULT_STREAK: StreakData = {
    currentStreak: 0,
    longestStreak: 0,
    lastLogDate: '',
    freezesUsedThisWeek: 0,
    weekStartDate: getWeekStart(),
};

export function useStreak() {
    const { user } = useAuth();
    const [streak, setStreak] = useState<StreakData>(DEFAULT_STREAK);
    const [loading, setLoading] = useState(true);

    // Load streak data
    useEffect(() => {
        if (!user?.uid) return;

        const loadStreak = async () => {
            try {
                const ref = doc(db, 'users', user.uid, 'gamification', 'streak');
                const snap = await getDoc(ref);
                if (snap.exists()) {
                    const data = snap.data() as StreakData;
                    // Check if the week rolled over — reset freeze count
                    const currentWeekStart = getWeekStart();
                    if (data.weekStartDate !== currentWeekStart) {
                        data.freezesUsedThisWeek = 0;
                        data.weekStartDate = currentWeekStart;
                    }
                    setStreak(data);
                }
            } catch (e) {
                console.error('Error loading streak:', e);
            } finally {
                setLoading(false);
            }
        };
        loadStreak();
    }, [user?.uid]);

    // Record a log for today (called after a transaction is saved)
    const recordLog = useCallback(async () => {
        if (!user?.uid) return;

        const today = getToday();
        const currentWeekStart = getWeekStart();

        setStreak(prev => {
            // Already logged today
            if (prev.lastLogDate === today) return prev;

            const gap = prev.lastLogDate ? daysBetween(prev.lastLogDate, today) : 0;

            let newStreak: StreakData;

            if (!prev.lastLogDate || gap === 0) {
                // First ever log or same day
                newStreak = {
                    ...prev,
                    currentStreak: prev.lastLogDate ? prev.currentStreak : 1,
                    lastLogDate: today,
                    weekStartDate: currentWeekStart,
                };
            } else if (gap === 1) {
                // Consecutive day — extend streak
                const newCurrentStreak = prev.currentStreak + 1;
                newStreak = {
                    ...prev,
                    currentStreak: newCurrentStreak,
                    longestStreak: Math.max(prev.longestStreak, newCurrentStreak),
                    lastLogDate: today,
                    weekStartDate: currentWeekStart,
                };
            } else if (gap === 2 && prev.freezesUsedThisWeek < 1) {
                // 1 day gap, use a freeze
                const newCurrentStreak = prev.currentStreak + 1;
                newStreak = {
                    ...prev,
                    currentStreak: newCurrentStreak,
                    longestStreak: Math.max(prev.longestStreak, newCurrentStreak),
                    lastLogDate: today,
                    freezesUsedThisWeek: (prev.weekStartDate === currentWeekStart ? prev.freezesUsedThisWeek : 0) + 1,
                    weekStartDate: currentWeekStart,
                };
            } else {
                // Streak broken — reset
                newStreak = {
                    currentStreak: 1,
                    longestStreak: Math.max(prev.longestStreak, prev.currentStreak),
                    lastLogDate: today,
                    freezesUsedThisWeek: prev.weekStartDate === currentWeekStart ? prev.freezesUsedThisWeek : 0,
                    weekStartDate: currentWeekStart,
                };
            }

            // Persist to Firestore (fire and forget)
            const ref = doc(db, 'users', user.uid, 'gamification', 'streak');
            setDoc(ref, newStreak, { merge: true }).catch(console.error);

            return newStreak;
        });
    }, [user?.uid]);

    const milestoneLevel: 'bronze' | 'silver' | 'gold' | null = streak.currentStreak >= 100 ? 'gold'
        : streak.currentStreak >= 30 ? 'silver'
            : streak.currentStreak >= 7 ? 'bronze'
                : null;

    return {
        streak,
        loading,
        recordLog,
        milestoneLevel,
    };
}
