"use client";

import React from "react";
import { Search } from "lucide-react";

export interface StudentsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  showingCount: number;
  totalCount: number;
}

export function StudentsToolbar({
  search,
  onSearchChange,
  showingCount,
  totalCount,
}: StudentsToolbarProps) {
  return (
    <div className="p-4 border-b-2 border-slate-900 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="relative w-full sm:w-96">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari berdasarkan NIM, Nama, Prodi, atau Fakultas..."
          className="w-full bg-white border-2 border-slate-900 rounded-md pl-10 pr-4 py-2 text-base md:text-sm font-normal text-slate-900 placeholder:text-stone-400 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] transition-shadow"
        />
      </div>
      <div className="flex items-center gap-3">
        <div className="text-xs font-bold text-slate-900 bg-stone-100 border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] rounded-md px-3 py-1.5">
          Menampilkan <span className="text-red-900 font-mono">{showingCount}</span> dari{" "}
          <span className="text-red-900 font-mono">{totalCount}</span> mahasiswa terdaftar
        </div>
      </div>
    </div>
  );
}
