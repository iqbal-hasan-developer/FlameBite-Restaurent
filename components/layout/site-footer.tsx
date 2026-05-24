"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  Clock,
  CreditCard,
  Facebook,
  Flame,
  Instagram,
  MapPin,
  MessageCircle,
  Music2,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";
import type { SiteSettings } from "@/types/settings";

type SiteFooterProps = {
  settings: SiteSettings;
};

export function SiteFooter({ settings }: SiteFooterProps) {
  const { dictionary, locale } = useI18n();
  const footer = dictionary.footer;
  const year = new Date().getFullYear();
  const contactLinks = getSettingsContactLinks(settings);
  const socialLinks = [
    {
      href: settings.socialLinks.facebook || contactLinks.facebook,
      icon: Facebook,
      label: footer.socialLinks[0] ?? "Facebook",
    },
    {
      href: settings.socialLinks.instagram || contactLinks.instagram,
      icon: Instagram,
      label: footer.socialLinks[1] ?? "Instagram",
    },
    {
      href: settings.socialLinks.tiktok || contactLinks.tiktok,
      icon: Music2,
      label: footer.socialLinks[2] ?? "TikTok",
    },
  ];
  const paymentIds = ["cod", "bkash", "nagad", "manual-payment"];
  const quickLinks = [
    { href: "/", label: footer.links.home },
    { href: "/menu", label: footer.links.menu },
    { href: "/cart", label: footer.links.cart },
    { href: "/track-order", label: footer.links.track },
    { href: "/admin", label: footer.links.admin },
  ];
  const contactRows = [
    { icon: MapPin, id: "address", label: settings.address[locale] },
    { icon: Phone, id: "phone", label: `Phone: ${settings.phone}` },
    {
      href: contactLinks.whatsapp,
      icon: MessageCircle,
      id: "whatsapp",
      label: `WhatsApp: ${settings.whatsapp}`,
    },
    { icon: Clock, id: "hours", label: getHoursLabel(settings, locale) },
  ];

  return (
    <footer className="relative overflow-hidden border-t border-brand-red/20 bg-brand-ink pb-24 pt-6 text-white md:pb-8">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-orange to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(233,39,28,0.22),transparent_22rem),radial-gradient(circle_at_86%_12%,rgba(255,201,40,0.13),transparent_20rem)]" />
      <Section className="relative">
        <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4 shadow-soft backdrop-blur md:p-5">
          <div className="grid gap-4 text-center md:grid-cols-[1fr_auto] md:items-center md:text-left">
            <div>
              <h2 className="text-xl font-black leading-[1.15] md:text-2xl">
                {footer.ctaTitle}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-white/70 md:max-w-2xl md:leading-7">
                {footer.ctaText}
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button href="/menu" size="md" variant="secondary">
                {footer.orderNow}
              </Button>
              <Button
                className="border border-white/10 bg-white text-brand-ink hover:bg-brand-cream"
                href={contactLinks.whatsapp}
                rel="noreferrer"
                size="md"
                target="_blank"
              >
                <MessageCircle className="h-4 w-4" />
                {footer.whatsappOrder}
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-7 grid gap-7 text-center sm:grid-cols-2 lg:grid-cols-[1.25fr_1fr_0.8fr_1fr] lg:gap-8 lg:text-left">
          <div className="flex flex-col items-center lg:items-start">
            <div className="flex items-center justify-center gap-3 lg:justify-start">
              {settings.logoUrl || settings.iconUrl ? (
                <SafeImage
                  alt={`${settings.restaurantName} logo`}
                  className="h-11 w-11 rounded-lg shadow-glow"
                  placeholderClassName="[&_span]:hidden"
                  src={settings.logoUrl || settings.iconUrl}
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-red text-white shadow-glow">
                  <Flame className="h-6 w-6" />
                </span>
              )}
              <p className="text-xl font-black leading-[1.15]">
                {settings.restaurantName}
              </p>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-7 text-white/72">
              {settings.description[locale]}
            </p>
          </div>

          <FooterColumn title={footer.contactTitle}>
            <div className="grid gap-2.5">
              {contactRows.map((item) => {
                const Icon = item.icon;
                const content = (
                  <>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-yellow/12 text-brand-yellow">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{item.label}</span>
                  </>
                );

                return item.href ? (
                  <a
                    className="flex min-h-10 items-center justify-center gap-2.5 rounded-lg text-sm font-bold leading-6 text-white/75 transition hover:text-brand-yellow lg:justify-start"
                    href={item.href}
                    key={item.id}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {content}
                  </a>
                ) : (
                  <p
                    className="flex min-h-10 items-center justify-center gap-2.5 text-sm font-bold leading-6 text-white/75 lg:justify-start"
                    key={item.id}
                  >
                    {content}
                  </p>
                );
              })}
            </div>
          </FooterColumn>

          <FooterColumn title={footer.quickLinks}>
            <div className="grid justify-items-center gap-1.5 lg:justify-items-start">
              {quickLinks.map((item) => (
                <Link
                  className="rounded-lg px-3 py-2 text-sm font-bold leading-6 text-white/75 transition hover:bg-white/5 hover:text-brand-yellow"
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </FooterColumn>

          <FooterColumn title={footer.supportTitle}>
            <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
              {getEnabledPayments(settings, footer.payments).map((item, index) => (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-black leading-relaxed text-white/80"
                  key={paymentIds[index]}
                >
                  <CreditCard className="h-3.5 w-3.5 text-brand-yellow" />
                  {item}
                </span>
              ))}
            </div>
            <h3 className="mt-5 text-sm font-black uppercase leading-relaxed text-brand-yellow">
              {footer.socials}
            </h3>
            <div className="mt-3 flex flex-wrap justify-center gap-2.5 lg:justify-start">
              {socialLinks.map((item) => {
                const Icon = item.icon;

                return (
                  <a
                    aria-label={item.label}
                    className="group flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white/80 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-brand-yellow hover:bg-brand-yellow hover:text-brand-ink hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
                    href={item.href}
                    key={item.label}
                    rel="noreferrer"
                    target="_blank"
                    title={item.label}
                  >
                    <Icon className="h-4 w-4 transition duration-200 group-hover:scale-110" />
                  </a>
                );
              })}
            </div>
          </FooterColumn>
        </div>

        <div className="mt-7 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-5 text-center text-xs font-bold leading-6 text-white/55 md:flex-row md:text-left">
          <p>
            © {year} {settings.restaurantName}. {footer.rights}
          </p>
          <div className="flex flex-col items-center justify-center gap-3 md:flex-row">
            <span className="flex max-w-xs flex-col items-center gap-1.5 text-center sm:max-w-none sm:flex-row">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-yellow" />
              {footer.bottomText}
            </span>
            <span className="flex items-center justify-center gap-4">
              <Link className="transition hover:text-brand-yellow" href="/track-order">
                {footer.privacy}
              </Link>
              <Link className="transition hover:text-brand-yellow" href="/track-order">
                {footer.terms}
              </Link>
            </span>
          </div>
        </div>
      </Section>
    </footer>
  );
}

function FooterColumn({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="flex flex-col items-center lg:items-start">
      <h2 className="text-sm font-black uppercase leading-relaxed text-brand-yellow">
        {title}
      </h2>
      <div className="mt-3 w-full">{children}</div>
    </div>
  );
}

function getSettingsContactLinks(settings: SiteSettings) {
  const whatsappNumber = settings.whatsapp.replace(/[^\d]/g, "");

  return {
    whatsapp: whatsappNumber
      ? `https://wa.me/${whatsappNumber}`
      : "https://wa.me/8801700000000",
    facebook: "https://facebook.com/flamebitebd",
    instagram: "https://instagram.com/flamebitebd",
    tiktok: "https://www.tiktok.com/@flamebitebd",
  };
}

function getHoursLabel(settings: SiteSettings, locale: Locale) {
  if (!settings.businessHours.isOpen) {
    return settings.businessHours.temporaryClosedMessage[locale];
  }

  return `Open: ${settings.businessHours.openingTime} - ${settings.businessHours.closingTime}`;
}

function getEnabledPayments(settings: SiteSettings, fallbackPayments: string[]) {
  const payments: string[] = [];

  if (settings.paymentSettings.codEnabled) {
    payments.push(fallbackPayments[0] ?? "COD");
  }

  if (settings.paymentSettings.bkashEnabled) {
    payments.push(fallbackPayments[1] ?? "bKash");
  }

  if (settings.paymentSettings.nagadEnabled) {
    payments.push(fallbackPayments[2] ?? "Nagad");
  }

  payments.push(fallbackPayments[3] ?? "Manual Payment");

  return payments;
}
