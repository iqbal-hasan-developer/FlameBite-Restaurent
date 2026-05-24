"use client";

/**
 * Image renderer for admin-provided/remote URLs.
 * Prevents broken external image URLs from collapsing food cards, cart rows, or
 * admin previews by rendering a stable food-themed fallback.
 */
import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type SafeImageProps = {
  alt: string;
  className?: string;
  imageClassName?: string;
  loading?: "eager" | "lazy";
  placeholderClassName?: string;
  sizes?: string;
  src?: string;
};

export function SafeImage({
  alt,
  className,
  imageClassName,
  loading = "lazy",
  placeholderClassName,
  sizes,
  src,
}: SafeImageProps) {
  const normalizedSrc = src?.trim() ?? "";
  const [failedSrc, setFailedSrc] = useState("");
  const hasError = Boolean(normalizedSrc) && failedSrc === normalizedSrc;

  const canRender = Boolean(normalizedSrc) && isRenderableImageUrl(normalizedSrc);

  return (
    <div className={cn("relative overflow-hidden bg-brand-cream", className)}>
      {canRender && !hasError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt={alt}
          className={cn("h-full w-full object-cover", imageClassName)}
          loading={loading}
          onError={() => setFailedSrc(normalizedSrc)}
          sizes={sizes}
          src={normalizedSrc}
        />
      ) : (
        <div
          className={cn(
            "flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-brand-cream via-white to-brand-yellow/20 p-3 text-center text-brand-orange",
            placeholderClassName,
          )}
        >
          <ImageOff className="h-6 w-6" />
          <span className="text-[11px] font-black uppercase leading-relaxed text-brand-muted">
            Image coming soon
          </span>
        </div>
      )}
    </div>
  );
}

function isRenderableImageUrl(value: string) {
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("/")
  );
}
