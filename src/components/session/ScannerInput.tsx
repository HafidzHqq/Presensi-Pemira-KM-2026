"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Send, Loader2, Barcode, CheckCircle } from "lucide-react";

interface ScannerInputProps {
  onSubmit: (nim: string) => Promise<void>;
  isSubmitting: boolean;
  disabled?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onBlur?: () => void;
  placeholder?: string;
}

export function ScannerInput({
  onSubmit,
  isSubmitting,
  disabled = false,
  inputRef,
  onBlur,
  placeholder = "Ketik NIM atau Scan Barcode KTM...",
}: ScannerInputProps) {
  const [value, setValue] = useState("");
  const queueRef = useRef<string[]>([]);
  const [queueCount, setQueueCount] = useState(0);

  // Drain queue when active request completes
  useEffect(() => {
    if (!isSubmitting && queueRef.current.length > 0) {
      const nextNim = queueRef.current.shift()!;
      setQueueCount(queueRef.current.length);
      onSubmit(nextNim);
    }
  }, [isSubmitting, onSubmit]);

  const handleProcessSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;

    setValue("");

    if (isSubmitting) {
      // Queue scan to prevent losing data during in-flight request
      queueRef.current.push(trimmed);
      setQueueCount(queueRef.current.length);
    } else {
      onSubmit(trimmed);
    }
  }, [value, disabled, isSubmitting, onSubmit]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleProcessSubmit();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 px-1">
        <label htmlFor="scanner-nim-input" className="flex items-center gap-1.5 uppercase tracking-wider text-slate-800">
          <Barcode className="w-4 h-4 text-red-700" />
          <span>Nomor Induk Mahasiswa (NIM) / Barcode</span>
        </label>
        <div className="flex items-center gap-2">
          {queueCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
              Antrean: {queueCount}
            </span>
          )}
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Scanner Siap
          </span>
        </div>
      </div>

      <div className="relative">
        <input
          id="scanner-nim-input"
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={onBlur}
          placeholder={disabled ? "Sesi ditutup - tidak dapat memindai" : placeholder}
          disabled={disabled}
          autoComplete="off"
          spellCheck={false}
          className={`w-full py-4 pl-5 pr-28 text-2xl font-mono font-bold tabular-nums placeholder:font-sans placeholder:text-base placeholder:font-normal rounded-2xl border-2 transition-all shadow-xs ${
            disabled
              ? "bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed"
              : isSubmitting
              ? "bg-white border-red-400 ring-4 ring-red-700/10 text-slate-900"
              : "bg-white border-slate-300 text-slate-900 hover:border-slate-400 focus:border-red-700 focus:ring-4 focus:ring-red-700/15"
          }`}
        />

        <div className="absolute right-3 top-2.5 bottom-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleProcessSubmit}
            disabled={!value.trim() || disabled}
            aria-label="Kirim verifikasi presensi"
            className="h-full px-4 rounded-xl bg-red-700 hover:bg-red-800 active:bg-red-900 text-white font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-sm shadow-red-700/20 active:scale-95 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span className="hidden sm:inline">Proses</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Verifikasi</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 pt-0.5">
        <span>Arahkan barcode scanner atau tekan <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-[10px] font-mono font-semibold text-slate-700">Enter</kbd></span>
        <span className="text-slate-400 flex items-center gap-1">
          <CheckCircle className="w-3 h-3 text-emerald-600" />
          Auto-focus aktif
        </span>
      </div>
    </div>
  );
}
