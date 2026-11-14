"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Plus, ScanLine, Lock, Unlock, Trash2, ChevronDown } from "lucide-react";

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
  /** Tutup sesi (status -> closed). Endpoint: PUT /api/sessions/[id] */
  onCloseSession?: (session: SessionItem) => void;
  /** Buka kembali sesi yang sudah ditutup. */
  onReopenSession?: (session: SessionItem) => void;
  /** Hapus sesi beserta presensinya. Endpoint: DELETE /api/sessions/[id] */
  onDeleteSession?: (session: SessionItem) => void;
  /** Menonaktifkan tombol saat proses tutup/buka/hapus berjalan. */
  sessionActionPending?: boolean;
}

export function SessionBar({
  sessions,
  currentSession,
  onSelectSession,
  onOpenNewSessionModal,
  onCloseSession,
  onReopenSession,
  onDeleteSession,
  sessionActionPending = false,
}: SessionBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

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
        <div className="flex flex-wrap items-center gap-3 mt-1">
          {sessions.length > 0 ? (
            <div ref={dropdownRef} className="relative min-w-[240px] max-w-full sm:max-w-xs">
              <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="w-full bg-white hover:bg-stone-50 border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-md px-4 py-2 text-left text-sm font-bold flex justify-between items-center focus:outline-none transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none text-slate-900 cursor-pointer"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
              >
                <span className="truncate">
                  {currentSession
                    ? `${currentSession.title} (${currentSession.status === "active" ? "Aktif" : "Ditutup"})`
                    : "Pilih sesi..."}
                </span>
                <ChevronDown
                  size={18}
                  className={`text-slate-900 shrink-0 ml-2 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div
                  role="listbox"
                  className="absolute z-50 mt-1 w-full bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-md overflow-hidden py-1 max-h-60 overflow-y-auto"
                >
                  {sessions.map((s) => {
                    const isSelected = currentSession?.id === s.id;
                    return (
                      <div
                        key={s.id}
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSelectSession(s);
                          setIsOpen(false);
                        }}
                        className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-amber-400 font-bold text-slate-900"
                            : "font-semibold text-slate-700 hover:bg-stone-100"
                        }`}
                      >
                        <span className="truncate block">
                          {s.title} ({s.status === "active" ? "Aktif" : "Ditutup"})
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <span className="text-sm font-medium text-stone-400">
              Belum ada sesi
            </span>
          )}

          {currentSession && (
            <span
              className={`rounded-md px-3 py-1.5 text-xs font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] ${
                currentSession.status === "active"
                  ? "bg-amber-400 text-slate-900"
                  : "bg-stone-200 text-slate-700"
              }`}
            >
              {currentSession.status === "active" ? "Aktif" : "Ditutup"}
            </span>
          )}

          <button
            type="button"
            onClick={onOpenNewSessionModal}
            className="inline-flex items-center gap-2 shrink-0 bg-white hover:bg-stone-100 border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-md px-4 py-2 text-sm font-bold text-slate-900 transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Sesi Baru</span>
          </button>

          {currentSession && onCloseSession && currentSession.status === "active" && (
            <button
              type="button"
              disabled={sessionActionPending}
              onClick={() => onCloseSession(currentSession)}
              className="inline-flex items-center gap-2 shrink-0 bg-white hover:bg-stone-100 border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-md px-4 py-2 text-sm font-bold text-slate-900 transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-slate-900 stroke-[2.5]" />
              <span>Tutup Sesi</span>
            </button>
          )}

          {currentSession && onReopenSession && currentSession.status === "closed" && (
            <button
              type="button"
              disabled={sessionActionPending}
              onClick={() => onReopenSession(currentSession)}
              className="inline-flex items-center gap-2 shrink-0 bg-white hover:bg-stone-100 border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-md px-4 py-2 text-sm font-bold text-slate-900 transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5 text-slate-900 stroke-[2.5]" />
              <span>Buka Kembali</span>
            </button>
          )}

          {currentSession && onDeleteSession && (
            <button
              type="button"
              disabled={sessionActionPending}
              onClick={() => onDeleteSession(currentSession)}
              className="inline-flex items-center gap-2 shrink-0 bg-white hover:bg-red-50 border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-md px-4 py-2 text-sm font-bold text-red-600 transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Hapus</span>
            </button>
          )}
        </div>

        {!hasActiveSession && (
          <p className="text-xs font-semibold text-amber-800 mt-1">
            Belum ada sesi aktif. Buat sesi baru untuk mulai mencatat presensi.
          </p>
        )}
      </div>

      {/* Kanan: Tombol Utama Buka Workstation */}
      <div className="shrink-0 w-full md:w-auto">
        {hasActiveSession && currentSession ? (
          <Link href={`/session/${currentSession.id}`} className="block w-full md:w-auto">
            <button
              type="button"
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-md px-8 py-3.5 transition-all duration-200 hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none cursor-pointer"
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
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-stone-200 text-stone-500 font-bold border-2 border-stone-400 rounded-md px-8 py-3.5 transition-all cursor-not-allowed"
          >
            <ScanLine className="w-5 h-5 stroke-[2]" />
            <span>Buka Workstation</span>
          </button>
        )}
      </div>
    </section>
  );
}
