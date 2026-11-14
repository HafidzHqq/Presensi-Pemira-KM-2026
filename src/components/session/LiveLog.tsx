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
    <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b-2 border-slate-900 flex items-center justify-between bg-stone-50">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-slate-900 stroke-[2.5]" />
          <h3 className="font-bold text-slate-900 text-sm">
            Live Log (10 Input Terakhir)
          </h3>
        </div>
        <span className="text-xs font-mono font-bold tabular-nums text-slate-900 bg-stone-200 border-2 border-slate-900 rounded px-2 py-0.5">
          Total: {attendances.length}
        </span>
      </div>

      {/* List */}
      <div className="min-h-[300px] max-h-[460px] overflow-y-auto px-4 divide-y-0">
        {recentAttendances.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <History className="w-8 h-8 text-slate-400 mb-2 stroke-[2]" />
            <p className="text-xs font-bold text-slate-700">
              Belum ada data presensi
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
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
                className={`border-b-2 border-slate-200 py-3 transition-colors flex items-center justify-between group ${
                  isHighlighted && item.id === activeHighlightId
                    ? "bg-amber-50"
                    : "hover:bg-stone-50"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex items-center justify-center w-6 h-6 bg-stone-100 border-2 border-slate-900 rounded text-xs font-bold text-slate-900 shrink-0">
                    {idx + 1}
                  </span>

                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {item.name}
                    </div>
                    <div className="text-sm font-medium text-slate-500 font-mono tabular-nums truncate">
                      {item.nim}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {timeFormatted}
                  </span>

                  {canDelete && onDeleteAttendance && (
                    <button
                      type="button"
                      data-no-autofocus
                      onClick={() => onDeleteAttendance(item)}
                      title="Batalkan presensi ini"
                      aria-label={`Batalkan presensi ${item.name}`}
                      className="p-1.5 text-slate-700 hover:text-red-600 hover:bg-red-50 border-2 border-slate-900 rounded-md shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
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
      <div className="p-3 bg-stone-50 border-t-2 border-slate-900 text-xs font-bold text-slate-700 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-green-600 stroke-[2.5]" />
          Sinkronisasi instan
        </span>
        <span className="text-slate-500 font-medium">Terbaru di atas</span>
      </div>
    </div>
  );
}
