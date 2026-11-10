"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Plus, ScanLine, Lock, Unlock, Trash2, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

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
        <div className="flex flex-wrap items-center gap-2.5 mt-1">
          {sessions.length > 0 ? (
            <div ref={dropdownRef} className="relative min-w-[240px] max-w-full sm:max-w-xs">
              <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="w-full bg-white/65 hover:bg-white/80 backdrop-blur-sm border border-white/70 rounded-xl px-4 py-2.5 text-left text-base font-medium flex justify-between items-center focus:outline-none focus:ring-2 focus:ring-red-900/15 transition-all shadow-sm text-slate-900"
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
                  className={`text-slate-500 shrink-0 ml-2 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div
                  role="listbox"
                  className="absolute z-50 mt-1 w-full bg-white/90 backdrop-blur-md border border-white/70 rounded-xl shadow-lg overflow-hidden py-1 max-h-60 overflow-y-auto"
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
                        className={`px-4 py-2.5 text-base cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-white/70 font-semibold text-stone-900"
                            : "font-medium text-stone-700 hover:bg-white/50"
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
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                currentSession.status === "active"
                  ? "bg-amber-400/25 border-amber-500/40 text-amber-900"
                  : "bg-white/55 border-white/70 text-stone-600"
              }`}
            >
              {currentSession.status === "active" ? "Aktif" : "Ditutup"}
            </span>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenNewSessionModal}
            className="gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2]" />
            <span>Sesi Baru</span>
          </Button>

          {currentSession && onCloseSession && currentSession.status === "active" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sessionActionPending}
              onClick={() => onCloseSession(currentSession)}
              className="gap-1.5 shrink-0 text-stone-700 hover:bg-white/60 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Lock className="w-3.5 h-3.5 text-stone-600" />
              <span>Tutup Sesi</span>
            </Button>
          )}

          {currentSession && onReopenSession && currentSession.status === "closed" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sessionActionPending}
              onClick={() => onReopenSession(currentSession)}
              className="gap-1.5 shrink-0 text-stone-700 hover:bg-white/60 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Unlock className="w-3.5 h-3.5 text-stone-600" />
              <span>Buka Kembali</span>
            </Button>
          )}

          {currentSession && onDeleteSession && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sessionActionPending}
              onClick={() => onDeleteSession(currentSession)}
              className="gap-1.5 shrink-0 text-red-700 border-red-300/60 hover:bg-red-50/70 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus</span>
            </Button>
          )}
        </div>

        {!hasActiveSession && (
          <p className="text-xs font-medium text-amber-800 mt-1">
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
