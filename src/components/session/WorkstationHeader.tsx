"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Radio,
  Clock,
  Volume2,
  VolumeX,
  RefreshCw,
  FileSpreadsheet,
  UserPlus,
} from "lucide-react";
import { Session } from "@/types";

export interface WorkstationHeaderProps {
  session: Session;
  isClosed: boolean;
  muted: boolean;
  onToggleMute: () => void;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenManualRegister: () => void;
}

export function WorkstationHeader({
  session,
  isClosed,
  muted,
  onToggleMute,
  refreshing,
  onRefresh,
  onOpenManualRegister,
}: WorkstationHeaderProps) {
  return (
    <header className="bg-white border-b-2 border-slate-900 sticky top-0 z-30 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 -ml-2 text-slate-900 hover:bg-stone-100 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer"
            title="Kembali ke Manajemen Sesi"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-2.5 w-2.5 relative">
                {!isClosed ? (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </>
                ) : (
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-slate-400"></span>
                )}
              </span>
              <h1 className="text-base sm:text-lg font-serif font-bold text-stone-900 tracking-tight flex items-center gap-2">
                {session.title}
              </h1>
              <span
                className={
                  isClosed
                    ? "bg-stone-200 text-slate-700 border-2 border-slate-900 font-bold px-2 py-0.5 rounded-md text-xs"
                    : "bg-green-400 text-slate-900 border-2 border-slate-900 font-bold px-2 py-0.5 rounded-md text-xs"
                }
              >
                {isClosed ? "Ditutup" : "Aktif"}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-stone-600 font-bold mt-0.5">
              <span className="flex items-center gap-1 font-mono tabular-nums">
                <Radio className="w-3.5 h-3.5 text-red-600 stroke-[2.5]" />
                Workstation ID: {session.id.slice(0, 8)}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {session.date}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Audio Mute Toggle */}
          <button
            onClick={onToggleMute}
            className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-3 py-1.5 transition-all text-sm flex items-center gap-2 cursor-pointer"
            title={muted ? "Nyalakan Suara Feedback" : "Bisukan Suara Feedback"}
          >
            {muted ? (
              <>
                <VolumeX className="w-4 h-4 text-amber-600 stroke-[2.5]" />
                <span className="hidden sm:inline">Suara: Bisu</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-emerald-600 stroke-[2.5]" />
                <span className="hidden sm:inline">Suara: Aktif</span>
              </>
            )}
          </button>

          {/* Refresh Data */}
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-3 py-1.5 transition-all text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
            title="Sinkronisasi Ulang Data"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-red-600" : ""}`} />
            <span className="hidden sm:inline">Sinkron</span>
          </button>

          {/* View Full Report */}
          <Link href={`/session/${session.id}/report`}>
            <button
              type="button"
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-3 py-1.5 transition-all text-sm flex items-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-slate-700" />
              <span className="hidden sm:inline">Laporan Sesi</span>
            </button>
          </Link>

          {/* Quick Register Student Modal trigger */}
          {!isClosed && (
            <button
              type="button"
              onClick={onOpenManualRegister}
              className="bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-4 py-1.5 transition-all text-sm flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Daftar Manual</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
