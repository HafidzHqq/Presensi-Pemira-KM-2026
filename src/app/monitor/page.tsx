"use client";

import { useEffect, useState } from "react";
import { Clock, Users, Sparkles } from "lucide-react";
import { useAttendanceStats } from "@/hooks/useAttendanceStats";

export default function MonitorPage() {
  const {
    stats,
    session,
    isReconnecting,
    hasNewAttendee,
  } = useAttendanceStats({ intervalMs: 2500 });

  const [currentTime, setCurrentTime] = useState<string>("");

  // Skala angka menyesuaikan jumlah digit agar selalu pas di dalam cincin emas
  const digitCount = String(Math.max(stats.totalHadir, 0)).length;
  const numberScale =
    digitCount <= 1
      ? 1
      : digitCount === 2
      ? 0.8
      : digitCount === 3
      ? 0.6
      : digitCount === 4
      ? 0.45
      : 0.35;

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
    <div className="monitor-bg print:bg-none print:text-slate-900 fixed inset-0 z-40 h-full w-full text-amber-50 flex flex-col justify-between overflow-hidden select-none font-sans print:static print:h-auto print:overflow-visible">
      {/* HEADER: tinggi tetap, judul acara amber-200, indikator live berdenyut */}
      <header className="h-16 lg:h-20 xl:h-24 px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between gap-4 shrink-0 bg-gradient-to-b from-black/35 to-transparent print:hidden">
        <div className="flex items-center gap-3 lg:gap-4 min-w-0">
          <div className="w-10 h-10 lg:w-12 lg:h-12 xl:w-14 xl:h-14 rounded-2xl overflow-hidden bg-white/10 backdrop-blur-sm border border-amber-200/30 shadow-sm shrink-0 flex items-center justify-center">
            <img
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-serif font-bold tracking-tight text-amber-200 uppercase truncate drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
              Permira KM ITERA 2026
            </h1>
            <p className="text-sm lg:text-base xl:text-lg font-medium text-rose-100/70 truncate">
              {session?.title || "PEMILIHAN RAYA KM ITERA 2026"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 lg:gap-4 shrink-0">
          {/* Indikator Reconnecting jika Polling Gagal */}
          {isReconnecting && (
            <div className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/50 text-amber-100 text-xs lg:text-sm font-semibold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-300" />
              <span>Menyambungkan kembali...</span>
            </div>
          )}

          {/* Indikator Live (titik berdenyut) */}
          <div className="inline-flex items-center gap-2.5 px-3 py-1 lg:px-3.5 lg:py-1.5 rounded-full bg-red-500/20 border border-red-300/40 text-red-50 text-xs sm:text-sm lg:text-base font-bold tracking-wide backdrop-blur-sm">
            <span className="relative flex h-2.5 w-2.5 lg:h-3 lg:w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 lg:h-3 lg:w-3 bg-red-400" />
            </span>
            <span>LIVE</span>
          </div>

          {/* Digital Clock */}
          <div className="hidden sm:flex items-center gap-2 text-amber-100/90 font-mono font-bold text-base lg:text-xl xl:text-2xl tabular-nums">
            <Clock className="w-4 h-4 lg:w-5 lg:h-5 text-amber-300" />
            <span>{currentTime || "--:--:-- WIB"}</span>
          </div>
        </div>
      </header>

      {/* MAIN MONITOR: Angka Kehadiran Terpusat (ukuran mengikuti tinggi layar) */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center gap-[2.2vh] px-4 py-4 sm:px-6 lg:px-10 text-center overflow-hidden">
        {/* Cincin emas berisi angka raksasa, emblem peserta di tepi atasnya */}
        <div
          className="relative flex aspect-square w-[1.42em] shrink-0 items-center justify-center leading-none"
          style={{ fontSize: `clamp(5rem, min(38vh, 26vw), 20rem)` }}
        >
          {/* Cincin emas */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full border-[0.028em] border-amber-300/45 shadow-[0_0_0_0.05em_rgba(120,53,15,0.4),inset_0_0_0.5em_rgba(180,83,9,0.3),0_0_1em_rgba(180,83,9,0.45)]"
          />

          {/* Angka kehadiran */}
          <span
            className={`relative select-none bg-gradient-to-b from-amber-50 via-amber-200 to-amber-400 bg-clip-text font-sans font-extrabold tabular-nums leading-none tracking-tight text-transparent drop-shadow-[0_0_0.085em_rgba(251,191,36,0.5)] transition-transform duration-300 ${
              hasNewAttendee ? "scale-[1.03]" : "scale-100"
            }`}
            style={{ fontSize: `${numberScale}em` }}
          >
            {stats.totalHadir.toLocaleString("id-ID")}
          </span>

          {/* Emblem: garis emas mengapit ikon peserta, menempel di tepi atas cincin */}
          <div className="pointer-events-none absolute -left-[0.4em] -right-[0.4em] top-0 z-10 flex -translate-y-1/2 items-center justify-center gap-[0.1em]">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/80" />
            <Users
              className="h-[0.19em] w-[0.19em] shrink-0 text-amber-300 drop-shadow-[0_0_0.08em_rgba(251,191,36,0.75)]"
              strokeWidth={2.2}
            />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/80" />
          </div>
        </div>

        {/* Label berbingkai ornamen: Mahasiswa telah hadir */}
        <div className="relative inline-flex items-center justify-center gap-[0.55em] border-2 border-amber-300/70 bg-red-950/35 px-[1.1em] py-[0.4em] text-[clamp(1.05rem,3vh,2.75rem)] backdrop-blur-sm shadow-[0_0_0_4px_rgba(120,53,15,0.35),0_0_0_5px_rgba(251,191,36,0.30)]">
          <Sparkles className="h-[0.7em] w-[0.7em] shrink-0 text-amber-300" strokeWidth={2.5} />
          <span className="font-bold tracking-wide text-amber-50 drop-shadow-[0_2px_16px_rgba(0,0,0,0.5)]">
            Mahasiswa telah hadir
          </span>
          <Sparkles className="h-[0.7em] w-[0.7em] shrink-0 text-amber-300" strokeWidth={2.5} />
        </div>

        {/* Pembatas ornamen */}
        <div className="flex w-full max-w-[26rem] items-center justify-center gap-3 text-[clamp(0.9rem,1.8vh,1.5rem)]">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/70" />
          <span className="h-[0.45em] w-[0.45em] rotate-45 bg-amber-300/80" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/70" />
        </div>
      </main>
    </div>
  );
}
