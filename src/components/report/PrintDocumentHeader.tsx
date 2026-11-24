"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { ReportSummary } from "./ReportSummary";

export interface PrintDocumentHeaderProps {
  title: string;
  date: string;
  note: string | null;
  status: "active" | "closed";
  attendedCount: number;
  absentCount: number;
  totalCount: number;
  attendancePercentage: number;
}

export function PrintDocumentHeader({
  title,
  date,
  note,
  status,
  attendedCount,
  absentCount,
  totalCount,
  attendancePercentage,
}: PrintDocumentHeaderProps) {
  return (
    <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg p-6 mb-8 print:shadow-none print:border print:border-slate-400">
      <div className="border-b-2 border-slate-900 pb-4 mb-6 print:pb-3 print:mb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-red-600 print:text-black">
              BERITA ACARA &amp; REKAPITULASI KEHADIRAN PEMIRA
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-serif print:text-black mt-1">
              {title}
            </h2>
          </div>
          <div>
            {status === "active" ? (
              <span className="inline-flex items-center gap-1.5 bg-green-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-bold px-3 py-1 rounded-md text-xs shrink-0 print:bg-white print:text-black print:border-slate-400 print:shadow-none">
                Sesi Aktif
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-stone-200 text-slate-700 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-bold px-3 py-1 rounded-md text-xs shrink-0 print:bg-white print:text-black print:border-slate-400 print:shadow-none">
                Sesi Ditutup
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-xs font-medium text-slate-700 print:text-black">
          <div className="flex items-center gap-2 font-bold">
            <Calendar className="w-4 h-4 text-slate-700 print:hidden stroke-[2.5]" />
            <span>
              Tanggal Pelaksanaan: <span className="font-mono">{date}</span>
            </span>
          </div>
          {note && (
            <div className="sm:col-span-2 text-slate-600 print:text-slate-800 italic">
              Catatan: {note}
            </div>
          )}
        </div>
      </div>

      {/* Statistics Summary Cards */}
      <ReportSummary
        attendedCount={attendedCount}
        absentCount={absentCount}
        totalCount={totalCount}
        attendancePercentage={attendancePercentage}
      />
    </div>
  );
}
