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
      <div className="surface-glass rounded-2xl p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-sm font-normal text-stone-500">
              Total Hadir
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums font-sans leading-none text-stone-900 tracking-tight">
                {loading ? "..." : totalHadir.toLocaleString("id-ID")}
              </span>
              <span className="text-xs font-semibold text-amber-700 px-2 py-0.5 bg-amber-50 border border-amber-200/60 rounded-md tabular-nums font-mono">
                {loading ? "" : `${safePercentage}%`}
              </span>
            </div>
            <span className="text-xs text-stone-500 mt-1">
              Mahasiswa hadir sesi ini
            </span>
          </div>
          <div className="p-3 rounded-xl bg-white/55 text-red-900 border border-white/70 backdrop-blur-sm shrink-0 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        {/* Progress Bar Kehadiran */}
        <div
          className="h-2 w-full bg-white/70 rounded-full mt-2 overflow-hidden border border-white/60"
          role="progressbar"
          aria-valuenow={safePercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Persentase kehadiran"
        >
          <div
            className="h-full bg-amber-400 rounded-full transition-all duration-500"
            style={{ width: `${safePercentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
