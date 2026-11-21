"use client";

import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import { Clock, Maximize2, Minimize2 } from "lucide-react";
import { useAttendanceStats } from "@/hooks/useAttendanceStats";

export default function MonitorPage() {
  const {
    stats,
    session,
    isReconnecting,
    hasNewAttendee,
  } = useAttendanceStats({ intervalMs: 2500 });

  const [currentTime, setCurrentTime] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  const countText = stats.totalHadir.toLocaleString("id-ID");
  const totalText = stats.totalDpt.toLocaleString("id-ID");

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

  // Auto-hide tombol fullscreen saat mouse tidak bergerak
  useEffect(() => {
    const handleActivity = () => {
      setShowControls(true);
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      inactivityTimerRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    };

    window.addEventListener("mousemove", handleActivity);
    window.addEventListener("keydown", handleActivity);
    window.addEventListener("touchstart", handleActivity);
    handleActivity();

    return () => {
      window.removeEventListener("mousemove", handleActivity);
      window.removeEventListener("keydown", handleActivity);
      window.removeEventListener("touchstart", handleActivity);
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  return (
    <div className="monitor-bg print:bg-none print:text-slate-900 fixed inset-0 z-40 h-full w-full text-amber-50 flex flex-col justify-between overflow-hidden select-none font-sans print:static print:h-auto print:overflow-visible">
      {/* HEADER: Terbuka & menyatu langsung dengan latar (tanpa blok/bar gelap) */}
      <header className="relative px-6 sm:px-10 lg:px-16 pt-6 sm:pt-8 lg:pt-10 flex items-center justify-between gap-6 shrink-0 print:hidden">
        {/* Identitas Acara */}
        <div className="flex items-center gap-3.5 lg:gap-4 min-w-0">
          <div className="w-11 h-11 lg:w-14 lg:h-14 rounded-2xl overflow-hidden bg-white/10 ring-1 ring-amber-200/35 shadow-[0_8px_24px_rgba(0,0,0,0.4)] shrink-0">
            <Image
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              width={56}
              height={56}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <div className="min-w-0 flex flex-col justify-center">
            <h1 className="text-lg sm:text-2xl lg:text-3xl font-serif font-bold tracking-wide text-amber-50 drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)] truncate">
              Pemira KM ITERA 2026
            </h1>
            <p className="text-[11px] sm:text-xs lg:text-sm font-medium uppercase tracking-[0.22em] text-amber-200/75 truncate mt-0.5 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
              {session?.title || "Pemilihan Raya KM ITERA 2026"}
            </p>
          </div>
        </div>

        {/* Status Live & Jam Digital dalam satu kapsul tipis yang elegan */}
        <div className="flex items-center gap-3 shrink-0">
          {isReconnecting && (
            <div className="hidden md:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-300/35 text-amber-100 text-xs font-medium animate-pulse backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-amber-300" />
              <span>Menyambungkan...</span>
            </div>
          )}

          <div className="inline-flex items-center gap-3.5 sm:gap-4 px-4 py-2 lg:px-5 lg:py-2.5 rounded-full bg-black/20 backdrop-blur-md ring-1 ring-amber-200/20 shadow-[0_8px_24px_rgba(0,0,0,0.25)]">
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-amber-100">
              <span className="relative flex h-2 w-2 lg:h-2.5 lg:w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 lg:h-2.5 lg:w-2.5 bg-emerald-400" />
              </span>
              <span>Live</span>
            </div>

            <span aria-hidden className="hidden sm:block h-4 w-px bg-amber-200/20" />

            <div className="hidden sm:flex items-center gap-2 text-amber-50/95 font-mono font-medium text-sm lg:text-base xl:text-lg tabular-nums tracking-wider">
              <Clock className="w-4 h-4 text-amber-300/80 shrink-0" />
              <span>{currentTime || "--:--:-- WIB"}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
            title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
            className={`p-2.5 rounded-full bg-black/20 hover:bg-black/35 text-amber-100/80 hover:text-amber-50 ring-1 ring-amber-200/20 backdrop-blur-md transition-all duration-500 cursor-pointer ${
              showControls
                ? "opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none"
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 lg:w-5 lg:h-5" />
            ) : (
              <Maximize2 className="w-4 h-4 lg:w-5 lg:h-5" />
            )}
          </button>
        </div>
      </header>

      {/* MAIN MONITOR: Tipografi murni menyatu di atas latar, tanpa kotak/card gelap */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center px-6 text-center overflow-hidden">
        {/* Eyebrow Label */}
        <div className="flex items-center justify-center gap-4 mb-2 sm:mb-3">
          <span
            aria-hidden
            className="w-8 sm:w-14 h-px bg-gradient-to-r from-transparent to-amber-300/50"
          />
          <span className="text-xs sm:text-sm lg:text-base font-medium uppercase tracking-[0.35em] text-amber-200/80 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            Presensi Kehadiran
          </span>
          <span
            aria-hidden
            className="w-8 sm:w-14 h-px bg-gradient-to-l from-transparent to-amber-300/50"
          />
        </div>

        {/* Angka Kehadiran Raksasa (Monumental & Terpusat) */}
        <div
          className={`relative select-none font-sans font-extrabold tabular-nums leading-[0.92] tracking-tight transition-transform duration-500 ease-out my-1 sm:my-2 ${
            hasNewAttendee ? "scale-[1.04]" : "scale-100"
          }`}
          style={{ fontSize: "clamp(6rem, min(26vh, 22vw), 16.5rem)" }}
        >
          <span className="bg-gradient-to-b from-white via-amber-50 to-amber-200 bg-clip-text text-transparent drop-shadow-[0_10px_36px_rgba(0,0,0,0.55)]">
            {countText}
          </span>
        </div>

        {/* Label Utama */}
        <p className="mt-2 sm:mt-3 text-xl sm:text-2xl lg:text-4xl font-serif font-semibold tracking-[0.05em] text-amber-50/95 drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]">
          Mahasiswa Telah Hadir
        </p>

        {/* Progress Bar & Rincian Partisipasi */}
        <div className="mt-7 sm:mt-9 w-full max-w-xs sm:max-w-md lg:max-w-lg flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between text-xs sm:text-sm lg:text-base px-0.5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
            <span className="font-medium tracking-wider uppercase text-amber-100/75">
              Total DPT:{" "}
              <strong className="font-mono font-semibold text-amber-50 tabular-nums">
                {totalText}
              </strong>
            </span>
            <span className="font-mono font-semibold text-amber-200 tabular-nums tracking-wide">
              {percentText}{" "}
              <span className="font-sans text-[0.75em] font-medium uppercase tracking-[0.2em] text-amber-200/65">
                Partisipasi
              </span>
            </span>
          </div>

          <div className="h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-white/10 ring-1 ring-amber-200/20 backdrop-blur-sm">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-amber-100 transition-[width] duration-700 ease-out shadow-[0_0_16px_rgba(251,191,36,0.55)]"
              style={{ width: `${percentValue}%` }}
            />
          </div>
        </div>
      </main>

      {/* Ruang bawah dibiarkan terbuka agar ornamen daun & pita emas latar tetap bersih terlihat */}
      <div aria-hidden className="h-10 sm:h-14 shrink-0 print:hidden" />
    </div>
  );
}
