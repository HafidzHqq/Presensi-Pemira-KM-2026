"use client";

import React from "react";
import { Sparkles, Info } from "lucide-react";
import { ScannerInput } from "./ScannerInput";

export interface ScannerTerminalCardProps {
  onSubmit: (nim: string) => Promise<void>;
  isSubmitting: boolean;
  disabled?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onBlur?: () => void;
}

export function ScannerTerminalCard({
  onSubmit,
  isSubmitting,
  disabled = false,
  inputRef,
  onBlur,
}: ScannerTerminalCardProps) {
  return (
    <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-red-600 stroke-[2.5]" />
            Terminal Input Presensi
          </h2>
          <p className="text-sm font-medium text-stone-600 mt-0.5">
            Arahkan scanner barcode ke KTM atau masukkan NIM mahasiswa secara langsung.
          </p>
        </div>
      </div>

      <ScannerInput
        onSubmit={onSubmit}
        isSubmitting={isSubmitting}
        disabled={disabled}
        inputRef={inputRef}
        onBlur={onBlur}
        placeholder={
          disabled
            ? "Sesi telah ditutup, input presensi dinonaktifkan."
            : "Ketik NIM mahasiswa lalu tekan Enter..."
        }
      />

      {/* Workstation tips */}
      <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-stone-50 border-2 border-slate-900 text-xs text-slate-700 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
        <Info className="w-4 h-4 text-slate-700 shrink-0 mt-0.5 stroke-[2.5]" />
        <div>
          <span className="font-bold text-slate-900">Mode Kerja Cepat:</span> Sistem
          otomatis menjaga fokus pada kolom NIM. Input berturut-turut akan
          diantrikan dan diproses secara berurutan tanpa jeda manual.
        </div>
      </div>
    </div>
  );
}
