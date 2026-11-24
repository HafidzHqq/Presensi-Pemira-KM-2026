"use client";

import React from "react";
import { Users, UserCheck, UserX, Percent } from "lucide-react";

interface ReportSummaryProps {
  attendedCount: number;
  absentCount: number;
  totalCount: number;
  attendancePercentage: number;
}

export function ReportSummary({
  attendedCount,
  absentCount,
  totalCount,
  attendancePercentage,
}: ReportSummaryProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 print:grid-cols-4 print:gap-2.5">
      {/* 1. Hadir */}
      <div className="bg-stone-50 border-2 border-slate-900 rounded-md p-4 flex flex-col justify-between shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] print:shadow-none">
        <div className="flex items-center justify-between text-slate-700 print:text-black">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 print:text-black">
            Peserta Hadir
          </span>
          <UserCheck className="w-4 h-4 text-emerald-700 print:hidden stroke-[2.5]" />
        </div>
        <div className="text-3xl font-bold tabular-nums font-mono mt-1 text-emerald-700 print:text-black">
          {attendedCount.toLocaleString("id-ID")}
        </div>
        <p className="text-xs text-slate-600 font-medium print:text-slate-600 mt-1">
          Terverifikasi hadir di lokasi
        </p>
      </div>

      {/* 2. Belum Hadir */}
      <div className="bg-stone-50 border-2 border-slate-900 rounded-md p-4 flex flex-col justify-between shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] print:shadow-none">
        <div className="flex items-center justify-between text-slate-700 print:text-black">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 print:text-black">
            Belum Hadir
          </span>
          <UserX className="w-4 h-4 text-red-600 print:hidden stroke-[2.5]" />
        </div>
        <div className="text-3xl font-bold tabular-nums font-mono mt-1 text-red-600 print:text-black">
          {absentCount.toLocaleString("id-ID")}
        </div>
        <p className="text-xs text-slate-600 font-medium print:text-slate-600 mt-1">
          Belum memindai presensi
        </p>
      </div>

      {/* 3. Target Terdaftar (DPT) */}
      <div className="bg-stone-50 border-2 border-slate-900 rounded-md p-4 flex flex-col justify-between shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] print:shadow-none">
        <div className="flex items-center justify-between text-slate-700 print:text-black">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 print:text-black">
            Target DPT
          </span>
          <Users className="w-4 h-4 text-slate-700 print:hidden stroke-[2.5]" />
        </div>
        <div className="text-3xl font-bold tabular-nums font-mono mt-1 text-slate-900 print:text-black">
          {totalCount.toLocaleString("id-ID")}
        </div>
        <p className="text-xs text-slate-600 font-medium print:text-slate-600 mt-1">
          Total mahasiswa terdaftar
        </p>
      </div>

      {/* 4. Tingkat Kehadiran */}
      <div className="bg-stone-50 border-2 border-slate-900 rounded-md p-4 flex flex-col justify-between shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] print:shadow-none">
        <div className="flex items-center justify-between text-slate-700 print:text-black">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 print:text-black">
            Persentase
          </span>
          <Percent className="w-4 h-4 text-red-600 print:hidden stroke-[2.5]" />
        </div>
        <div className="text-3xl font-bold tabular-nums font-mono mt-1 text-red-600 print:text-black">
          {attendancePercentage}%
        </div>
        <p className="text-xs text-slate-600 font-medium print:text-slate-600 mt-1">
          Partisipasi dari DPT
        </p>
      </div>
    </div>
  );
}
