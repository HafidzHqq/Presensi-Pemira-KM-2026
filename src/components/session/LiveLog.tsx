"use client";

import React, { useEffect, useState } from "react";
import { History, Trash2, Clock, CheckCircle2 } from "lucide-react";
import { Attendance } from "@/types";

interface LiveLogProps {
  attendances: Attendance[];
  onDeleteAttendance?: (attendance: Attendance) => void;
  canDelete?: boolean;
  highlightedId?: string | null;
}

export function LiveLog({
  attendances,
  onDeleteAttendance,
  canDelete = false,
  highlightedId = null,
}: LiveLogProps) {
  // Only 10 most recent entries, latest on top
  const recentAttendances = attendances.slice(0, 10);
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(highlightedId);

  useEffect(() => {
    if (highlightedId) {
      setActiveHighlightId(highlightedId);
      const timer = setTimeout(() => {
        setActiveHighlightId(null);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [highlightedId]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-red-700" />
          <h3 className="font-semibold text-slate-900 text-sm">
            Live Log (10 Input Terakhir)
          </h3>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          Total: {attendances.length}
        </span>
      </div>

      {/* List */}
      <div className="divide-y divide-slate-100 min-h-[300px] max-h-[460px] overflow-y-auto p-2">
        {recentAttendances.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <History className="w-8 h-8 text-slate-300 mb-2" />
            <p className="text-xs font-semibold text-slate-600">
              Belum ada data presensi
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Ketik NIM di sebelah kiri untuk mencatat presensi
            </p>
          </div>
        ) : (
          recentAttendances.map((item, idx) => {
            const isHighlighted = item.id === activeHighlightId || (idx === 0 && !activeHighlightId);
            const timeFormatted = item.scanned_at
              ? item.scanned_at.length >= 19
                ? item.scanned_at.slice(11, 19)
                : item.scanned_at.slice(11, 16)
              : "-";

            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl transition-all duration-300 flex items-center justify-between group ${
                  isHighlighted && item.id === activeHighlightId
                    ? "bg-red-50/90 border border-red-200 shadow-xs"
                    : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                      idx === 0
                        ? "bg-red-100 text-red-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {idx + 1}
                  </span>

                  <div className="min-w-0">
                    <div className="text-base font-medium text-slate-900 truncate">
                      {item.name}
                    </div>
                    <div className="text-sm font-mono text-stone-500 tabular-nums truncate">
                      {item.nim}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className="text-sm font-mono text-stone-400 tabular-nums flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-stone-400" />
                    {timeFormatted}
                  </span>

                  {canDelete && onDeleteAttendance && (
                    <button
                      type="button"
                      data-no-autofocus
                      onClick={() => onDeleteAttendance(item)}
                      title="Batalkan presensi ini"
                      aria-label={`Batalkan presensi ${item.name}`}
                      className="p-1 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Info */}
      <div className="p-3 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
        <span className="flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          Sinkronisasi instan
        </span>
        <span className="text-slate-400">Terbaru di atas</span>
      </div>
    </div>
  );
}
