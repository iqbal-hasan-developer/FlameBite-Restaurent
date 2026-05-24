import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

type BaseButtonProps = {
  children: ReactNode;
  className?: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
};

type NativeButtonProps = BaseButtonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: never;
  };

type LinkButtonProps = BaseButtonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

type ButtonProps = NativeButtonProps | LinkButtonProps;

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-red text-white shadow-glow hover:bg-brand-crimson focus-visible:ring-brand-red",
  secondary:
    "bg-brand-yellow text-brand-ink hover:bg-brand-orange hover:text-white focus-visible:ring-brand-yellow",
  ghost:
    "bg-transparent text-brand-ink hover:bg-brand-cream focus-visible:ring-brand-orange",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-5 text-sm",
  lg: "h-14 px-6 text-base",
};

export function Button({
  children,
  className,
  size = "md",
  variant = "primary",
  ...props
}: ButtonProps) {
  const buttonClassName = cn(
    "inline-flex items-center justify-center gap-2 rounded-button text-center font-black leading-snug transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );

  if ("href" in props && props.href) {
    const { href, ...linkProps } = props;

    return (
      <Link className={buttonClassName} href={href} {...linkProps}>
        {children}
      </Link>
    );
  }

  const nativeProps = props as ButtonHTMLAttributes<HTMLButtonElement>;

  return (
    <button {...nativeProps} className={buttonClassName} type={nativeProps.type ?? "button"}>
      {children}
    </button>
  );
}
