"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  UserCheck,
  Download,
  FileSpreadsheet,
  Printer,
} from "lucide-react";

export interface ReportActionHeaderProps {
  sessionId: string;
  isActive: boolean;
  onExportPresent: () => void;
  onExportFull: () => void;
  onPrint: () => void;
}

export function ReportActionHeader({
  sessionId,
  isActive,
  onExportPresent,
  onExportFull,
  onPrint,
}: ReportActionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 print:hidden">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="flex items-center justify-center w-10 h-10 bg-white text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md transition-all shrink-0 cursor-pointer"
          title="Kembali ke Dashboard"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight font-serif">
            Rekap Kehadiran Pemira KM ITERA
          </h1>
          <p className="text-sm font-medium text-slate-600 mt-0.5">
            Laporan kehadiran resmi dan rekapitulasi data pemilih
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {isActive && (
          <Link
            href={`/session/${sessionId}`}
            className="bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-4 py-2 text-sm transition-all flex items-center gap-2 cursor-pointer"
          >
            <UserCheck className="w-4 h-4 stroke-[2.5]" />
            <span>Buka Meja Presensi</span>
          </Link>
        )}

        <button
          type="button"
          onClick={onExportPresent}
          className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:bg-stone-50 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-4 py-2 text-sm transition-all flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4 text-emerald-700 stroke-[2.5]" />
          <span>Ekspor CSV (Hadir)</span>
        </button>

        <button
          type="button"
          onClick={onExportFull}
          className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:bg-stone-50 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-4 py-2 text-sm transition-all flex items-center gap-2 cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4 text-red-600 stroke-[2.5]" />
          <span>Ekspor Lengkap CSV</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="bg-slate-900 text-white font-bold border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(251,191,36,1)] hover:-translate-y-0.5 active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-4 py-2 text-sm transition-all flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4 stroke-[2.5]" />
          <span>Cetak / PDF</span>
        </button>
      </div>
    </div>
  );
}
