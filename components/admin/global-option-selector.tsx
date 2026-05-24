"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format-price";
import type { AdminGlobalOption } from "@/types/menu";

type GlobalOptionSelectorProps = {
  emptyText: string;
  helper: string;
  onChange: (selectedIds: string[]) => void;
  options: AdminGlobalOption[];
  selectedIds: string[];
  title: string;
};

export function GlobalOptionSelector({
  emptyText,
  helper,
  onChange,
  options,
  selectedIds,
  title,
}: GlobalOptionSelectorProps) {
  const activeOptions = options.filter((option) => option.isActive);

  const toggleOption = (optionId: string) => {
    onChange(
      selectedIds.includes(optionId)
        ? selectedIds.filter((id) => id !== optionId)
        : [...selectedIds, optionId],
    );
  };

  return (
    <div className="rounded-lg border border-brand-line bg-white p-3">
      <div>
        <h4 className="font-black leading-snug text-brand-ink">{title}</h4>
        <p className="mt-1 text-xs font-bold leading-5 text-brand-muted">
          {helper}
        </p>
      </div>
      {activeOptions.length ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {activeOptions.map((option) => {
            const checked = selectedIds.includes(option.id);

            return (
              <button
                className={cn(
                  "flex items-start justify-between gap-3 rounded-lg border p-3 text-left transition",
                  checked
                    ? "border-brand-red bg-brand-cream"
                    : "border-brand-line bg-white hover:border-brand-orange",
                )}
                key={option.id}
                onClick={() => toggleOption(option.id)}
                type="button"
              >
                <span className="flex min-w-0 gap-2">
                  <span
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border",
                      checked
                        ? "border-brand-red bg-brand-red text-white"
                        : "border-brand-line bg-white",
                    )}
                  >
                    {checked ? <Check className="h-3.5 w-3.5" /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-black leading-5 text-brand-ink">
                      {option.name.en}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-bold leading-5 text-brand-muted">
                      {option.name.bn}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-xs font-black leading-5 text-brand-red">
                  {formatPrice(option.price, "en")}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 rounded-lg bg-brand-cream p-3 text-sm font-bold leading-6 text-brand-muted">
          {emptyText}
        </p>
      )}
    </div>
  );
}
