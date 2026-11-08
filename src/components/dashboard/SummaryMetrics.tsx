"use client";

import React from "react";
import { CheckCircle2, Users, Clock } from "lucide-react";

export interface SummaryMetricsProps {
  totalHadir: number;
  totalDpt: number;
  percentage?: number;
  belumHadir: number;
  loading?: boolean;
}

export function SummaryMetrics({
  totalHadir,
  totalDpt,
  belumHadir,
  loading = false,
}: SummaryMetricsProps) {
  const safePercentage =
    totalDpt > 0
      ? Math.min(100, Math.max(0, Math.round((totalHadir / totalDpt) * 100)))
      : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
      {/* 1. Total Hadir (dengan progress bar partisipasi) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total Hadir
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-red-700 font-mono tabular-nums tracking-tight">
                {loading ? "..." : totalHadir.toLocaleString("id-ID")}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {loading ? "" : `${safePercentage}% partisipasi`}
              </span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-50 text-slate-500 border border-slate-200 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Progress bar tipis */}
        <div
          className="w-full h-2 rounded-full bg-slate-100 overflow-hidden"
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

      {/* 2. Total DPT */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Total DPT
          </span>
          <span className="text-2xl font-black text-red-700 font-mono tabular-nums tracking-tight">
            {loading ? "..." : totalDpt.toLocaleString("id-ID")}
          </span>
          <span className="text-xs text-slate-500 truncate">
            Mahasiswa terdaftar
          </span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-slate-50 text-slate-500 border border-slate-200 flex items-center justify-center shrink-0">
          <Users className="w-5 h-5" />
        </div>
      </div>

      {/* 3. Belum Hadir */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Belum Hadir
          </span>
          <span className="text-2xl font-black text-red-700 font-mono tabular-nums tracking-tight">
            {loading ? "..." : belumHadir.toLocaleString("id-ID")}
          </span>
          <span className="text-xs text-slate-500 truncate">
            Sisa belum presensi
          </span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-slate-50 text-slate-500 border border-slate-200 flex items-center justify-center shrink-0">
          <Clock className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
