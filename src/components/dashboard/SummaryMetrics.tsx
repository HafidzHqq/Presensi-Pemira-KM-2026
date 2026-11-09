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
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8 w-full">
      {/* 1. Total Hadir (VIP Solid Maroon Card) */}
      <div className="bg-red-900 text-white rounded-xl p-6 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-sm font-normal text-red-200">
              Total Hadir
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums font-sans leading-none text-white tracking-tight">
                {loading ? "..." : totalHadir.toLocaleString("id-ID")}
              </span>
              <span className="text-xs font-medium text-amber-300 px-2 py-0.5 bg-red-950 rounded-md">
                {loading ? "" : `${safePercentage}%`}
              </span>
            </div>
            <span className="text-xs text-red-200 mt-1">
              Mahasiswa hadir sesi ini
            </span>
          </div>
          <div className="p-3 rounded-lg bg-red-950 text-amber-400 shrink-0 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        {/* Progress Bar Kehadiran */}
        <div
          className="h-1.5 w-full bg-red-950 rounded-full mt-4 overflow-hidden"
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

      {/* 2. Total DPT (Solid White Card) */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-stone-100 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-sm font-normal text-stone-500">
              Total DPT
            </span>
            <span className="text-3xl font-bold tabular-nums font-sans leading-none text-stone-900 tracking-tight">
              {loading ? "..." : totalDpt.toLocaleString("id-ID")}
            </span>
            <span className="text-xs text-stone-500 truncate mt-1">
              Mahasiswa terdaftar
            </span>
          </div>
          <div className="p-3 rounded-lg bg-stone-50 text-stone-600 shrink-0 flex items-center justify-center">
            <Users className="w-6 h-6 stroke-[2]" />
          </div>
        </div>
      </div>

      {/* 3. Belum Hadir (Solid White Card) */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-stone-100 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-sm font-normal text-stone-500">
              Belum Hadir
            </span>
            <span className="text-3xl font-bold tabular-nums font-sans leading-none text-stone-900 tracking-tight">
              {loading ? "..." : belumHadir.toLocaleString("id-ID")}
            </span>
            <span className="text-xs text-stone-500 truncate mt-1">
              Sisa belum presensi
            </span>
          </div>
          <div className="p-3 rounded-lg bg-stone-50 text-stone-600 shrink-0 flex items-center justify-center">
            <Clock className="w-6 h-6 stroke-[2]" />
          </div>
        </div>
      </div>
    </div>
  );
}
