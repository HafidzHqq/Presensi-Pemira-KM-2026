"use client";

import React from "react";
import Link from "next/link";
import { Plus, FileSpreadsheet } from "lucide-react";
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

export interface SessionControlProps {
  sessions: SessionItem[];
  currentSession: SessionItem | null;
  onSelectSession: (session: SessionItem) => void;
  onOpenNewSessionModal: () => void;
}

export function SessionControl({
  sessions,
  currentSession,
  onSelectSession,
  onOpenNewSessionModal,
}: SessionControlProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {sessions.length > 0 && (
        <select
          value={currentSession?.id || ""}
          onChange={(e) => {
            const sel = sessions.find((s) => s.id === e.target.value);
            if (sel) onSelectSession(sel);
          }}
          className="min-h-[40px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700/40 shadow-xs cursor-pointer"
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} ({s.status === "active" ? "Aktif" : "Ditutup"})
            </option>
          ))}
        </select>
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
        variant="secondary"
        size="sm"
        onClick={onOpenNewSessionModal}
        className="gap-1.5"
      >
        <Plus className="w-3.5 h-3.5 text-slate-700" />
        <span>Sesi Baru</span>
      </Button>

      {currentSession && (
        <Link href={`/session/${currentSession.id}/report`}>
          <Button variant="ghost" size="sm" className="gap-1.5 text-slate-600">
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Laporan</span>
          </Button>
        </Link>
      )}
    </div>
  );
}
