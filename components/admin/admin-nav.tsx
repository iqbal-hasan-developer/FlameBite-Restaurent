"use client";

/**
 * Shared admin navigation.
 * Keeps all admin modules discoverable from one place and highlights nested
 * routes with prefix matching.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  Home,
  MapPinned,
  Flame,
  SlidersHorizontal,
  Settings,
  Tags,
  TicketPercent,
  Utensils,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

const adminLinks = [
  {
    href: "/admin",
    label: "Orders",
    icon: ClipboardList,
  },
  {
    href: "/admin/foods",
    label: "Foods",
    icon: Utensils,
  },
  {
    href: "/admin/combos",
    label: "Combos",
    icon: Flame,
  },
  {
    href: "/admin/categories",
    label: "Categories",
    icon: Tags,
  },
  {
    href: "/admin/addons",
    label: "Addons",
    icon: SlidersHorizontal,
  },
  {
    href: "/admin/coupons",
    label: "Coupons",
    icon: TicketPercent,
  },
  {
    href: "/admin/delivery-zones",
    label: "Delivery Zones",
    icon: MapPinned,
  },
  {
    href: "/admin/homepage",
    label: "Homepage",
    icon: Home,
  },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: Settings,
  },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-4 flex max-w-full min-w-0 gap-2 overflow-x-auto rounded-lg border border-white/10 bg-white/10 p-1 md:flex-wrap md:overflow-visible">
      {adminLinks.map((link) => {
        const LinkIcon = link.icon;
        const active =
          link.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(link.href);

        return (
          <Link
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-black leading-relaxed transition md:h-11 md:shrink md:px-4",
              active
                ? "bg-brand-yellow text-brand-ink"
                : "text-white/80 hover:bg-white/10 hover:text-white",
            )}
            href={link.href}
            key={link.href}
          >
            <LinkIcon className="h-4 w-4" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
