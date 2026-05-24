import { cn } from "@/lib/utils/cn";

type SectionHeadingProps = {
  align?: "left" | "center";
  eyebrow: string;
  tone?: "light" | "dark";
  subtitle?: string;
  title: string;
};

export function SectionHeading({
  align = "left",
  eyebrow,
  subtitle,
  tone = "light",
  title,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "mb-8 max-w-3xl md:mb-10",
        align === "center" && "mx-auto text-center",
      )}
    >
      <p
        className={cn(
          "text-sm font-black uppercase leading-relaxed",
          tone === "dark" ? "text-brand-yellow" : "text-brand-orange",
        )}
      >
        {eyebrow}
      </p>
      <h2
        className={cn(
          "mt-3 text-3xl font-black leading-[1.14] md:text-5xl md:leading-[1.1]",
          tone === "dark" ? "text-white" : "text-brand-ink",
        )}
      >
        {title}
      </h2>
      {subtitle ? (
        <p
          className={cn(
            "mt-4 max-w-2xl text-base leading-7 md:text-lg md:leading-8",
            align === "center" && "mx-auto",
            tone === "dark" ? "text-white/75" : "text-brand-muted",
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
