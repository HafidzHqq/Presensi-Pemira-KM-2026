"use client";

import React from "react";
import Link from "next/link";
import { Plus, ScanLine } from "lucide-react";

export interface SessionItem {
  id: string;
  title: string;
  date: string;
  note?: string | null;
  status: "active" | "closed";
  total_attendance?: number;
}

export interface SessionBarProps {
  sessions: SessionItem[];
  currentSession: SessionItem | null;
  onSelectSession: (session: SessionItem) => void;
  onOpenNewSessionModal: () => void;
}

export function SessionBar({
  sessions,
  currentSession,
  onSelectSession,
  onOpenNewSessionModal,
}: SessionBarProps) {
  const hasActiveSession = Boolean(
    currentSession && currentSession.status === "active"
  );

  return (
    <section
      aria-label="Kontrol Sesi"
      className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8"
    >
      {/* Kiri: Judul Halaman & Dropdown Pemilih Sesi */}
      <div className="flex flex-col gap-1 min-w-0">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
          Dasbor Presensi
        </h1>
        <div className="flex flex-wrap items-center gap-2.5 mt-1">
          {sessions.length > 0 ? (
            <select
              value={currentSession?.id || ""}
              onChange={(e) => {
                const sel = sessions.find((s) => s.id === e.target.value);
                if (sel) onSelectSession(sel);
              }}
              className="h-12 px-3.5 bg-white hover:bg-stone-50 rounded-xl text-xl font-semibold tracking-tight text-stone-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer max-w-full sm:max-w-xs truncate transition-colors"
              aria-label="Pilih sesi presensi"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.status === "active" ? "Aktif" : "Ditutup"})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-medium text-stone-400">
              Belum ada sesi
            </span>
          )}

          {currentSession && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                currentSession.status === "active"
                  ? "bg-amber-100 text-amber-900"
                  : "bg-stone-100 text-stone-600"
              }`}
            >
              {currentSession.status === "active" ? "Aktif" : "Ditutup"}
            </span>
          )}

          <button
            type="button"
            onClick={onOpenNewSessionModal}
            className="h-11 px-4 rounded-xl bg-white hover:bg-stone-50 text-stone-700 font-medium text-sm shadow-sm hover:shadow transition-all inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2]" />
            <span>Sesi Baru</span>
          </button>
        </div>

        {!hasActiveSession && (
          <p className="text-xs font-medium text-red-900 mt-1">
            Belum ada sesi aktif. Buat sesi baru untuk mulai scan.
          </p>
        )}
      </div>

      {/* Kanan: Tombol Utama Buka Workstation */}
      <div className="shrink-0 w-full md:w-auto">
        {hasActiveSession && currentSession ? (
          <Link href={`/session/${currentSession.id}`} className="block w-full md:w-auto">
            <button
              type="button"
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-red-900 hover:bg-red-950 text-white shadow-md rounded-xl px-8 py-3.5 text-base font-semibold transition-all cursor-pointer"
            >
              <ScanLine className="w-5 h-5 stroke-[2]" />
              <span>Buka Workstation</span>
            </button>
          </Link>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-stone-200 text-stone-400 rounded-xl px-8 py-3.5 text-base font-semibold transition-all cursor-not-allowed"
          >
            <ScanLine className="w-5 h-5 stroke-[2]" />
            <span>Buka Workstation</span>
          </button>
        )}
      </div>
    </section>
  );
}
