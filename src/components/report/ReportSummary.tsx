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
      <div className="bg-slate-50 border border-slate-200/90 p-4 rounded-xl print:bg-white print:border-slate-300 print:shadow-none print:p-2.5">
        <div className="flex items-center justify-between text-slate-500 print:text-black">
          <span className="text-[11px] font-bold uppercase tracking-wider">
            Peserta Hadir
          </span>
          <UserCheck className="w-4 h-4 text-emerald-600 print:hidden" />
        </div>
        <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-700 print:text-black tabular-nums mt-1.5">
          {attendedCount.toLocaleString("id-ID")}
        </div>
        <p className="text-[10px] text-slate-400 print:text-slate-600 mt-0.5">
          Terverifikasi hadir di lokasi
        </p>
      </div>

      {/* 2. Belum Hadir */}
      <div className="bg-slate-50 border border-slate-200/90 p-4 rounded-xl print:bg-white print:border-slate-300 print:shadow-none print:p-2.5">
        <div className="flex items-center justify-between text-slate-500 print:text-black">
          <span className="text-[11px] font-bold uppercase tracking-wider">
            Belum Hadir
          </span>
          <UserX className="w-4 h-4 text-rose-600 print:hidden" />
        </div>
        <div className="text-2xl sm:text-3xl font-bold font-mono text-rose-700 print:text-black tabular-nums mt-1.5">
          {absentCount.toLocaleString("id-ID")}
        </div>
        <p className="text-[10px] text-slate-400 print:text-slate-600 mt-0.5">
          Belum memindai presensi
        </p>
      </div>

      {/* 3. Target Terdaftar (DPT) */}
      <div className="bg-slate-50 border border-slate-200/90 p-4 rounded-xl print:bg-white print:border-slate-300 print:shadow-none print:p-2.5">
        <div className="flex items-center justify-between text-slate-500 print:text-black">
          <span className="text-[11px] font-bold uppercase tracking-wider">
            Target DPT
          </span>
          <Users className="w-4 h-4 text-slate-500 print:hidden" />
        </div>
        <div className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 print:text-black tabular-nums mt-1.5">
          {totalCount.toLocaleString("id-ID")}
        </div>
        <p className="text-[10px] text-slate-400 print:text-slate-600 mt-0.5">
          Total mahasiswa terdaftar
        </p>
      </div>

      {/* 4. Tingkat Kehadiran */}
      <div className="bg-slate-50 border border-slate-200/90 p-4 rounded-xl print:bg-white print:border-slate-300 print:shadow-none print:p-2.5">
        <div className="flex items-center justify-between text-slate-500 print:text-black">
          <span className="text-[11px] font-bold uppercase tracking-wider">
            Persentase
          </span>
          <Percent className="w-4 h-4 text-red-700 print:hidden" />
        </div>
        <div className="text-2xl sm:text-3xl font-bold font-mono text-red-700 print:text-black tabular-nums mt-1.5">
          {attendancePercentage}%
        </div>
        <p className="text-[10px] text-slate-400 print:text-slate-600 mt-0.5">
          Partisipasi dari DPT
        </p>
      </div>
    </div>
  );
}
