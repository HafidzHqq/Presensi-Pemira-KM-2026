"use client";

import React from "react";
import { Search } from "lucide-react";

export interface ReportFilterToolbarProps {
  activeTab: "present" | "absent" | "all";
  onTabChange: (tab: "present" | "absent" | "all") => void;
  presentCount: number;
  absentCount: number;
  totalCount: number;
  search: string;
  onSearchChange: (value: string) => void;
}

export function ReportFilterToolbar({
  activeTab,
  onTabChange,
  presentCount,
  absentCount,
  totalCount,
  search,
  onSearchChange,
}: ReportFilterToolbarProps) {
  return (
    <div className="border-b-2 border-slate-900 p-4 flex flex-wrap items-center justify-between gap-4 bg-white print:hidden">
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => onTabChange("present")}
          className={`rounded-md px-3.5 py-1.5 text-sm font-bold transition-all tabular-nums cursor-pointer ${
            activeTab === "present"
              ? "bg-amber-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
              : "bg-stone-100 text-slate-700 border-2 border-transparent hover:border-slate-900 hover:bg-white"
          }`}
        >
          Hadir ({presentCount})
        </button>
        <button
          type="button"
          onClick={() => onTabChange("absent")}
          className={`rounded-md px-3.5 py-1.5 text-sm font-bold transition-all tabular-nums cursor-pointer ${
            activeTab === "absent"
              ? "bg-amber-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
              : "bg-stone-100 text-slate-700 border-2 border-transparent hover:border-slate-900 hover:bg-white"
          }`}
        >
          Belum Hadir ({absentCount})
        </button>
        <button
          type="button"
          onClick={() => onTabChange("all")}
          className={`rounded-md px-3.5 py-1.5 text-sm font-bold transition-all tabular-nums cursor-pointer ${
            activeTab === "all"
              ? "bg-amber-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
              : "bg-stone-100 text-slate-700 border-2 border-transparent hover:border-slate-900 hover:bg-white"
          }`}
        >
          Semua ({totalCount})
        </button>
      </div>

      <div className="relative w-full sm:w-72">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari NIM atau Nama..."
          className="w-full bg-white border-2 border-slate-900 rounded-md pl-9 pr-4 py-2 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] transition-shadow"
        />
      </div>
    </div>
  );
}
