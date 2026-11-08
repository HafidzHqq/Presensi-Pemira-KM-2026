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
    <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-red-50 text-red-700">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 leading-tight">
              Statistik Kehadiran
            </h3>
            <p className="text-[11px] text-slate-500">
              Sesi {status === "active" ? "Aktif" : "Ditutup"}
            </p>
          </div>
        </div>

        {status === "active" ? (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        ) : (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
            <ShieldAlert className="w-3.5 h-3.5" />
            Ditutup
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Total Hadir */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Total Hadir
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 font-mono">
            {totalAttendance.toLocaleString("id-ID")}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            dari {totalDpt.toLocaleString("id-ID")} DPT
          </div>
        </div>

        {/* Persentase terhadap DPT */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            <span>Partisipasi</span>
            <PieChart className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-red-700 mt-1 font-mono">
            {formattedPercentage}%
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Hak Suara</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-red-600 to-amber-500 h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-slate-400 mt-1">
          <span>0%</span>
          <span>Target Kuorum: 50%</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}
