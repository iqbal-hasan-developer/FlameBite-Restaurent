"use client";

import { Loader2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils/cn";
import type { ValidatedCoupon } from "@/types/order";

type CouponBoxProps = {
  appliedCoupon: ValidatedCoupon | null;
  couponCode: string;
  copy: Dictionary["checkoutPage"];
  error?: string;
  isApplying?: boolean;
  locale: Locale;
  onApply: () => void;
  onCouponChange: (value: string) => void;
};

export function CouponBox({
  appliedCoupon,
  couponCode,
  copy,
  error,
  isApplying = false,
  locale,
  onApply,
  onCouponChange,
}: CouponBoxProps) {
  return (
    <div className="rounded-lg border border-brand-line bg-brand-cream p-4">
      <label className="mb-2 flex items-center gap-2 text-sm font-black leading-relaxed text-brand-ink">
        <Tag className="h-4 w-4 text-brand-orange" />
        {copy.coupon.title}
      </label>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <input
          className="h-12 rounded-lg border border-brand-line bg-white px-4 text-sm font-semibold uppercase outline-none transition placeholder:normal-case placeholder:text-brand-muted focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
          onChange={(event) => onCouponChange(event.target.value)}
          placeholder={copy.coupon.placeholder}
          value={couponCode}
        />
        <Button disabled={isApplying} onClick={onApply} type="button" variant="secondary">
          {isApplying ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isApplying ? copy.coupon.applying ?? copy.coupon.apply : copy.coupon.apply}
        </Button>
      </div>
      <p
        className={cn(
          "mt-2 text-xs font-bold leading-6",
          error ? "text-brand-red" : "text-brand-success",
        )}
      >
        {error ??
          (appliedCoupon
            ? appliedCoupon.message[locale] || copy.coupon.applied
            : copy.coupon.hint)}
      </p>
    </div>
  );
}
