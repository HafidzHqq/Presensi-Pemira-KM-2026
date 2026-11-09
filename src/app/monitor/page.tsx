"use client";

import { useEffect, useState, useRef } from "react";
import { Maximize2, Minimize2, Clock } from "lucide-react";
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

  // Inactivity auto-fade for fullscreen toggle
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

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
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
    <div className="min-h-screen bg-white text-slate-900 flex flex-col justify-between overflow-hidden select-none font-sans">
      {/* Floating Unobtrusive Fullscreen Toggle (Fades on inactivity) */}
      <button
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
        title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh (Fullscreen)"}
        className={`fixed top-4 right-4 z-50 p-2.5 rounded-xl bg-slate-100/90 hover:bg-slate-200 text-slate-500 hover:text-slate-800 border border-slate-200/80 shadow-xs transition-opacity duration-500 cursor-pointer ${
          showControls ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        {isFullscreen ? (
          <Minimize2 className="w-5 h-5" />
        ) : (
          <Maximize2 className="w-5 h-5" />
        )}
      </button>

      {/* HEADER: (h-20 lg:h-24), judul acara red-700, indikator live berdenyut */}
      <header className="h-20 lg:h-24 px-6 sm:px-8 lg:px-12 flex items-center justify-between border-b border-slate-200 bg-white shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-11 h-11 lg:w-14 lg:h-14 rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm shrink-0 flex items-center justify-center">
            <img
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl lg:text-4xl font-serif font-bold tracking-tight text-red-700 uppercase truncate">
              {session?.title || "PEMILIHAN RAYA KM ITERA 2026"}
            </h1>
            <p className="text-base lg:text-lg font-medium text-stone-500 truncate">
              Institut Teknologi Sumatera (ITERA) • Presensi Resmi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {/* Indikator Reconnecting jika Polling Gagal */}
          {isReconnecting && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-xs lg:text-sm font-semibold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Menyambungkan kembali...</span>
            </div>
          )}

          {/* Indikator Live (titik berdenyut) */}
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-sm lg:text-base font-bold tracking-wide">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-600 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-700" />
            </span>
            <span>LIVE</span>
          </div>

          {/* Digital Clock */}
          <div className="hidden sm:flex items-center gap-2 text-slate-700 font-mono font-bold text-xl lg:text-2xl tabular-nums">
            <Clock className="w-5 h-5 text-red-700" />
            <span>{currentTime || "--:--:-- WIB"}</span>
          </div>
        </div>
      </header>

      {/* MAIN MONITOR: Angka Kehadiran Terpusat */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 lg:p-12 text-center overflow-hidden">
        <div className="flex flex-col items-center justify-center space-y-6">
          <div className="inline-flex items-center gap-2.5 text-stone-500 text-xl lg:text-2xl font-bold uppercase tracking-wider">
            <span className="w-2.5 h-2.5 rounded-full bg-red-700" />
            <span>Jumlah Kehadiran Saat Ini</span>
          </div>

          {/* Angka Kehadiran Raksasa */}
          <div className="flex flex-col items-center">
            <div
              className={`text-8xl sm:text-9xl md:text-[12rem] lg:text-[15rem] xl:text-[18rem] font-sans font-extrabold text-red-900 tabular-nums leading-none tracking-tight transition-transform duration-300 select-none ${
                hasNewAttendee ? "scale-[1.03]" : "scale-100"
              }`}
            >
              {stats.totalHadir.toLocaleString("id-ID")}
            </div>

            {/* Label: Mahasiswa telah hadir di lokasi */}
            <div className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-semibold text-stone-800 tracking-tight mt-4">
              Mahasiswa telah hadir di lokasi
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
