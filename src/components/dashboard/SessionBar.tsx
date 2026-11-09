"use client";

import React from "react";
import Link from "next/link";
import { Plus, UserCheck, Lock, Unlock, Trash2 } from "lucide-react";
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
  const hasActiveSession = Boolean(
    currentSession && currentSession.status === "active"
  );

  return (
    <section
      aria-label="Kontrol Sesi"
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      {/* Kiri: Selector sesi (judul utama) + status badge + Sesi Baru */}
      <div className="flex flex-col gap-1 min-w-0 flex-1">
        <span className="text-xs text-slate-500 font-medium">Sesi aktif</span>
        <div className="flex flex-wrap items-center gap-2.5">
          {sessions.length > 0 ? (
            <select
              value={currentSession?.id || ""}
              onChange={(e) => {
                const sel = sessions.find((s) => s.id === e.target.value);
                if (sel) onSelectSession(sel);
              }}
              className="min-h-[40px] px-3 py-1.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl text-base sm:text-xl font-bold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700/40 shadow-xs cursor-pointer max-w-full sm:max-w-md truncate"
              aria-label="Pilih sesi aktif"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.status === "active" ? "Aktif" : "Ditutup"})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-base sm:text-xl font-bold text-slate-400">
              Belum ada sesi
            </span>
          )}

          {currentSession && (
            <Badge
              variant={currentSession.status === "active" ? "success" : "default"}
              size="sm"
            >
              {currentSession.status === "active" ? "Aktif" : "Ditutup"}
            </Badge>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenNewSessionModal}
            className="gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-slate-600" />
            <span>Sesi Baru</span>
          </Button>

          {currentSession && onCloseSession && currentSession.status === "active" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sessionActionPending}
              onClick={() => onCloseSession(currentSession)}
              className="gap-1.5 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Lock className="w-3.5 h-3.5 text-slate-600" />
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
              className="gap-1.5 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Unlock className="w-3.5 h-3.5 text-slate-600" />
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
              className="gap-1.5 shrink-0 text-red-700 border-red-200 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus</span>
            </Button>
          )}
        </div>

        {!hasActiveSession && (
          <p className="text-xs text-amber-600 mt-1">
            Belum ada sesi aktif. Buat sesi baru untuk mulai mencatat presensi.
          </p>
        )}
      </div>

      {/* Kanan: Tombol solid merah Buka Workstation */}
      <div className="shrink-0 w-full sm:w-auto">
        {hasActiveSession && currentSession ? (
          <Link href={`/session/${currentSession.id}`} className="block w-full sm:w-auto">
            <Button
              variant="primary"
              className="w-full sm:w-auto h-11 px-5 text-sm font-bold gap-2"
            >
              <UserCheck className="w-5 h-5" />
              <span>Buka Workstation</span>
            </Button>
          </Link>
        ) : (
          <Button
            variant="primary"
            disabled
            aria-disabled="true"
            className="w-full sm:w-auto h-11 px-5 text-sm font-bold gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserCheck className="w-5 h-5" />
            <span>Buka Workstation</span>
          </Button>
        )}
      </div>
    </section>
  );
}
