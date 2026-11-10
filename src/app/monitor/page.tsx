"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useAttendanceStats } from "@/hooks/useAttendanceStats";

export default function MonitorPage() {
  const {
    stats,
    session,
    isReconnecting,
    hasNewAttendee,
  } = useAttendanceStats({ intervalMs: 2500 });

  const [currentTime, setCurrentTime] = useState<string>("");

  // Live Digital Clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }) + " WIB"
      );
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="monitor-bg print:bg-none print:text-slate-900 min-h-screen text-amber-50 flex flex-col justify-between overflow-hidden select-none font-sans">
      {/* HEADER: (h-20 lg:h-24), judul acara amber-200, indikator live berdenyut */}
      <header className="h-20 lg:h-24 px-6 sm:px-8 lg:px-12 flex items-center justify-between border-b border-amber-200/25 shrink-0 print:hidden">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-11 h-11 lg:w-14 lg:h-14 rounded-2xl overflow-hidden bg-white/10 backdrop-blur-sm border border-amber-200/30 shadow-sm shrink-0 flex items-center justify-center">
            <img
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl lg:text-4xl font-serif font-bold tracking-tight text-amber-200 uppercase truncate drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
              Permira KM ITERA 2026
            </h1>
            <p className="text-base lg:text-lg font-medium text-rose-100/70 truncate">
              {session?.title || "PEMILIHAN RAYA KM ITERA 2026"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {/* Indikator Reconnecting jika Polling Gagal */}
          {isReconnecting && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/50 text-amber-100 text-xs lg:text-sm font-semibold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-300" />
              <span>Menyambungkan kembali...</span>
            </div>
          )}

          {/* Indikator Live (titik berdenyut) */}
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-red-500/20 border border-red-300/40 text-red-50 text-sm lg:text-base font-bold tracking-wide backdrop-blur-sm">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-400" />
            </span>
            <span>LIVE</span>
          </div>

          {/* Digital Clock */}
          <div className="hidden sm:flex items-center gap-2 text-amber-100/90 font-mono font-bold text-xl lg:text-2xl tabular-nums">
            <Clock className="w-5 h-5 text-amber-300" />
            <span>{currentTime || "--:--:-- WIB"}</span>
          </div>
        </div>
      </header>

      {/* MAIN MONITOR: Angka Kehadiran Terpusat */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 lg:p-12 text-center overflow-hidden">
        <div className="flex flex-col items-center justify-center space-y-6">
          <div className="inline-flex items-center gap-2.5 text-amber-100/70 text-xl lg:text-2xl font-bold uppercase tracking-wider">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
            <span>Jumlah Kehadiran</span>
          </div>

          {/* Angka Kehadiran Raksasa */}
          <div className="flex flex-col items-center">
            <div
              className={`text-8xl sm:text-9xl md:text-[12rem] lg:text-[15rem] xl:text-[18rem] font-sans font-extrabold text-amber-50 tabular-nums leading-none tracking-tight drop-shadow-[0_4px_28px_rgba(0,0,0,0.55)] transition-transform duration-300 select-none ${
                hasNewAttendee ? "scale-[1.03]" : "scale-100"
              }`}
            >
              {stats.totalHadir.toLocaleString("id-ID")}
            </div>

            {/* Label: Mahasiswa telah hadir di lokasi */}
            <div className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-semibold text-rose-50/85 tracking-tight mt-4 drop-shadow-[0_2px_16px_rgba(0,0,0,0.5)]">
              Mahasiswa telah hadir
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
