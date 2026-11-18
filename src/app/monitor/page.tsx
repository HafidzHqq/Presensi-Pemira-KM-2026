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

  // Skala angka menyesuaikan jumlah digit + pemisah ribuan agar selalu pas di cincin emas
  const countText = stats.totalHadir.toLocaleString("id-ID");
  const totalText = stats.totalDpt.toLocaleString("id-ID");
  const countUnits = Array.from(countText).reduce(
    (total, char) => total + (/[0-9]/.test(char) ? 1 : 0.32),
    0
  );
  // Angka total dirender lebih kecil (0.42em), jadi ikut dihitung dengan bobot tsb.
  const totalUnits =
    Array.from(`/ ${totalText}`).reduce(
      (total, char) => total + (/[0-9]/.test(char) ? 1 : 0.32),
      0
    ) * 0.42;
  const widthUnits = countUnits + totalUnits + 0.1;
  const numberScale = Math.min(1, 1.24 / (0.52 * widthUnits));

  // Persentase partisipasi (dihitung server, sudah dibulatkan 1 desimal)
  const percentValue = Math.max(0, Math.min(100, stats.persentase || 0));
  const percentText =
    percentValue.toLocaleString("id-ID", { maximumFractionDigits: 1 }) + "%";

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
      <header className="relative h-16 lg:h-20 xl:h-24 px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between gap-4 sm:gap-6 lg:gap-8 shrink-0 bg-gradient-to-b from-black/40 via-black/15 to-transparent print:hidden">
        {/* Garis pemisah emas di dasar header */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-300/40 to-transparent"
        />

        <div className="flex items-center gap-3 lg:gap-4 min-w-0">
          <div className="w-10 h-10 lg:w-12 lg:h-12 xl:w-14 xl:h-14 rounded-xl overflow-hidden bg-white/10 ring-1 ring-inset ring-amber-200/40 shadow-[0_2px_12px_rgba(0,0,0,0.35)] shrink-0">
            <img
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex flex-col justify-center gap-0.5 lg:gap-1">
            <h1 className="text-lg sm:text-2xl lg:text-3xl xl:text-4xl font-serif font-bold uppercase leading-none tracking-[0.02em] text-amber-200 truncate drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
              Pemira KM ITERA 2026
            </h1>
            <p className="text-[0.7rem] sm:text-sm lg:text-base xl:text-lg font-medium uppercase leading-none tracking-[0.14em] text-amber-100/60 truncate">
              {session?.title || "Pemilihan Raya KM ITERA 2026"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 lg:gap-5 shrink-0">
          {/* Indikator Reconnecting jika Polling Gagal */}
          {isReconnecting && (
            <div className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/50 text-amber-100 text-xs lg:text-sm font-semibold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-300" />
              <span>Menyambungkan kembali...</span>
            </div>
          )}

          {/* Indikator Live (titik berdenyut) */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 lg:px-3.5 lg:py-2 rounded-full bg-red-500/15 ring-1 ring-inset ring-red-300/40 text-red-50 text-[0.7rem] sm:text-sm lg:text-base font-bold uppercase leading-none tracking-[0.12em] backdrop-blur-sm">
            <span className="relative flex h-2 w-2 lg:h-2.5 lg:w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 lg:h-2.5 lg:w-2.5 bg-red-400" />
            </span>
            <span>Live</span>
          </div>

          {/* Pemisah vertikal */}
          <span aria-hidden className="hidden sm:block h-6 lg:h-8 w-px bg-amber-200/25" />

          {/* Digital Clock */}
          <div className="hidden sm:flex items-center gap-2 text-amber-100/90 font-mono font-bold text-base lg:text-xl xl:text-2xl tabular-nums leading-none">
            <Clock className="w-4 h-4 lg:w-5 lg:h-5 text-amber-300/80 shrink-0" />
            <span>{currentTime || "--:--:-- WIB"}</span>
          </div>
        </div>
      </header>

      {/* MAIN MONITOR: Angka Kehadiran Terpusat (ukuran mengikuti tinggi layar) */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center gap-[1.1vh] px-4 pt-4 pb-6 sm:px-6 lg:px-10 text-center overflow-hidden">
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
            className={`relative flex select-none items-baseline justify-center font-sans font-extrabold tabular-nums leading-none tracking-tight transition-transform duration-300 ${
              hasNewAttendee ? "scale-[1.03]" : "scale-100"
            }`}
            style={{ fontSize: `${numberScale}em` }}
          >
            <span className="bg-gradient-to-b from-amber-50 via-amber-200 to-amber-400 bg-clip-text text-transparent drop-shadow-[0_0_0.085em_rgba(251,191,36,0.5)]">
              {countText}
            </span>
            <span
              className="ml-[0.1em] bg-gradient-to-b from-amber-200/85 via-amber-400/75 to-amber-600/70 bg-clip-text font-bold text-transparent drop-shadow-[0_0_0.06em_rgba(251,191,36,0.35)]"
              style={{ fontSize: "0.42em" }}
            >
              / {totalText}
            </span>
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

        {/* Label: Mahasiswa telah hadir — gaya pita garis emas */}
        <div className="relative mt-[1.8vh] flex w-full max-w-[min(90vw,40rem)] items-center justify-center gap-[1.1em] text-[clamp(0.9rem,2.4vh,2.1rem)] leading-none">
          <span
            aria-hidden
            className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-300/40 to-amber-300/80"
          />
          <div className="flex shrink-0 items-center gap-[0.62em] whitespace-nowrap">
            <Sparkles
              className="h-[0.6em] w-[0.6em] shrink-0 text-amber-300/75"
              strokeWidth={2.4}
            />
            <span className="font-semibold uppercase tracking-[0.26em] text-amber-100/95 drop-shadow-[0_2px_14px_rgba(0,0,0,0.5)]">
              Mahasiswa telah hadir
            </span>
            <Sparkles
              className="h-[0.6em] w-[0.6em] shrink-0 text-amber-300/75"
              strokeWidth={2.4}
            />
          </div>
          <span
            aria-hidden
            className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-300/40 to-amber-300/80"
          />
        </div>

        {/* Persentase partisipasi: di bawah pita label */}
        <div className="mt-[2.6vh] flex flex-col items-center gap-[0.9vh] text-[clamp(1rem,2.4vh,2rem)]">
          <div className="flex items-baseline gap-[0.5em] font-bold tabular-nums leading-none tracking-[0.02em]">
            <span className="bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_0_0.6em_rgba(251,191,36,0.4)]">
              {percentText}
            </span>
            <span className="text-[0.46em] font-semibold uppercase tracking-[0.3em] text-amber-200/50">
              partisipasi
            </span>
          </div>
          <div className="h-[0.28em] w-[min(42vw,19rem)] overflow-hidden rounded-full bg-amber-200/10 shadow-[0_0_0_1px_rgba(251,191,36,0.16)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500/80 via-amber-300 to-amber-100 transition-[width] duration-700 ease-out"
              style={{ width: `${percentValue}%` }}
            />
          </div>
        </div>

        {/* Pembatas ornamen */}
        <div className="mt-[1.6vh] flex w-full max-w-[22rem] items-center justify-center gap-3 text-[clamp(0.9rem,1.8vh,1.5rem)]">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/70" />
          <span className="h-[0.45em] w-[0.45em] rotate-45 bg-amber-300/80" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/70" />
        </div>
      </main>
    </div>
  );
}
