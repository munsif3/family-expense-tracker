'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Receipt, Plus, Wallet, Menu } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BottomNavProps {
    onFabClick: () => void;
}

const NAV_ITEMS = [
    { name: 'Home', href: '/', icon: LayoutDashboard },
    { name: 'Transactions', href: '/transactions', icon: Receipt },
    // FAB placeholder (rendered separately)
    { name: 'Money', href: '/savings', icon: Wallet },
    { name: 'More', href: '/settings', icon: Menu },
];

export function BottomNav({ onFabClick }: BottomNavProps) {
    const pathname = usePathname();

    return (
        <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden">
            {/* Backdrop blur bar */}
            <nav className="bg-background/80 backdrop-blur-xl border-t shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.3)]">
                <div className="flex items-center justify-around px-2 pb-safe">
                    {/* Home */}
                    <BottomNavItem
                        href={NAV_ITEMS[0].href}
                        icon={NAV_ITEMS[0].icon}
                        label={NAV_ITEMS[0].name}
                        isActive={pathname === NAV_ITEMS[0].href}
                    />

                    {/* Transactions */}
                    <BottomNavItem
                        href={NAV_ITEMS[1].href}
                        icon={NAV_ITEMS[1].icon}
                        label={NAV_ITEMS[1].name}
                        isActive={pathname === NAV_ITEMS[1].href || pathname === '/calendar'}
                    />

                    {/* Center FAB */}
                    <div className="flex items-center justify-center -mt-4">
                        <button
                            onClick={onFabClick}
                            className={cn(
                                "w-14 h-14 rounded-full flex items-center justify-center",
                                "bg-primary text-primary-foreground shadow-lg shadow-primary/30",
                                "hover:bg-primary/90 active:scale-95 transition-all",
                                "ring-4 ring-background"
                            )}
                            aria-label="Add transaction"
                        >
                            <Plus className="h-6 w-6" />
                        </button>
                    </div>

                    {/* Money */}
                    <BottomNavItem
                        href={NAV_ITEMS[2].href}
                        icon={NAV_ITEMS[2].icon}
                        label={NAV_ITEMS[2].name}
                        isActive={
                            pathname === '/savings' ||
                            pathname === '/budget' ||
                            pathname === '/goals' ||
                            pathname === '/subscriptions'
                        }
                    />

                    {/* More */}
                    <BottomNavItem
                        href={NAV_ITEMS[3].href}
                        icon={NAV_ITEMS[3].icon}
                        label={NAV_ITEMS[3].name}
                        isActive={
                            pathname === '/settings' ||
                            pathname === '/reports' ||
                            pathname === '/vault'
                        }
                    />
                </div>
            </nav>
        </div>
    );
}

function BottomNavItem({
    href,
    icon: Icon,
    label,
    isActive,
}: {
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    isActive: boolean;
}) {
    return (
        <Link
            href={href}
            className={cn(
                "flex flex-col items-center gap-0.5 py-2 px-3 min-w-[60px] transition-colors",
                isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
            )}
        >
            <Icon className={cn("h-5 w-5", isActive && "stroke-[2.5]")} />
            <span className={cn(
                "text-[10px] font-medium",
                isActive && "font-bold"
            )}>
                {label}
            </span>
        </Link>
    );
}
