import React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "primary" | "accent" | "success" | "warning" | "danger" | "secondary";
  size?: "sm" | "md";
}

export function Badge({
  className = "",
  variant = "default",
  size = "md",
  children,
  ...props
}: BadgeProps) {
  const variantStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-slate-100 text-slate-800 border-slate-200 font-semibold",
    primary: "bg-red-50 text-red-700 border-red-200 font-semibold",
    accent: "bg-amber-50 text-amber-800 border-amber-200 font-semibold",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold",
    warning: "bg-amber-50 text-amber-700 border-amber-200 font-semibold",
    danger: "bg-rose-50 text-rose-700 border-rose-200 font-semibold",
    secondary: "bg-slate-100 text-slate-600 border-slate-200 font-semibold",
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-xs rounded-md",
    md: "px-2.5 py-0.5 text-xs rounded-lg",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 border leading-none font-sans font-semibold ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
