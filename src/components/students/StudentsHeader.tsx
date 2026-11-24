"use client";

import React from "react";
import { Users, UserPlus, Upload, FileSpreadsheet } from "lucide-react";

export interface StudentsHeaderProps {
  onOpenAddModal: () => void;
  onOpenImportModal: () => void;
  onExportData?: () => void;
  onExportExcel?: () => void;
  onExportCsv?: () => void;
  exportDisabled?: boolean;
}

export function StudentsHeader({
  onOpenAddModal,
  onOpenImportModal,
  onExportData,
  onExportExcel,
  onExportCsv,
  exportDisabled = false,
}: StudentsHeaderProps) {
  const handleExport = onExportData || onExportExcel || onExportCsv || (() => {});
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
      <div>
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md shrink-0 flex items-center justify-center">
            <Users className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight font-serif">
              Data Master Mahasiswa
            </h1>
            <p className="text-sm text-stone-600 font-medium mt-0.5">
              Kelola basis data NIM dan Nama mahasiswa untuk keperluan presensi
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onOpenAddModal}
          className="bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-4 py-2 transition-all flex items-center gap-2 cursor-pointer text-sm"
        >
          <UserPlus className="w-4 h-4 stroke-[2.5]" />
          <span>Tambah Mahasiswa</span>
        </button>

        <button
          type="button"
          onClick={onOpenImportModal}
          className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-4 py-2 transition-all flex items-center gap-2 cursor-pointer text-sm"
        >
          <Upload className="w-4 h-4 stroke-[2.5]" />
          <span>Import CSV</span>
        </button>

        <button
          type="button"
          onClick={handleExport}
          disabled={exportDisabled}
          className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-4 py-2 transition-all flex items-center gap-2 cursor-pointer text-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
        >
          <FileSpreadsheet className="w-4 h-4 stroke-[2.5]" />
          <span>Ekspor Data</span>
        </button>
      </div>
    </div>
  );
}
