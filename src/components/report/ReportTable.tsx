"use client";

import React from "react";
import { CheckCircle2, XCircle } from "lucide-react";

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
      <table className="w-full text-left text-sm border-collapse print:text-[11pt] print:leading-tight">
        <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider font-semibold text-stone-500 print:bg-white print:text-black print:border-b-2 print:border-stone-800">
          <tr>
            <th className="py-3 px-3 w-12 text-center print:py-1.5 print:px-2">No</th>
            <th className="py-3 px-3 w-28 sm:w-32 print:py-1.5 print:px-2">NIM</th>
            <th className="py-3 px-3 print:py-1.5 print:px-2">Nama Lengkap</th>
            <th className="py-3 px-3 w-28 print:py-1.5 print:px-2">Status</th>
            <th className="py-3 px-3 w-32 sm:w-36 text-right print:py-1.5 print:px-2">Waktu Presensi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 print:divide-slate-300">
          {items.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="py-10 px-3 text-center text-slate-400 print:text-slate-600 italic"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            items.map((item, idx) => (
              <tr
                key={item.nim}
                className="hover:bg-slate-50/70 transition-colors print:hover:bg-transparent print:bg-white"
              >
                <td className="py-3 px-3 text-center font-medium text-slate-400 print:text-black print:py-1.5 print:px-2">
                  {idx + 1}
                </td>
                <td className="py-3 px-3 font-mono tabular-nums font-semibold text-red-900 print:text-black print:py-1.5 print:px-2">
                  {item.nim}
                </td>
                <td className="py-3 px-3 font-medium text-stone-900 print:text-black print:py-1.5 print:px-2">
                  {item.name}
                </td>
                <td className="py-3 px-3 print:py-1.5 print:px-2">
                  {item.isPresent ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 print:bg-transparent print:text-black print:border-slate-400">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 print:hidden shrink-0" />
                      <span>Hadir</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 print:bg-transparent print:text-black print:border-slate-400">
                      <XCircle className="w-3.5 h-3.5 text-rose-600 print:hidden shrink-0" />
                      <span>Belum Hadir</span>
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-stone-500 print:text-black print:py-1.5 print:px-2">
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
