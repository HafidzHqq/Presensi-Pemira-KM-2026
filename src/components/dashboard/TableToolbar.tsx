"use client";

import React from "react";
import Link from "next/link";
import {
  Search,
  X,
  Download,
  Upload,
  Plus,
  RefreshCw,
  Volume2,
  VolumeX,
  FileSpreadsheet,
} from "lucide-react";

export interface TableToolbarProps {
  activeTab: "attendance" | "dpt";
  onTabChange: (tab: "attendance" | "dpt") => void;
  attendanceCount: number;
  dptCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  currentSessionId?: string;
  onOpenAddModal?: () => void;
  onOpenImportModal?: () => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  audioMuted: boolean;
  onToggleAudio: () => void;
}

export function TableToolbar({
  activeTab,
  onTabChange,
  attendanceCount,
  dptCount,
  searchQuery,
  onSearchChange,
  onClearSearch,
  currentSessionId,
  onOpenAddModal,
  onOpenImportModal,
  onRefresh,
  isRefreshing = false,
  audioMuted,
  onToggleAudio,
}: TableToolbarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-6 py-3 border-b-2 border-slate-900 bg-white">
      {/* Kiri: Tab Header */}
      <div
        role="tablist"
        aria-label="Tabel Data"
        className="flex items-center gap-2 overflow-visible select-none"
      >
        <button
          type="button"
          role="tab"
          id="tab-attendance"
          aria-controls="tabpanel-attendance"
          aria-selected={activeTab === "attendance"}
          onClick={() => onTabChange("attendance")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer border-b-2 focus:outline-none focus:ring-0 select-none ${
            activeTab === "attendance"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-stone-500 hover:text-slate-900"
          }`}
        >
          <span>Daftar Hadir</span>
          <span
            className={`transition-all duration-200 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
              activeTab === "attendance"
                ? "bg-amber-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
                : "bg-stone-100 text-slate-700 border-2 border-slate-400"
            }`}
          >
            {attendanceCount}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          id="tab-dpt"
          aria-controls="tabpanel-dpt"
          aria-selected={activeTab === "dpt"}
          onClick={() => onTabChange("dpt")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer border-b-2 focus:outline-none focus:ring-0 select-none ${
            activeTab === "dpt"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-stone-500 hover:text-slate-900"
          }`}
        >
          <span>Master DPT</span>
          <span
            className={`transition-all duration-200 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
              activeTab === "dpt"
                ? "bg-amber-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
                : "bg-stone-100 text-slate-700 border-2 border-slate-400"
            }`}
          >
            {dptCount}
          </span>
        </button>
      </div>

      {/* Kanan: Search Input + Action Buttons + IconButtons */}
      <div className="flex flex-wrap items-center gap-2 justify-start lg:justify-end">
        {/* Search Input */}
        <div className="relative w-full sm:w-64 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              activeTab === "attendance"
                ? "Cari nama atau NIM..."
                : "Cari nama, NIM, prodi..."
            }
            className="w-full h-10 pl-9 pr-8 py-2 bg-white border-2 border-slate-900 rounded-md text-base md:text-sm font-normal text-slate-900 placeholder:text-stone-400 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer transition-all hover:scale-110 active:scale-95"
              title="Hapus pencarian"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5 stroke-[2]" />
            </button>
          )}
        </div>

        {/* Tombol kontekstual DPT */}
        {activeTab === "dpt" && (
          <>
            {onOpenAddModal && (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="h-10 px-3.5 rounded-md bg-white border-2 border-slate-900 hover:bg-stone-100 text-slate-900 font-bold text-sm shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-x-1 active:translate-y-1 active:shadow-none flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[2]" />
                <span>Tambah DPT</span>
              </button>
            )}
            {onOpenImportModal && (
              <button
                type="button"
                onClick={onOpenImportModal}
                className="h-10 px-3.5 rounded-md bg-white border-2 border-slate-900 hover:bg-stone-100 text-slate-900 font-bold text-sm shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-x-1 active:translate-y-1 active:shadow-none flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Upload className="w-4 h-4 stroke-[2]" />
                <span>Import DPT</span>
              </button>
            )}
          </>
        )}

        {/* Tombol kontekstual Attendance: CSV & Laporan */}
        {activeTab === "attendance" && (
          <>
            {currentSessionId ? (
              <a
                href={`/api/sessions/${currentSessionId}/attendance?format=csv`}
                download
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md bg-white border-2 border-slate-900 text-slate-900 hover:bg-stone-100 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-x-1 active:translate-y-1 active:shadow-none cursor-pointer shrink-0"
                title="Ekspor CSV"
                aria-label="Ekspor CSV"
              >
                <Download className="w-4 h-4 stroke-[2]" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md bg-stone-100 border-2 border-stone-300 text-stone-400 opacity-70 cursor-not-allowed shrink-0"
                title="Pilih sesi untuk ekspor CSV"
                aria-label="Ekspor CSV"
              >
                <Download className="w-4 h-4 stroke-[2]" />
              </button>
            )}

            {currentSessionId ? (
              <Link
                href={`/session/${currentSessionId}/report`}
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md bg-white border-2 border-slate-900 text-slate-900 hover:bg-stone-100 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-x-1 active:translate-y-1 active:shadow-none cursor-pointer shrink-0"
                title="Laporan Sesi"
                aria-label="Laporan Sesi"
              >
                <FileSpreadsheet className="w-4 h-4 stroke-[2]" />
              </Link>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md bg-stone-100 border-2 border-stone-300 text-stone-400 opacity-70 cursor-not-allowed shrink-0"
                title="Pilih sesi untuk melihat laporan"
                aria-label="Laporan Sesi"
              >
                <FileSpreadsheet className="w-4 h-4 stroke-[2]" />
              </button>
            )}
          </>
        )}

        {/* 40x40 IconButtons: Refresh & Audio */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md bg-white border-2 border-slate-900 text-slate-900 hover:bg-stone-100 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-x-1 active:translate-y-1 active:shadow-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          title="Muat Ulang Data"
          aria-label="Muat Ulang Data"
        >
          <RefreshCw
            className={`w-4 h-4 stroke-[2] ${isRefreshing ? "animate-spin" : ""}`}
          />
        </button>

        <button
          type="button"
          onClick={onToggleAudio}
          className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md bg-white border-2 border-slate-900 text-slate-900 hover:bg-stone-100 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-x-1 active:translate-y-1 active:shadow-none cursor-pointer shrink-0"
          title={audioMuted ? "Aktifkan Suara" : "Bisukan Suara"}
          aria-label={audioMuted ? "Aktifkan Suara" : "Bisukan Suara"}
        >
          {audioMuted ? (
            <VolumeX className="w-4 h-4 text-red-600 stroke-[2]" />
          ) : (
            <Volume2 className="w-4 h-4 stroke-[2]" />
          )}
        </button>
      </div>
    </div>
  );
}
