"use client";

import { useEffect, useState, useRef } from "react";
import {
  Clock,
  Maximize2,
  Minimize2,
  Activity,
} from "lucide-react";

interface MonitorStats {
  totalHadir: number;
  totalDpt: number;
  persentase: number;
  belumHadir: number;
}

interface AngkatanStat {
  year: string;
  label: string;
  hadir: number;
  total: number;
  persentase: number;
}

interface RecentAttendee {
  id: string;
  nim: string;
  name: string;
  prodi: string;
  angkatan: string;
  scanned_at: string;
  timeFormatted: string;
}

interface SessionData {
  id: string;
  title: string;
  date: string;
  status: "active" | "closed";
}

export default function MonitorPage() {
  const [stats, setStats] = useState<MonitorStats>({
    totalHadir: 0,
    totalDpt: 0,
    persentase: 0,
    belumHadir: 0,
  });
  const [session, setSession] = useState<SessionData | null>(null);
  const [allSessions, setAllSessions] = useState<SessionData[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [angkatan, setAngkatan] = useState<AngkatanStat[]>([]);
  const [recentAttendees, setRecentAttendees] = useState<RecentAttendee[]>([]);
  const [currentTime, setCurrentTime] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isNewPresence, setIsNewPresence] = useState(false);
  const previousHadirRef = useRef<number>(0);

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
      setCurrentDate(
        now.toLocaleDateString("id-ID", {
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

  // Fetch Monitor Data
  const fetchData = async () => {
    try {
      const url = selectedSessionId
        ? `/api/monitor?sessionId=${selectedSessionId}`
        : `/api/monitor`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();

      if (data.success) {
        // Trigger highlight if attendee count increased
        if (
          previousHadirRef.current > 0 &&
          data.stats.totalHadir > previousHadirRef.current
        ) {
          setIsNewPresence(true);
          setTimeout(() => setIsNewPresence(false), 3000);
        }
        previousHadirRef.current = data.stats.totalHadir;

        setStats(data.stats);
        setSession(data.session);
        setAllSessions(data.allSessions || []);
        setAngkatan(data.angkatan || []);
        setRecentAttendees(data.recentAttendees || []);
        setLastUpdated(new Date());
      }
    } catch {
      // ignore network glitch on polling
    }
  };

  // Real-time polling every 2.5 seconds
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2500);
    return () => clearInterval(interval);
  }, [selectedSessionId]);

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
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between selection:bg-indigo-500 selection:text-white relative overflow-hidden font-sans">
      {/* Background Glow Orbs */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-40 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 left-1/3 w-[30rem] h-[30rem] bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* TOP HEADER */}
      <header className="relative z-10 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md px-6 lg:px-12 py-4">
        <div className="max-w-[1700px] mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Brand & Event Title */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 p-0.5 shadow-lg shadow-indigo-500/25 flex items-center justify-center">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400 text-lg">
                  KM
                </span>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl lg:text-2xl font-black tracking-tight text-white uppercase">
                  PEMILIHAN RAYA KM ITERA 2026
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  LIVE COUNT
                </span>
              </div>
              <p className="text-xs lg:text-sm text-slate-400 font-medium flex items-center gap-2">
                <span>{session?.title || "Sesi Pemira"}</span>
                <span>•</span>
                <span>{currentDate}</span>
              </p>
            </div>
          </div>

          {/* Clock & Controls */}
          <div className="flex items-center gap-4">
            {/* Session Switcher (if multiple) */}
            {allSessions.length > 1 && (
              <select
                aria-label="Pilih Sesi Pemira"
                value={selectedSessionId || session?.id || ""}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="bg-slate-800/80 text-xs border border-slate-700 text-slate-200 rounded-lg px-3 py-2 outline-none focus:border-indigo-500 cursor-pointer hidden md:block"
              >
                {allSessions.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900">
                    {s.title} ({s.status === "active" ? "Aktif" : "Selesai"})
                  </option>
                ))}
              </select>
            )}

            {/* Live Clock Card */}
            <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-800 px-4 py-2 rounded-xl shadow-inner">
              <Clock className="w-5 h-5 text-indigo-400 animate-spin-slow" />
              <div className="text-right">
                <div className="text-base lg:text-lg font-mono font-bold text-white tracking-widest leading-none">
                  {currentTime || "--:--:-- WIB"}
                </div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">
                  Waktu Indonesia Barat
                </div>
              </div>
            </div>

            {/* Fullscreen Button */}
            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh (Fullscreen)"}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 hover:text-white transition-all shadow-sm active:scale-95"
            >
              {isFullscreen ? (
                <Minimize2 className="w-5 h-5" />
              ) : (
                <Maximize2 className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN MONITOR CONTENT */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-6 lg:px-12 py-8 flex flex-col justify-center items-center">
        {/* BIG HERO COUNTER */}
        <div
          className={`w-full rounded-3xl bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-indigo-950/40 border p-10 lg:p-14 flex flex-col justify-between relative overflow-hidden backdrop-blur-xl shadow-2xl transition-all duration-700 ${
            isNewPresence
              ? "border-emerald-400 shadow-emerald-500/20 scale-[1.01]"
              : "border-slate-800/80 hover:border-slate-700"
          }`}
        >
          {/* Ambient Inner Lights */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3 text-slate-300 font-semibold tracking-wider text-sm lg:text-base uppercase">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
              <span>Jumlah Kehadiran Mahasiswa</span>
            </div>
            <div className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3.5 py-1.5 rounded-full flex items-center gap-2 font-bold">
              <Activity className="w-4 h-4" />
              <span>Terdata Otomatis</span>
            </div>
          </div>

          {/* THE BIG NUMBER */}
          <div className="my-auto py-8 text-center flex flex-col items-center justify-center">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 lg:gap-6">
              <span className="text-8xl sm:text-9xl lg:text-[12rem] font-black tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-400 drop-shadow-[0_15px_45px_rgba(255,255,255,0.2)] font-mono">
                {stats.totalHadir.toLocaleString("id-ID")}
              </span>
              <div className="flex flex-col text-center sm:text-left">
                <span className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-emerald-400">
                  Mahasiswa
                </span>
                <span className="text-sm sm:text-base text-slate-400 font-medium">
                  telah hadir di lokasi
                </span>
              </div>
            </div>
          </div>

          {/* BIG PROGRESS BAR */}
          <div className="mt-8 pt-8 border-t border-slate-800/80">
            <div className="flex justify-between items-center text-sm lg:text-base mb-3">
              <span className="text-slate-400 font-medium">
                Persentase Kehadiran Terhadap DPT
              </span>
              <span className="text-emerald-400 font-bold text-xl font-mono">
                {stats.persentase.toFixed(1)}%
              </span>
            </div>
            <div className="w-full h-6 bg-slate-800/80 rounded-full overflow-hidden p-1 border border-slate-700/60">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-teal-400 to-emerald-400 rounded-full transition-all duration-1000 ease-out shadow-[0_0_20px_rgba(52,211,153,0.5)]"
                style={{ width: `${Math.min(100, Math.max(0, stats.persentase))}%` }}
              />
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-slate-800/60 bg-slate-900/40 px-6 lg:px-12 py-3.5 backdrop-blur-md">
        <div className="max-w-[1700px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-semibold text-slate-300">
              Sistem Presensi Pemira KM ITERA 2026
            </span>
            <span className="text-slate-600">•</span>
            <span>Tampilan Layar Monitor Aula / Proyektor</span>
          </div>
          <div className="flex items-center gap-4">
            <span>
              Sinkronisasi terakhir:{" "}
              <strong className="text-slate-200 font-mono">
                {lastUpdated.toLocaleTimeString("id-ID")}
              </strong>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
