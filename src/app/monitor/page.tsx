"use client";

import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import SplitFlapText from "@/components/ui/SplitFlapText";
import StrokeText from "@/components/ui/StrokeText";
import { useAttendanceStats } from "@/hooks/useAttendanceStats";
import { useBatchedCount } from "@/hooks/useBatchedCount";
import { getSelectedSessionId, subscribeSelectedSession } from "@/lib/selected-session";

export default function MonitorPage() {
  // Sesi yang ditayangkan: awalnya dari `?sessionId=` di URL (atau sesi
  // terakhir dipilih di dasbor), lalu ikut berganti setiap kali panitia
  // memilih sesi lain di dasbor pada browser yang sama.
  const [sessionId, setSessionId] = useState<string>("");
  const [sessionReady, setSessionReady] = useState<boolean>(false);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("sessionId");
    setSessionId(fromUrl || getSelectedSessionId());
    setSessionReady(true);
    return subscribeSelectedSession((id) => {
      if (!id) return;
      setSessionId(id);
      const url = new URL(window.location.href);
      url.searchParams.set("sessionId", id);
      window.history.replaceState(null, "", url);
    });
  }, []);

  const {
    stats,
    session,
    isReconnecting,
    loading,
  } = useAttendanceStats({ sessionId, intervalMs: 5000, enabled: sessionReady });

  const [currentTime, setCurrentTime] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);


  // Papan angka: hanya membalik saat jumlah hadir BERTAMBAH, dan beberapa
  // absen yang masuk berdekatan digabung jadi satu animasi (lihat hook).
  const countBoard = useBatchedCount(stats.totalHadir, session?.id, !loading);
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
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).replace(/\./g, ":")
      );
      setCurrentDate(
        now.toLocaleDateString("id-ID", {
          timeZone: "Asia/Jakarta",
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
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

  const belumText = stats.belumHadir.toLocaleString("id-ID");

  return (
    <div className="monitor-bg print:bg-none print:text-slate-900 fixed inset-0 z-40 h-full w-full text-amber-50 flex flex-col overflow-hidden select-none font-sans print:static print:h-auto print:overflow-visible">
      {/* HEADER */}
      <header className="px-6 sm:px-10 lg:px-16 pt-6 sm:pt-8 lg:pt-10 flex items-center justify-between gap-6 shrink-0 print:hidden">
        {/* Identitas acara */}
        <div className="flex items-center gap-4 lg:gap-5 min-w-0">
          <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl overflow-hidden ring-1 ring-amber-200/40 shadow-[0_8px_24px_rgba(0,0,0,0.4)] shrink-0">
            <Image
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              width={64}
              height={64}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <div className="min-w-0">
            {/* Margin negatif memotong ruang kosong bawaan SVG (padding glyph)
                agar judul sejajar kiri dengan subjudul dan rapat ke logo. */}
            <h1 className="w-[min(58vw,520px)] -ml-1 -mt-3 -mb-2 text-amber-50 drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
              <StrokeText
                text="Pemira KM ITERA 2026"
                className="stroke-text--start"
                fontFamily="var(--font-source-serif), Georgia, serif"
                fontSize={40}
                fontWeight={700}
                letterSpacing={0.5}
                strokeColor="#FCD34D"
                fillColor="#FFFBEB"
                strokeWidth={1}
                drawDuration={1.8}
                fillDelay={0.15}
                stagger={0.04}
                fillMode="wipe"
                wipeFrom="left"
                trigger="mount"
                replayEvery={10}
              />
            </h1>
            <p className="text-[11px] sm:text-xs lg:text-sm font-medium uppercase tracking-[0.22em] text-amber-200/80 truncate">
              {session?.title || "Pemilihan Raya KM ITERA 2026"}
            </p>
          </div>
        </div>

        {/* Jam & status: tipografi langsung di atas latar, tanpa kapsul */}
        <div className="hidden sm:flex flex-col items-end shrink-0 drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
          <span className="flex items-baseline gap-2 leading-none">
            <span className="font-mono font-semibold text-2xl lg:text-4xl tabular-nums tracking-wide text-amber-50">
              {currentTime || "--:--:--"}
            </span>
            <span className="text-xs lg:text-sm font-semibold tracking-[0.18em] text-amber-300/90">
              WIB
            </span>
          </span>
          <span className="mt-2 flex items-center gap-2 text-[10px] lg:text-xs font-medium uppercase tracking-[0.16em] text-amber-200/75 leading-none">
            {/* Hanya muncul saat koneksi ke server terputus */}
            {isReconnecting && (
              <>
                <span
                  className="inline-flex items-center gap-1.5 font-semibold text-amber-300 animate-pulse"
                  title="Menyambungkan ulang ke server"
                >
                  <span className="h-2 w-2 rounded-full bg-amber-300" />
                  Menyambung\u2026
                </span>
                <span aria-hidden className="text-amber-200/40">&middot;</span>
              </>
            )}
            <span>{currentDate || "\u00A0"}</span>
          </span>
        </div>

        {/* Layar kecil (jam disembunyikan): peringatan koneksi saja */}
        {isReconnecting && (
          <span className="sm:hidden inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-amber-300 animate-pulse">
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            Menyambung\u2026
          </span>
        )}
      </header>

      {/* Tombol fullscreen: mengambang di pojok, muncul hanya saat ada aktivitas */}
      <button
        type="button"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
        title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
        className={`fixed bottom-5 right-5 z-50 p-2.5 rounded-xl bg-black/30 hover:bg-black/50 text-amber-100/80 hover:text-amber-50 ring-1 ring-amber-200/20 backdrop-blur-md transition-opacity duration-500 cursor-pointer print:hidden ${
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4 lg:w-5 lg:h-5" />
        ) : (
          <Maximize2 className="w-4 h-4 lg:w-5 lg:h-5" />
        )}
      </button>

      {/* MAIN */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center px-6 pb-[8vh] text-center">
        {/* Eyebrow */}
        <div className="flex items-center gap-4">
          <span aria-hidden className="w-10 sm:w-16 h-px bg-gradient-to-r from-transparent to-amber-300/60" />
          <span className="text-xs sm:text-sm lg:text-base font-medium uppercase tracking-[0.35em] text-amber-200/85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            Presensi Kehadiran
          </span>
          <span aria-hidden className="w-10 sm:w-16 h-px bg-gradient-to-l from-transparent to-amber-300/60" />
        </div>

        {/* Angka utama: papan split-flap, hanya membalik saat jumlah hadir BERTAMBAH */}
        <div
          className={`mt-4 sm:mt-6 transition-transform duration-500 ease-out drop-shadow-[0_14px_36px_rgba(0,0,0,0.5)] ${
            countBoard.pulse ? "scale-[1.03]" : "scale-100"
          }`}
          aria-live="polite"
        >
          {!countBoard.ready ? (
            <div style={{ height: "calc(1.08 * clamp(4.5rem, min(19vh, 13vw), 11rem))" }} aria-hidden />
          ) : (
            <SplitFlapText
              key={countBoard.boardKey}
              text={String(countBoard.display)}
              intro={false}
              padTo={0}
              align="center"
              charset="numeric"
              flipsPerChar={7}
              flipDuration={0.09}
              stagger={0.07}
              order="right"
              fontSize="clamp(4.5rem, min(19vh, 13vw), 11rem)"
              gap="0.08em"
              tileRadius="0.09em"
              tileColor="#3B1209"
              textColor="#FFFBEB"
              depth={0.65}
              glare={0.3}
              style={{ fontFamily: "var(--font-plex-mono), ui-monospace, monospace", fontWeight: 700 }}
            />
          )}
        </div>

        <p className="mt-6 sm:mt-8 text-2xl sm:text-3xl lg:text-4xl font-serif font-semibold tracking-wide text-amber-50/95 drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]">
          Mahasiswa Telah Hadir
        </p>

        {/* Ringkasan partisipasi */}
        <section className="mt-8 sm:mt-10 w-full max-w-md sm:max-w-xl lg:max-w-2xl">
          <div className="h-2 lg:h-2.5 w-full overflow-hidden rounded-full bg-black/30 ring-1 ring-amber-200/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-amber-100 transition-[width] duration-700 ease-out shadow-[0_0_16px_rgba(251,191,36,0.55)]"
              style={{ width: `${percentValue}%` }}
            />
          </div>

          <dl className="mt-5 sm:mt-6 grid grid-cols-3 divide-x divide-amber-200/20 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
            {[
              { label: "Total Mahasiswa", value: totalText, accent: false },
              { label: "Partisipasi", value: percentText, accent: true },
              { label: "Belum Hadir", value: belumText, accent: false },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-1 px-2">
                <dt className="text-[10px] sm:text-xs lg:text-sm font-medium uppercase tracking-[0.2em] text-amber-200/70">
                  {item.label}
                </dt>
                <dd
                  className={`font-mono font-semibold tabular-nums text-lg sm:text-2xl lg:text-3xl ${
                    item.accent ? "text-amber-300" : "text-amber-50"
                  }`}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  );
}
