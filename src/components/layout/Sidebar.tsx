'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard, Receipt, PiggyBank, LogOut, Wallet, Settings,
    Trophy, FileText, Plane, ChevronDown, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthContext';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { useState } from 'react';

const PRIMARY_NAV = [
    { name: 'Home', href: '/', icon: LayoutDashboard },
    { name: 'Transactions', href: '/transactions', icon: Receipt },
    { name: 'Savings & Budget', href: '/savings', icon: PiggyBank },
    { name: 'Goals', href: '/goals', icon: Trophy },
    { name: 'Trips', href: '/trips', icon: Plane },
];

const SECONDARY_NAV = [
    { name: 'Reports', href: '/reports', icon: FileText },
    { name: 'Settings', href: '/settings', icon: Settings },
];

interface SidebarProps {
    className?: string;
    onClose?: () => void;
}

export function Sidebar({ className, onClose }: SidebarProps) {
    const pathname = usePathname();
    const { user } = useAuth();
    const [moreOpen, setMoreOpen] = useState(false);

    const handleLinkClick = () => {
        if (onClose) onClose();
    };

    const isMoreActive = SECONDARY_NAV.some(item => pathname === item.href);

    return (
        <div className={cn("border-r bg-background flex-col h-full", className)}>
            <div className="flex h-16 items-center border-b px-6">
                <Wallet className="h-6 w-6 text-primary mr-2" />
                <span className="font-bold text-lg tracking-tight">FinanceApp</span>
            </div>

            <div className="flex-1 flex flex-col justify-between py-6">
                <nav className="grid items-start px-4 text-sm font-medium gap-1">
                    {PRIMARY_NAV.map((item) => {
                        const isActive = item.href === '/'
                            ? pathname === '/'
                            : pathname.startsWith(item.href) ||
                              (item.href === '/savings' && (pathname === '/budget' || pathname === '/subscriptions'));
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={handleLinkClick}
                                className={cn(
                                    "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all hover:text-primary",
                                    isActive
                                        ? "bg-primary/10 text-primary font-semibold"
                                        : "text-muted-foreground hover:bg-muted"
                                )}
                            >
                                <item.icon className="h-4 w-4" />
                                {item.name}
                            </Link>
                        );
                    })}

                    {/* More section (collapsible) */}
                    <button
                        onClick={() => setMoreOpen(!moreOpen)}
                        className={cn(
                            "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition-all hover:text-primary w-full mt-2",
                            isMoreActive
                                ? "bg-primary/10 text-primary font-semibold"
                                : "text-muted-foreground hover:bg-muted"
                        )}
                    >
                        <span className="flex items-center gap-3 text-sm font-medium">
                            {moreOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                            More
                        </span>
                    </button>

                    {moreOpen && (
                        <div className="ml-4 space-y-1">
                            {SECONDARY_NAV.map((item) => {
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={handleLinkClick}
                                        className={cn(
                                            "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:text-primary text-sm",
                                            isActive
                                                ? "bg-primary/10 text-primary font-semibold"
                                                : "text-muted-foreground hover:bg-muted"
                                        )}
                                    >
                                        <item.icon className="h-4 w-4" />
                                        {item.name}
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </nav>

                <div className="px-4">
                    <div className="border-t pt-4 mb-4">
                        <div className="flex items-center gap-3 px-3 py-2 mb-2">
                            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                                {user?.displayName?.[0] || user?.email?.[0] || 'U'}
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-sm font-medium truncate">{user?.displayName || 'User'}</p>
                                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            className="w-full justify-start text-muted-foreground hover:text-destructive"
                            onClick={() => {
                                signOut(auth);
                                handleLinkClick();
                            }}
                        >
                            <LogOut className="mr-2 h-4 w-4" />
                            Sign Out
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
