import React from "react";

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  variant?: "default" | "primary" | "success" | "warning";
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  variant = "default",
  className = "",
}: StatCardProps) {
  const iconVariants = {
    default: "bg-slate-100 text-slate-700",
    primary: "bg-red-50 text-red-700 border border-red-200",
    success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border border-amber-200",
  };

  const valueVariants = {
    default: "text-slate-900",
    primary: "text-red-700",
    success: "text-emerald-700",
    warning: "text-amber-700",
  };

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between gap-4 ${className}`}
    >
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          {title}
        </span>
        <span
          className={`text-2xl font-black tracking-tight font-mono ${valueVariants[variant]}`}
        >
          {value}
        </span>
        {subtitle && <span className="text-xs text-slate-500">{subtitle}</span>}
      </div>

      {icon && (
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${iconVariants[variant]}`}
        >
          {icon}
        </div>
      )}
    </div>
  );
}
