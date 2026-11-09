"use client";

import { useEffect, useState, useRef } from "react";
import { Maximize2, Minimize2, Clock } from "lucide-react";
import { useAttendanceStats } from "@/hooks/useAttendanceStats";
import { BatchBreakdown, RecentFeed } from "@/components/monitor";

export default function MonitorPage() {
  const {
    stats,
    session,
    angkatan,
    recentAttendees,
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

      {/* MAIN MONITOR: Grid 12 kolom */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 p-6 sm:p-8 lg:p-12 items-center overflow-hidden">
        {/* KIRI (lg:col-span-8): Angka Kehadiran Raksasa & Progress Bar */}
        <div className="lg:col-span-8 flex flex-col justify-between h-full space-y-6 lg:space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-slate-500 text-xl font-bold uppercase tracking-wider">
              <span className="w-2.5 h-2.5 rounded-full bg-red-700" />
              <span>Jumlah Kehadiran Saat Ini</span>
            </div>

            {/* Angka Kehadiran Raksasa: text-8xl sm:text-9xl lg:text-[12rem] font-sans font-extrabold tabular-nums text-red-900 leading-none tracking-tight */}
            <div className="flex flex-col">
              <div
                className={`text-8xl sm:text-9xl lg:text-[12rem] font-sans font-extrabold tabular-nums text-red-900 leading-none tracking-tight transition-transform duration-300 select-none ${
                  hasNewAttendee ? "scale-[1.02]" : "scale-100"
                }`}
              >
                {stats.totalHadir.toLocaleString("id-ID")}
              </div>

              {/* Label: Mahasiswa telah hadir di lokasi */}
              <div className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-stone-800 tracking-tight mt-2">
                Mahasiswa telah hadir di lokasi
              </div>
            </div>
          </div>

          {/* Progress Bar (h-8, rounded-full, track bg-slate-200, isi bg-amber-400, transition-all duration-500) */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-baseline justify-between text-xl lg:text-2xl font-bold text-stone-800">
              <span className="font-bold text-stone-800">
                Persentase Kehadiran
              </span>
              <span className="text-3xl lg:text-4xl font-sans font-extrabold tabular-nums text-stone-900">
                {stats.persentase.toFixed(1)}%
              </span>
            </div>

            <div className="w-full h-8 bg-slate-200 rounded-full overflow-hidden p-1 shadow-inner">
              <div
                className="h-full bg-amber-400 rounded-full transition-all duration-500 ease-out shadow-xs"
                style={{
                  width: `${Math.min(100, Math.max(0, stats.persentase))}%`,
                }}
              />
            </div>

            {/* Sub-label terbaca jelas dari 10m */}
            <div className="flex items-center justify-between text-lg lg:text-xl font-mono text-stone-600 font-semibold tabular-nums pt-1">
              <span>{stats.totalHadir.toLocaleString("id-ID")} terdata</span>
              <span>Target: {stats.totalDpt.toLocaleString("id-ID")} DPT</span>
            </div>
          </div>
        </div>

        {/* KANAN (lg:col-span-4): BatchBreakdown & RecentFeed */}
        <div className="lg:col-span-4 flex flex-col justify-between h-full space-y-6">
          <BatchBreakdown data={angkatan} />
          <RecentFeed attendees={recentAttendees} />
        </div>
      </main>
    </div>
  );
}
