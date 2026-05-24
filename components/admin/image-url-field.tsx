"use client";

/**
 * Admin image URL input with live preview.
 * Keeps the MVP image workflow simple: owners paste hosted image URLs while the
 * UI warns about empty/invalid values and shows the same fallback as public UI.
 */
import { AlertCircle, Image as ImageIcon } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils/cn";

type ImageUrlFieldProps = {
  helperText: string;
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  previewAlt: string;
  value: string;
};

export function ImageUrlField({
  helperText,
  label,
  onChange,
  placeholder = "https://example.com/food-image.jpg",
  previewAlt,
  value,
}: ImageUrlFieldProps) {
  const warning = getImageUrlWarning(value);
  const trimmedValue = value.trim();

  return (
    <div className="grid gap-3 rounded-lg border border-brand-line bg-brand-cream p-3 md:grid-cols-[1fr_12rem]">
      <label className="grid gap-2">
        <span className="text-sm font-black leading-relaxed text-brand-ink">
          {label}
        </span>
        <input
          className={cn(
            "h-12 rounded-lg border bg-white px-3 text-sm font-bold leading-relaxed text-brand-ink outline-none transition focus:border-brand-red focus:ring-4 focus:ring-brand-red/10",
            warning?.tone === "error" ? "border-brand-red/50" : "border-brand-line",
          )}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          type="text"
          value={value}
        />
        <p className="text-xs font-bold leading-5 text-brand-muted">
          {helperText}
        </p>
        <p className="text-xs font-bold leading-5 text-brand-muted">
          For MVP, use your website/CDN/Cloudinary or any direct hosted image URL. Firebase Storage upload can be added later.
        </p>
        {warning ? (
          <p
            className={cn(
              "flex items-start gap-2 rounded-lg p-2 text-xs font-bold leading-5",
              warning.tone === "error"
                ? "bg-brand-red/5 text-brand-red"
                : "bg-brand-yellow/20 text-brand-ink",
            )}
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {warning.message}
          </p>
        ) : null}
      </label>
      <div>
        <p className="mb-2 flex items-center gap-2 text-xs font-black uppercase leading-relaxed text-brand-muted">
          <ImageIcon className="h-3.5 w-3.5 text-brand-orange" />
          Live preview
        </p>
        <SafeImage
          alt={previewAlt}
          className="aspect-square rounded-lg border border-brand-line bg-white shadow-sm"
          src={trimmedValue}
        />
      </div>
    </div>
  );
}

function getImageUrlWarning(value: string) {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return {
      message: "Image URL is optional. If left empty, the public menu will show a clean placeholder.",
      tone: "warning" as const,
    };
  }

  if (
    !trimmedValue.startsWith("http://") &&
    !trimmedValue.startsWith("https://")
  ) {
    return {
      message: "Use a URL starting with http:// or https://.",
      tone: "error" as const,
    };
  }

  return null;
}
