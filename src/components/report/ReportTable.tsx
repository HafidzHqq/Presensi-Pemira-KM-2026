"use client";

import React from "react";
import { Check } from "lucide-react";

export interface ReportItem {
  nim: string;
  name: string;
  isPresent: boolean;
  scanned_at?: string;
}

interface ReportTableProps {
  items: ReportItem[];
  emptyMessage?: string;
}

export function ReportTable({
  items,
  emptyMessage = "Tidak ada data yang sesuai.",
}: ReportTableProps) {
  return (
    <div className="w-full overflow-x-auto print:overflow-visible">
      <table className="w-full text-left text-sm border-collapse print:text-[11px]">
        <thead className="bg-stone-50 border-b-2 border-slate-900 text-xs font-bold uppercase tracking-wider text-slate-900 print:bg-white print:border-b-2 print:border-slate-400">
          <tr>
            <th className="py-3 px-4 w-12 text-center print:py-1.5 print:px-2">No</th>
            <th className="py-3 px-4 w-28 sm:w-36 print:py-1.5 print:px-2">NIM</th>
            <th className="py-3 px-4 print:py-1.5 print:px-2">Nama Lengkap</th>
            <th className="py-3 px-4 w-32 print:py-1.5 print:px-2 text-center">Status</th>
            <th className="py-3 px-4 w-36 sm:w-44 text-right print:py-1.5 print:px-2">Waktu Presensi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-300 print:divide-slate-300">
          {items.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="py-12 text-center text-sm font-semibold text-slate-500 italic print:py-6"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            items.map((item, idx) => (
              <tr
                key={item.nim}
                className="border-b border-slate-300 hover:bg-stone-50 transition-colors print:hover:bg-transparent print:bg-white"
              >
                <td className="py-3 px-4 text-center font-mono tabular-nums text-xs text-slate-500 print:text-black print:py-1.5 print:px-2">
                  {idx + 1}
                </td>
                <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900 print:text-black print:py-1.5 print:px-2">
                  {item.nim}
                </td>
                <td className="py-3 px-4 font-semibold text-slate-900 print:text-black print:py-1.5 print:px-2">
                  {item.name}
                </td>
                <td className="py-3 px-4 text-center print:py-1.5 print:px-2">
                  {item.isPresent ? (
                    <span className="inline-flex items-center gap-1 bg-green-400 text-slate-900 border-2 border-slate-900 font-bold px-2.5 py-0.5 rounded-md text-xs print:bg-transparent print:text-black print:border-slate-400">
                      <Check className="w-3.5 h-3.5 stroke-[2.5] print:hidden" />
                      <span>Hadir</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center bg-stone-200 text-slate-700 border-2 border-slate-500 font-bold px-2.5 py-0.5 rounded-md text-xs print:bg-transparent print:text-black print:border-slate-400">
                      <span>Belum Hadir</span>
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-600 print:text-black print:py-1.5 print:px-2">
                  {item.scanned_at || "-"}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
