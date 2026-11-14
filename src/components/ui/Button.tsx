"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "accent" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = "",
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-200 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:transform-none hover:-translate-y-0.5 active:translate-y-0.5 active:translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700/40";

    const variantStyles: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-red-700 hover:bg-red-800 text-white shadow-sm shadow-red-700/20 active:scale-[0.99]",
      secondary:
        "bg-white/65 backdrop-blur-sm border border-white/70 text-stone-800 hover:bg-white/85 hover:text-stone-900 shadow-sm",
      outline:
        "bg-white/65 backdrop-blur-sm border border-white/70 text-stone-800 hover:bg-white/85 hover:text-stone-900 shadow-sm",
      accent:
        "bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold shadow-xs active:scale-[0.99]",
      danger:
        "bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-600/20 active:scale-[0.99]",
      ghost:
        "bg-transparent text-stone-600 hover:text-stone-900 hover:bg-white/50",
    };

    const sizeStyles: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-xl gap-1.5",
      md: "min-h-[40px] px-4 py-2 text-sm font-medium rounded-xl gap-2",
      lg: "min-h-[44px] px-5 py-2.5 text-base font-medium rounded-2xl gap-2.5",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";
