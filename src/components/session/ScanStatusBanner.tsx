"use client";

import React, { useEffect, useRef } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  AlertCircle,
  X,
  UserPlus
} from "lucide-react";

export type ScanStatusType = "success" | "duplicate" | "not_found" | "error";

export interface ScanResult {
  type: ScanStatusType;
  title: string;
  nim: string;
  name?: string;
  angkatan?: string | number;
  firstScannedAt?: string;
  message?: string;
  timestamp: string;
}

interface ScanStatusBannerProps {
  result: ScanResult | null;
  onDismiss: () => void;
  onQuickRegister?: (nim: string) => void;
  autoDismissMs?: number;
}

export function ScanStatusBanner({
  result,
  onDismiss,
  onQuickRegister,
  autoDismissMs = 3000,
}: ScanStatusBannerProps) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!result) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    // Auto-dismiss after configured timeout
    timerRef.current = setTimeout(() => {
      onDismiss();
    }, autoDismissMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [result, autoDismissMs, onDismiss]);

  if (!result) return null;

  const isSuccess = result.type === "success";
  const isDuplicate = result.type === "duplicate";
  const isNotFound = result.type === "not_found";
  const isError = result.type === "error";

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`w-full rounded-2xl p-5 border shadow-lg transition-all animate-in fade-in zoom-in-95 duration-150 ${
        isSuccess
          ? "bg-emerald-600 text-white border-emerald-700 shadow-emerald-700/20"
          : isDuplicate
          ? "bg-amber-400 text-slate-950 border-amber-500 shadow-amber-400/20"
          : "bg-red-700 text-white border-red-800 shadow-red-700/20"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {/* Icon */}
          <div
            className={`p-2.5 rounded-xl shrink-0 ${
              isSuccess
                ? "bg-emerald-700/70 text-white"
                : isDuplicate
                ? "bg-amber-500/60 text-slate-950"
                : "bg-red-800/80 text-white"
            }`}
          >
            {isSuccess && <CheckCircle2 className="w-7 h-7" />}
            {isDuplicate && <AlertTriangle className="w-7 h-7" />}
            {isNotFound && <XCircle className="w-7 h-7" />}
            {isError && <AlertCircle className="w-7 h-7" />}
          </div>

          {/* Details */}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base sm:text-lg font-semibold opacity-95">
                {isSuccess && "Berhasil Hadir"}
                {isDuplicate && "Sudah Absen"}
                {isNotFound && "NIM Tidak Dikenal"}
                {isError && (result.title || "Gagal Verifikasi")}
              </span>
              {result.angkatan && (
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    isDuplicate ? "bg-amber-500/30 text-slate-950" : "bg-white/20 text-white"
                  }`}
                >
                  Angkatan {result.angkatan}
                </span>
              )}
            </div>

            {/* Student Name */}
            {result.name && (
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 leading-tight">
                {result.name}
              </h3>
            )}

            {/* NIM */}
            <div className="text-lg sm:text-xl font-mono font-semibold tabular-nums mt-0.5 opacity-95">
              NIM: {result.nim}
            </div>

            {/* Duplicate Timestamp info */}
            {isDuplicate && result.firstScannedAt && (
              <div className="text-xs font-medium mt-1 text-slate-900/90">
                Waktu input pertama: <strong>{result.firstScannedAt}</strong>
              </div>
            )}

            {/* Error / Not Found Message */}
            {(isNotFound || isError) && result.message && (
              <p className="text-xs mt-1 opacity-90 leading-relaxed">
                {result.message}
              </p>
            )}
          </div>
        </div>

        {/* Right side: Time and Dismiss */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono opacity-80 hidden sm:inline">
            {result.timestamp}
          </span>
          <button
            onClick={onDismiss}
            aria-label="Tutup notifikasi"
            className="p-1.5 rounded-lg hover:bg-black/10 active:bg-black/20 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Register Action for Unknown NIM */}
      {isNotFound && onQuickRegister && (
        <div className="mt-3.5 pt-3 border-t border-red-800/60 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs opacity-90">
            NIM belum terdaftar di data DPT mahasiswa.
          </span>
          <button
            type="button"
            data-no-autofocus
            onClick={() => onQuickRegister(result.nim)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-red-700 hover:bg-red-50 active:bg-red-100 font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Daftarkan Cepat</span>
          </button>
        </div>
      )}
    </div>
  );
}
