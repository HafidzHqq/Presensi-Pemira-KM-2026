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
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-6 pt-4 pb-3 border-b border-white/50">
      {/* Kiri: Tab Header Underline Tabs */}
      <div
        role="tablist"
        aria-label="Tabel Data"
        className="flex items-center gap-6 overflow-x-auto scrollbar-none"
      >
        <button
          type="button"
          role="tab"
          id="tab-attendance"
          aria-controls="tabpanel-attendance"
          aria-selected={activeTab === "attendance"}
          onClick={() => onTabChange("attendance")}
          className={`flex items-center gap-2 pb-3 -mb-[13px] border-b-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "attendance"
              ? "border-amber-500 text-red-900 font-semibold"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <span>Daftar Hadir</span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
              activeTab === "attendance"
                ? "bg-red-900/10 text-red-900"
                : "bg-white/55 border border-white/60 text-stone-600"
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
          className={`flex items-center gap-2 pb-3 -mb-[13px] border-b-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "dpt"
              ? "border-amber-500 text-red-900 font-semibold"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <span>Master DPT</span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
              activeTab === "dpt"
                ? "bg-red-900/10 text-red-900"
                : "bg-white/55 border border-white/60 text-stone-600"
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
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              activeTab === "attendance"
                ? "Cari nama atau NIM..."
                : "Cari nama, NIM, prodi..."
            }
            className="w-full h-10 pl-9 pr-8 py-2 bg-white/45 hover:bg-white/65 focus:bg-white/80 border border-white/60 rounded-xl text-base md:text-sm font-normal text-stone-800 placeholder:text-stone-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500/25 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 rounded-md cursor-pointer"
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
                className="h-10 px-3.5 rounded-xl bg-white/65 backdrop-blur-sm border border-white/70 hover:bg-white/85 text-stone-800 font-medium text-sm shadow-sm hover:shadow transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[2]" />
                <span>Tambah DPT</span>
              </button>
            )}
            {onOpenImportModal && (
              <button
                type="button"
                onClick={onOpenImportModal}
                className="h-10 px-3.5 rounded-xl bg-white/65 backdrop-blur-sm border border-white/70 hover:bg-white/85 text-stone-800 font-medium text-sm shadow-sm hover:shadow transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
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
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl bg-white/65 backdrop-blur-sm border border-white/70 text-stone-800 hover:bg-white/85 shadow-sm hover:shadow transition-all cursor-pointer"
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
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl bg-white/40 border border-white/50 text-stone-400 opacity-70 cursor-not-allowed"
                title="Pilih sesi untuk ekspor CSV"
                aria-label="Ekspor CSV"
              >
                <Download className="w-4 h-4 stroke-[2]" />
              </button>
            )}

            {currentSessionId ? (
              <Link
                href={`/session/${currentSessionId}/report`}
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl bg-white/65 backdrop-blur-sm border border-white/70 text-stone-800 hover:bg-white/85 shadow-sm hover:shadow transition-all cursor-pointer"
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
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl bg-white/40 border border-white/50 text-stone-400 opacity-70 cursor-not-allowed"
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
          className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl bg-white/65 backdrop-blur-sm border border-white/70 text-stone-800 hover:bg-white/85 shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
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
          className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl bg-white/65 backdrop-blur-sm border border-white/70 text-stone-800 hover:bg-white/85 shadow-sm hover:shadow transition-all cursor-pointer shrink-0"
          title={audioMuted ? "Aktifkan Suara" : "Bisukan Suara"}
          aria-label={audioMuted ? "Aktifkan Suara" : "Bisukan Suara"}
        >
          {audioMuted ? (
            <VolumeX className="w-4 h-4 text-red-900 stroke-[2]" />
          ) : (
            <Volume2 className="w-4 h-4 stroke-[2]" />
          )}
        </button>
      </div>
    </div>
  );
}