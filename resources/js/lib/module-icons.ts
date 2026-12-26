import type { LucideIcon } from 'lucide-react';
import {
    Armchair,
    BadgePercent,
    Banknote,
    Blocks,
    BookOpen,
    BookText,
    CalendarClock,
    Car,
    ChefHat,
    ClipboardCheck,
    ClipboardList,
    Gift,
    History,
    Landmark,
    MessageCircle,
    MessageSquarePlus,
    Scale,
    ShoppingBasket,
    Store,
    TicketPercent,
    TrendingUp,
    UsersRound,
    UtensilsCrossed,
    Wallet,
    Webhook,
    Wrench,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
    Armchair,
    BadgePercent,
    Banknote,
    Blocks,
    BookOpen,
    BookText,
    CalendarClock,
    Car,
    ChefHat,
    ClipboardCheck,
    ClipboardList,
    Gift,
    History,
    Landmark,
    MessageCircle,
    MessageSquarePlus,
    Scale,
    ShoppingBasket,
    Store,
    TicketPercent,
    TrendingUp,
    UsersRound,
    UtensilsCrossed,
    Wallet,
    Webhook,
    Wrench,
};

export function resolveModuleIcon(name?: string | null): LucideIcon {
    if (!name) {
        return Blocks;
    }

    return iconMap[name] ?? Blocks;
}
