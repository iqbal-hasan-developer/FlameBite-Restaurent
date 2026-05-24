"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, ShoppingCart } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/cart/cart-provider";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { Section } from "@/components/ui/section";
import { useI18n } from "@/lib/i18n/provider";
import type { SiteSettings } from "@/types/settings";

const navItems = [
  { href: "/", labelKey: "home" },
  { href: "/menu", labelKey: "menu" },
  { href: "/cart", labelKey: "cart" },
  { href: "/track-order", labelKey: "trackOrder" },
  { href: "/admin", labelKey: "admin" },
] as const;

type SiteHeaderProps = {
  settings: SiteSettings;
};

export function SiteHeader({ settings }: SiteHeaderProps) {
  const { dictionary } = useI18n();
  const { getItemCount } = useCart();
  const pathname = usePathname();
  const itemCount = getItemCount();

  return (
    <header className="sticky top-0 z-40 border-b border-brand-line bg-white/85 backdrop-blur">
      <Section className="flex h-20 items-center justify-between gap-4">
        <Link className="flex items-center gap-3 font-black text-brand-ink" href="/">
          {settings.iconUrl || settings.logoUrl ? (
            <SafeImage
              alt={`${settings.restaurantName} logo`}
              className="h-11 w-11 rounded-lg shadow-glow"
              placeholderClassName="[&_span]:hidden"
              src={settings.iconUrl || settings.logoUrl}
            />
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-red text-lg text-white shadow-glow">
              <Flame className="h-6 w-6" />
            </span>
          )}
          <span className="hidden sm:block">{settings.restaurantName}</span>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
            <Link
              className={
                active
                  ? "rounded-full bg-brand-cream px-4 py-2 text-sm font-black text-brand-red transition"
                  : "rounded-full px-4 py-2 text-sm font-bold text-brand-muted transition hover:bg-brand-cream hover:text-brand-ink"
              }
              href={item.href}
              key={item.href}
            >
              {dictionary.nav[item.labelKey]}
              {item.href === "/cart" && itemCount > 0 ? (
                <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-brand-red px-1.5 py-0.5 text-xs font-black text-white">
                  {itemCount}
                </span>
              ) : null}
            </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <div>
            <LanguageToggle />
          </div>
          <Button className="hidden sm:inline-flex" href="/cart">
            <ShoppingCart className="h-5 w-5" />
            {dictionary.nav.cart}
            {itemCount > 0 ? (
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-black text-brand-red">
                {itemCount}
              </span>
            ) : null}
          </Button>
        </div>
      </Section>
      <Section className="flex gap-2 overflow-x-auto pb-3 lg:hidden">
        {navItems.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
          <Link
            className={
              active
                ? "whitespace-nowrap rounded-full bg-brand-red px-4 py-2 text-sm font-black text-white shadow-soft"
                : "whitespace-nowrap rounded-full bg-brand-cream px-4 py-2 text-sm font-bold text-brand-muted transition hover:bg-brand-yellow hover:text-brand-ink"
            }
            href={item.href}
            key={item.href}
          >
            {dictionary.nav[item.labelKey]}
            {item.href === "/cart" && itemCount > 0 ? (
              <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-brand-red px-1.5 py-0.5 text-xs font-black text-white">
                {itemCount}
              </span>
            ) : null}
          </Link>
          );
        })}
      </Section>
    </header>
  );
}
