"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";

export interface SummaryMetricsProps {
  totalHadir: number;
  totalDpt: number;
  percentage?: number;
  loading?: boolean;
}

export function SummaryMetrics({
  totalHadir,
  totalDpt,
  loading = false,
}: SummaryMetricsProps) {
  const safePercentage =
    totalDpt > 0
      ? Math.min(100, Math.max(0, Math.round((totalHadir / totalDpt) * 100)))
      : 0;

  return (
    <div className="w-full">
      {/* Total Hadir (dengan progress bar partisipasi) */}
      <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg p-6 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-sm font-semibold text-stone-600">
              Total Hadir
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums font-sans leading-none text-slate-900 tracking-tight">
                {loading ? "..." : totalHadir.toLocaleString("id-ID")}
              </span>
              <span className="text-xs font-bold text-slate-900 px-2 py-0.5 bg-amber-400 border-2 border-slate-900 rounded-md tabular-nums font-mono shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]">
                {loading ? "" : `${safePercentage}%`}
              </span>
            </div>
            <span className="text-xs font-medium text-stone-500 mt-1">
              Mahasiswa hadir sesi ini
            </span>
          </div>
          <div className="p-3 rounded-md bg-red-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] shrink-0 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
          </div>
        </div>

        {/* Progress Bar Kehadiran */}
        <div
          className="h-3 w-full bg-stone-100 rounded-md mt-2 overflow-hidden border-2 border-slate-900"
          role="progressbar"
          aria-valuenow={safePercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Persentase kehadiran"
        >
          <div
            className="h-full bg-amber-400 transition-all duration-500 border-r-2 border-slate-900"
            style={{ width: `${safePercentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
