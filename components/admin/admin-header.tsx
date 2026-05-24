"use client";

import { motion } from "framer-motion";
import { LogOut, ShieldCheck } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Button } from "@/components/ui/button";
import { fadeUp } from "@/lib/motion/variants";

type AdminHeaderProps = {
  adminEmail?: string;
  eyebrow: string;
  logoutLabel?: string;
  onLogout: () => void;
  subtitle: string;
  title: string;
};

export function AdminHeader({
  adminEmail,
  eyebrow,
  logoutLabel = "Logout",
  onLogout,
  subtitle,
  title,
}: AdminHeaderProps) {
  return (
    <motion.div
      className="flex min-w-0 flex-col gap-5 overflow-hidden rounded-lg bg-gradient-to-br from-brand-ink to-brand-charcoal p-5 text-white shadow-soft md:p-6"
      variants={fadeUp}
    >
      <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black uppercase leading-relaxed text-brand-yellow">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-black leading-[1.12] md:text-5xl md:leading-[1.06]">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/70 md:text-base md:leading-8">
            {subtitle}
          </p>
          {adminEmail ? (
            <div className="mt-4 flex max-w-full flex-wrap items-center gap-3">
              <span className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold leading-relaxed text-white">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-yellow" />
                <span className="truncate">{adminEmail}</span>
              </span>
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0">
          <Button
            className="w-full bg-white text-brand-ink hover:bg-brand-yellow sm:w-auto"
            onClick={onLogout}
            type="button"
          >
            <LogOut className="h-5 w-5" />
            {logoutLabel}
          </Button>
        </div>
      </div>
      <AdminNav />
    </motion.div>
  );
}
