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
      className={`w-full rounded-lg p-5 border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all animate-in fade-in zoom-in-95 duration-150 ${
        isSuccess
          ? "bg-green-400 text-slate-900"
          : isDuplicate
          ? "bg-amber-400 text-slate-900"
          : "bg-red-600 text-white"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {/* Icon */}
          <div
            className={`p-2.5 rounded-md border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] shrink-0 ${
              isSuccess
                ? "bg-white text-slate-900"
                : isDuplicate
                ? "bg-white text-slate-900"
                : "bg-white text-red-600"
            }`}
          >
            {isSuccess && <CheckCircle2 className="w-7 h-7 stroke-[2.5]" />}
            {isDuplicate && <AlertTriangle className="w-7 h-7 stroke-[2.5]" />}
            {isNotFound && <XCircle className="w-7 h-7 stroke-[2.5]" />}
            {isError && <AlertCircle className="w-7 h-7 stroke-[2.5]" />}
          </div>

          {/* Details */}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base sm:text-lg font-bold">
                {isSuccess && "Berhasil Hadir"}
                {isDuplicate && "Sudah Presensi"}
                {isNotFound && "NIM Tidak Dikenal"}
                {isError && (result.title || "Gagal Verifikasi")}
              </span>
              {result.angkatan && (
                <span
                  className="px-2 py-0.5 rounded-md text-xs font-bold border-2 border-slate-900 bg-white text-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]"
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
            <div className="text-lg sm:text-xl font-mono font-bold tabular-nums mt-0.5">
              NIM: {result.nim}
            </div>

            {/* Duplicate Timestamp / Message info */}
            {isDuplicate && (
              <div className="text-xs font-semibold mt-1 text-slate-900 space-y-0.5">
                {result.message && <p>{result.message}</p>}
                {result.firstScannedAt && (
                  <p>
                    Waktu input pertama: <strong>{result.firstScannedAt}</strong>
                  </p>
                )}
              </div>
            )}

            {/* Error / Not Found Message */}
            {(isNotFound || isError) && result.message && (
              <p className="text-xs mt-1 font-medium leading-relaxed">
                {result.message}
              </p>
            )}
          </div>
        </div>

        {/* Right side: Time and Dismiss */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono font-bold hidden sm:inline">
            {result.timestamp}
          </span>
          <button
            onClick={onDismiss}
            aria-label="Tutup notifikasi"
            className="p-1.5 rounded-md bg-white text-slate-900 border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] hover:bg-stone-100 transition-all cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Quick Register Action for Unknown NIM */}
      {isNotFound && onQuickRegister && (
        <div className="mt-3.5 pt-3 border-t-2 border-white/40 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium">
            NIM belum terdaftar di data DPT mahasiswa.
          </span>
          <button
            type="button"
            data-no-autofocus
            onClick={() => onQuickRegister(result.nim)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none font-bold text-xs rounded-md transition-all cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Daftarkan Cepat</span>
          </button>
        </div>
      )}
    </div>
  );
}
