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
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";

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
    <>
      {/* Baris 1: Tab underline (kiri) & Search bar (kanan) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-200 px-4 sm:px-6 bg-white gap-3">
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
            className={`flex items-center gap-2 py-3.5 px-1 border-b-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === "attendance"
                ? "border-amber-400 text-red-700"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <span>Daftar Hadir Sesi Ini</span>
            <span className="text-slate-400 font-normal">
              ({attendanceCount})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-dpt"
            aria-controls="tabpanel-dpt"
            aria-selected={activeTab === "dpt"}
            onClick={() => onTabChange("dpt")}
            className={`flex items-center gap-2 py-3.5 px-1 border-b-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === "dpt"
                ? "border-amber-400 text-red-700"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <span>Master Data DPT</span>
            <span className="text-slate-400 font-normal">({dptCount})</span>
          </button>
        </div>

        <div className="relative py-2.5 w-full md:w-72 lg:w-80 min-w-[180px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              activeTab === "attendance"
                ? "Cari nama atau NIM..."
                : "Cari nama, NIM, atau prodi..."
            }
            className="w-full h-10 pl-9 pr-8 py-2 bg-slate-50 hover:bg-slate-100/60 focus:bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700/40 shadow-xs transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              title="Hapus pencarian"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Baris 2: Alat kontekstual (kanan-rata, ringkas) */}
      <div className="flex flex-wrap items-center justify-end gap-2 px-4 sm:px-6 py-2.5 bg-slate-50/60 border-b border-slate-200">
        {activeTab === "dpt" && (
          <>
            {onOpenAddModal && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenAddModal}
                className="gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-slate-600" />
                <span>Tambah DPT</span>
              </Button>
            )}
            {onOpenImportModal && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenImportModal}
                className="gap-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-slate-600" />
                <span>Import DPT</span>
              </Button>
            )}
          </>
        )}

        {activeTab === "attendance" && (
          <>
            {currentSessionId ? (
              <a
                href={`/api/sessions/${currentSessionId}/attendance?format=csv`}
                download
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700/40 transition-colors"
                title="Ekspor CSV"
                aria-label="Ekspor CSV"
              >
                <Download className="w-4 h-4 text-slate-600" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 opacity-50 cursor-not-allowed shadow-xs"
                title="Pilih sesi untuk ekspor CSV"
                aria-label="Ekspor CSV"
              >
                <Download className="w-4 h-4 text-slate-400" />
              </button>
            )}

            {currentSessionId ? (
              <Link
                href={`/session/${currentSessionId}/report`}
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700/40 transition-colors"
                title="Laporan Sesi"
                aria-label="Laporan Sesi"
              >
                <FileSpreadsheet className="w-4 h-4 text-slate-600" />
              </Link>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 opacity-50 cursor-not-allowed shadow-xs"
                title="Pilih sesi untuk melihat laporan"
                aria-label="Laporan Sesi"
              >
                <FileSpreadsheet className="w-4 h-4 text-slate-400" />
              </button>
            )}
          </>
        )}

        <IconButton
          type="button"
          variant="outline"
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Muat Ulang Data"
          aria-label="Muat Ulang Data"
        >
          <RefreshCw
            className={`w-4 h-4 text-slate-600 ${isRefreshing ? "animate-spin" : ""}`}
          />
        </IconButton>

        <IconButton
          type="button"
          variant="outline"
          onClick={onToggleAudio}
          title={audioMuted ? "Aktifkan Suara" : "Bisukan Suara"}
          aria-label={audioMuted ? "Aktifkan Suara" : "Bisukan Suara"}
        >
          {audioMuted ? (
            <VolumeX className="w-4 h-4 text-rose-600" />
          ) : (
            <Volume2 className="w-4 h-4 text-slate-600" />
          )}
        </IconButton>
      </div>
    </>
  );
}