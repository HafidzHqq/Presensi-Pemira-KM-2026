"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Send, Loader2, Keyboard, CheckCircle } from "lucide-react";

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
  placeholder = "Ketik NIM mahasiswa...",
}: ScannerInputProps) {
  const [value, setValue] = useState("");
  const queueRef = useRef<string[]>([]);
  const inFlightRef = useRef(false);
  const [queueCount, setQueueCount] = useState(0);

  const runSubmission = useCallback(
    (targetNim: string) => {
      inFlightRef.current = true;
      void onSubmit(targetNim).finally(() => {
        inFlightRef.current = false;
        if (!disabled) {
          requestAnimationFrame(() => inputRef.current?.focus());
        }
        if (queueRef.current.length > 0 && !disabled) {
          const nextNim = queueRef.current.shift()!;
          setQueueCount(queueRef.current.length);
          runSubmission(nextNim);
        }
      });
    },
    [onSubmit, disabled, inputRef]
  );

  // Drain queue when active request completes
  useEffect(() => {
    if (!isSubmitting && !inFlightRef.current && queueRef.current.length > 0 && !disabled) {
      const nextNim = queueRef.current.shift()!;
      setQueueCount(queueRef.current.length);
      runSubmission(nextNim);
    }
  }, [isSubmitting, disabled, runSubmission]);

  const handleProcessSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;

    setValue("");

    if (isSubmitting || inFlightRef.current) {
      // Queue input to prevent losing data during in-flight request
      queueRef.current.push(trimmed);
      setQueueCount(queueRef.current.length);
    } else {
      runSubmission(trimmed);
    }

    requestAnimationFrame(() => {
      if (!disabled) inputRef.current?.focus();
    });
  }, [value, disabled, isSubmitting, runSubmission, inputRef]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleProcessSubmit();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-bold text-slate-900 px-1">
        <label htmlFor="scanner-nim-input" className="flex items-center gap-1.5 uppercase tracking-wider text-slate-900">
          <Keyboard className="w-4 h-4 text-red-600" />
          <span>Nomor Induk Mahasiswa (NIM)</span>
        </label>
        <div className="flex items-center gap-2">
          {queueCount > 0 && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-400 text-slate-900 border-2 border-slate-900 animate-pulse">
              Antrean: {queueCount}
            </span>
          )}
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-900 bg-green-400 px-2.5 py-0.5 rounded-md border-2 border-slate-900">
            <span className="w-2 h-2 rounded-full bg-slate-900 animate-pulse" />
            Siap Menerima Input
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          id="scanner-nim-input"
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={onBlur}
          placeholder={disabled ? "Sesi ditutup - tidak dapat mencatat presensi" : placeholder}
          disabled={disabled}
          autoComplete="off"
          spellCheck={false}
          className={`flex-1 w-full bg-stone-50 border-2 border-slate-900 rounded-md px-4 py-4 text-2xl font-bold text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_4px_4px_0px_0px_rgba(15,23,42,1)] focus:bg-white transition-all tabular-nums ${
            disabled ? "opacity-50 cursor-not-allowed bg-stone-100" : ""
          }`}
        />

        <button
          type="button"
          onClick={handleProcessSubmit}
          disabled={!value.trim() || disabled}
          aria-label="Kirim verifikasi presensi"
          className="bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-4 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none shrink-0"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-slate-900" />
              <span>Proses</span>
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              <span>Verifikasi</span>
            </>
          )}
        </button>
      </div>

      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 px-1 pt-1">
        <span>
          Ketik NIM lalu tekan{" "}
          <kbd className="px-2 py-0.5 bg-stone-100 border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] rounded text-xs font-mono font-bold text-slate-900">
            Enter
          </kbd>
        </span>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border-2 border-green-600 bg-green-100 text-green-700 text-xs font-bold">
          <CheckCircle className="w-3.5 h-3.5 text-green-700 stroke-[2.5]" />
          Auto-focus aktif
        </span>
      </div>
    </div>
  );
}
