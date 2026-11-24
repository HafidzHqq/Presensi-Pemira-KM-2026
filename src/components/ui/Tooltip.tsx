import React from "react";

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
  align?: "center" | "right";
  className?: string;
}

export function Tooltip({
  content,
  children,
  align = "center",
  className = "",
}: TooltipProps) {
  const isRight = align === "right";

  return (
    <div className={`relative inline-flex group ${className}`}>
      {children}
      <div
        role="tooltip"
        className={`pointer-events-none select-none absolute bottom-full mb-2.5 z-50 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(251,191,36,1)] opacity-0 translate-y-2 scale-95 transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:scale-100 ${
          isRight ? "right-0" : "left-1/2 -translate-x-1/2"
        }`}
      >
        {content}
        <span
          className={`absolute top-full -mt-1 w-2 h-2 rotate-45 bg-slate-900 ${
            isRight ? "right-3.5" : "left-1/2 -translate-x-1/2"
          }`}
        />
      </div>
    </div>
  );
}
