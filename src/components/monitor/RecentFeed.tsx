"use client";

import { RecentAttendee } from "@/types";

interface RecentFeedProps {
  attendees: RecentAttendee[];
}

export default function RecentFeed({ attendees }: RecentFeedProps) {
  const topFive = attendees.slice(0, 5);

  return (
    <div className="bg-white border border-slate-200/80 rounded-3xl p-6 lg:p-8 shadow-xs flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900 uppercase">
          Presensi Terbaru
        </h2>
        <span className="text-base lg:text-lg font-medium text-slate-500 font-mono">
          5 Terakhir
        </span>
      </div>

      <div className="space-y-3">
        {topFive.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xl font-medium">
            Menunggu presensi pertama...
          </div>
        ) : (
          topFive.map((att, idx) => (
            <div
              key={att.id || `${att.nim}-${att.scanned_at}`}
              className="p-3.5 lg:p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-4 animate-slide-in transition-all"
              style={{ animationDelay: `${idx * 40}ms` }}
            >
              <div className="min-w-0 flex-1">
                <div className="text-xl lg:text-2xl font-bold text-slate-900 truncate leading-snug">
                  {att.name}
                </div>
                <div className="text-base lg:text-lg text-slate-500 font-mono tabular-nums truncate mt-0.5">
                  <span className="text-red-700 font-semibold">{att.nim}</span>
                  {att.prodi && (
                    <>
                      <span className="mx-2 text-slate-300">•</span>
                      <span>{att.prodi}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-slate-700 font-mono tabular-nums font-semibold text-base lg:text-lg shadow-2xs">
                  {att.timeFormatted}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
