"use client";

import React from "react";
import { Users, PieChart, CheckCircle2, ShieldAlert } from "lucide-react";

interface SessionStatsProps {
  totalAttendance: number;
  totalDpt: number;
  status: "active" | "closed";
}

export function SessionStats({
  totalAttendance,
  totalDpt,
  status,
}: SessionStatsProps) {
  const percentage = totalDpt > 0 ? (totalAttendance / totalDpt) * 100 : 0;
  const formattedPercentage = percentage.toFixed(1);

  return (
    <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-md bg-red-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
            <Users className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 leading-tight">
              Statistik Kehadiran
            </h3>
            <p className="text-xs font-semibold text-slate-500">
              Sesi {status === "active" ? "Aktif" : "Ditutup"}
            </p>
          </div>
        </div>

        {status === "active" ? (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-green-400 text-slate-900 border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]">
            <span className="w-2 h-2 rounded-full bg-slate-900 animate-pulse" />
            Live
          </span>
        ) : (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-stone-200 text-slate-700 border-2 border-slate-400">
            <ShieldAlert className="w-3.5 h-3.5" />
            Ditutup
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Total Hadir */}
        <div className="p-4 border-2 border-slate-900 rounded-md bg-stone-50 flex flex-col justify-center">
          <div className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Total Hadir
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1 font-sans tabular-nums">
            {totalAttendance.toLocaleString("id-ID")}
          </div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5">
            dari {totalDpt.toLocaleString("id-ID")} DPT
          </div>
        </div>

        {/* Persentase terhadap DPT */}
        <div className="p-4 border-2 border-slate-900 rounded-md bg-stone-50 flex flex-col justify-center">
          <div className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
            <span>Partisipasi</span>
            <PieChart className="w-3.5 h-3.5 text-slate-700" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-red-600 mt-1 font-sans tabular-nums">
            {formattedPercentage}%
          </div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-green-600 stroke-[2.5]" />
            <span>Hak Suara</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="w-full bg-stone-100 h-3 rounded-md border-2 border-slate-900 overflow-hidden">
          <div
            className="bg-amber-400 h-full transition-all duration-500 border-r-2 border-slate-900"
            style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] font-bold text-slate-600 mt-1">
          <span>0%</span>
          <span>Target Kuorum: 50%</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}
