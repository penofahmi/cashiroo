import type { LucideIcon } from 'lucide-react';
import {
    Armchair,
    BadgePercent,
    Blocks,
    BookText,
    Car,
    ChefHat,
    ClipboardCheck,
    ClipboardList,
    MessageCircle,
    MessageSquarePlus,
    ShoppingBasket,
    Store,
    UtensilsCrossed,
    Webhook,
    Wrench,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
    Armchair,
    BadgePercent,
    Blocks,
    BookText,
    Car,
    ChefHat,
    ClipboardCheck,
    ClipboardList,
    MessageCircle,
    MessageSquarePlus,
    ShoppingBasket,
    Store,
    UtensilsCrossed,
    Webhook,
    Wrench,
};

export function resolveModuleIcon(name?: string | null): LucideIcon {
    if (!name) {
        return Blocks;
    }

    return iconMap[name] ?? Blocks;
}
