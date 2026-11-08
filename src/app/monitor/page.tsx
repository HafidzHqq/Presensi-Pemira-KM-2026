"use client";

import { useEffect, useState, useRef } from "react";
import {
  Users,
  CheckCircle2,
  Clock,
  Maximize2,
  Minimize2,
  Activity,
  Calendar,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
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
      <main className="relative z-10 flex-1 max-w-[1700px] w-full mx-auto px-6 lg:px-12 py-6 flex flex-col justify-center gap-6">
        {/* ROW 1: GIANT COUNTER & KEY METRICS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* BIG HERO COUNTER (7 Cols) */}
          <div
            className={`lg:col-span-7 rounded-3xl bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-indigo-950/40 border p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden backdrop-blur-xl shadow-2xl transition-all duration-700 ${
              isNewPresence
                ? "border-emerald-400 shadow-emerald-500/20 scale-[1.01]"
                : "border-slate-800/80 hover:border-slate-700"
            }`}
          >
            {/* Ambient Inner Lights */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5 text-slate-300 font-semibold tracking-wider text-xs lg:text-sm uppercase">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span>Jumlah Kehadiran Mahasiswa</span>
              </div>
              <div className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1 rounded-full flex items-center gap-1.5 font-bold">
                <Activity className="w-3.5 h-3.5" />
                <span>Terdata Otomatis</span>
              </div>
            </div>

            {/* THE BIG NUMBER */}
            <div className="my-auto py-2">
              <div className="flex items-baseline gap-4">
                <span className="text-7xl sm:text-8xl lg:text-[10rem] font-black tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-400 drop-shadow-[0_10px_35px_rgba(255,255,255,0.15)] font-mono">
                  {stats.totalHadir.toLocaleString("id-ID")}
                </span>
                <div className="flex flex-col">
                  <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-emerald-400">
                    Mahasiswa
                  </span>
                  <span className="text-xs sm:text-sm text-slate-400 font-medium">
                    telah hadir di lokasi
                  </span>
                </div>
              </div>
            </div>

            {/* BIG PROGRESS BAR */}
            <div className="mt-6 pt-6 border-t border-slate-800/80">
              <div className="flex justify-between items-center text-sm mb-2.5">
                <span className="text-slate-400 font-medium">
                  Persentase Kehadiran Terhadap DPT
                </span>
                <span className="text-emerald-400 font-bold text-lg font-mono">
                  {stats.persentase.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-5 bg-slate-800/80 rounded-full overflow-hidden p-1 border border-slate-700/60">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-teal-400 to-emerald-400 rounded-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(52,211,153,0.5)]"
                  style={{ width: `${Math.min(100, Math.max(0, stats.persentase))}%` }}
                />
              </div>
            </div>
          </div>

          {/* SUMMARY CARDS (5 Cols) */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {/* Total DPT Card */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 p-6 flex items-center justify-between hover:border-slate-700 transition-colors">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Total DPT Terdaftar
                </p>
                <p className="text-4xl font-black text-white font-mono">
                  {stats.totalDpt.toLocaleString("id-ID")}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Seluruh pemilih sah KM ITERA
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                <Users className="w-7 h-7" />
              </div>
            </div>

            {/* Belum Hadir Card */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 p-6 flex items-center justify-between hover:border-slate-700 transition-colors">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Belum Hadir
                </p>
                <p className="text-4xl font-black text-amber-400 font-mono">
                  {stats.belumHadir.toLocaleString("id-ID")}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Menunggu kehadiran di bilik suara
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                <Clock className="w-7 h-7" />
              </div>
            </div>

            {/* Partisipasi Angkatan Quick Glance */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 p-6 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Kehadiran per Angkatan</span>
                </p>
                <span className="text-[11px] text-slate-400 font-medium">
                  {stats.totalHadir} dari {stats.totalDpt}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {angkatan.map((item) => (
                  <div
                    key={item.year}
                    className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-center"
                  >
                    <div className="text-[11px] font-bold text-slate-400">
                      '{item.year.slice(2)}
                    </div>
                    <div className="text-xl font-black text-white font-mono my-0.5">
                      {item.hadir}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-bold">
                      {item.persentase}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ROW 2: LIVE FEED RECENT ATTENDEES (MAHASISWA YANG BARU SAJA HADIR) */}
        <div className="rounded-3xl bg-slate-900/80 border border-slate-800/80 p-6 lg:p-8 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
              <h2 className="text-lg lg:text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>Mahasiswa Baru Saja Hadir</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  Live Feed
                </span>
              </h2>
            </div>
            <div className="text-xs text-slate-400 hidden sm:flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Pembaruan otomatis tiap 2.5 detik</span>
            </div>
          </div>

          {recentAttendees.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-medium">
              Belum ada mahasiswa yang tercatat pada sesi ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {recentAttendees.slice(0, 5).map((att, idx) => (
                <div
                  key={att.id}
                  className={`rounded-2xl p-4 border transition-all duration-500 relative overflow-hidden ${
                    idx === 0
                      ? "bg-gradient-to-b from-indigo-900/50 to-slate-900/90 border-indigo-500/60 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-400/40"
                      : "bg-slate-950/60 border-slate-800/80 hover:border-slate-700"
                  }`}
                >
                  {idx === 0 && (
                    <span className="absolute top-2 right-2 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 tracking-wider">
                      Terbaru
                    </span>
                  )}
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-[11px] font-mono text-slate-400 font-semibold">
                      {att.timeFormatted}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-sm lg:text-base leading-snug line-clamp-1 mb-1" title={att.name}>
                    {att.name}
                  </h3>
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                    <span className="text-indigo-300 font-bold">{att.nim}</span>
                    <span className="text-[11px] text-slate-400 truncate max-w-[110px]" title={att.prodi}>
                      {att.prodi}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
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
