import React from "react";

export function PrintSignatureBlock() {
  return (
    <div className="hidden print:block mt-8 pt-4 border-t border-slate-400 text-xs text-black">
      <div className="flex justify-between items-end">
        <div>
          <p className="font-semibold">Pemira KM ITERA 2026</p>
          <p className="text-[11px] text-slate-600 mt-0.5">
            Dokumen Berita Acara &amp; Rekapitulasi Presensi Resmi
          </p>
          <p className="text-[10px] text-slate-500 mt-2">
            Dicetak pada: {new Date().toLocaleString("id-ID")}
          </p>
        </div>
        <div className="text-center w-56">
          <p className="font-semibold">Panitia Pelaksana PEMIRA,</p>
          <div className="h-16" />
          <p className="font-bold border-t border-slate-400 pt-1">
            ( ........................................ )
          </p>
          <p className="text-[10px] text-slate-500">NIM: ....................................</p>
        </div>
      </div>
    </div>
  );
}
