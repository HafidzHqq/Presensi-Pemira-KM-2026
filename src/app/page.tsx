"use client";

import { useEffect, useState, useRef, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
  LogOut,
  ChevronDown,
  X,
  CreditCard,
  AlertTriangle,
  Check,
  ShieldCheck,
  ChevronRight,
  FileSpreadsheet,
  Tv,
  ScanLine,
  Volume2,
  VolumeX,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  ExternalLink,
  Layers,
  Sparkles
} from "lucide-react";
import confetti from "canvas-confetti";
import { playSuccessSound, playWarningSound, playErrorSound } from "@/lib/sound";

interface SessionInfo {
  id: string;
  title: string;
  date: string;
  note: string | null;
  status: "active" | "closed";
  total_attendance: number;
}

interface AttendanceRecord {
  id: string;
  session_id: string;
  nim: string;
  name: string;
  scanned_at: string;
}

interface StudentRecord {
  id: string;
  nim: string;
  name: string;
  created_at: string;
}

function getProdiFromNim(nim: string): string {
  const clean = (nim || "").trim();
  if (clean.length >= 5 && clean.startsWith("1")) {
    const code = clean.substring(3, 5);
    const prodiMap: Record<string, string> = {
      "14": "Teknik Informatika",
      "12": "Teknik Geofisika",
      "25": "Teknik Lingkungan",
      "16": "Matematika",
      "11": "Teknik Sipil",
      "13": "Teknik Elektro",
      "15": "Teknik Geomatika",
      "17": "Fisika",
      "18": "Kimia",
      "19": "Biologi",
      "21": "Teknik Kimia",
      "22": "Teknik Industri",
      "23": "PWK",
      "24": "Arsitektur",
      "26": "Teknik Kelautan",
      "27": "DKV",
      "28": "Sains Aktuaria",
      "29": "Rekayasa Kehutanan",
      "30": "Teknik Biomedis",
      "31": "Rekayasa Instrumentasi",
      "32": "Teknik Perminyakan",
      "33": "Sains Data",
    };
    if (prodiMap[code]) return prodiMap[code];
  }
  return "Teknik & Sains";
}

function getAngkatanFromNim(nim: string): string {
  const clean = (nim || "").trim();
  if (clean.startsWith("1") && clean.length >= 3) {
    return "20" + clean.substring(1, 3);
  }
  return "-";
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Sessions
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [currentSession, setCurrentSession] = useState<SessionInfo | null>(null);

  // Stats
  const [totalDpt, setTotalDpt] = useState(0);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);

  // Barcode / Scanner input
  const [scanNim, setScanNim] = useState("");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState<{
    status: "success" | "already" | "not_found" | "error";
    message: string;
    student?: { nim: string; name: string };
    timestamp?: string;
  } | null>(null);

  // Quick Register inline when not found
  const [unregisteredNim, setUnregisteredNim] = useState("");
  const [unregisteredName, setUnregisteredName] = useState("");

  // Tabs
  const [activeTab, setActiveTab] = useState<"attendance" | "students" | "sessions">("attendance");

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");

  // Students Master Data
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Modals
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newNim, setNewNim] = useState("");
  const [newName, setNewName] = useState("");
  const [addStudentLoading, setAddStudentLoading] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState("");
  const [importLoading, setImportLoading] = useState(false);

  const [showNewSessionModal, setShowNewSessionModal] = useState(false);
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split("T")[0]);
  const [sessionNote, setSessionNote] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);

  // Load Sessions and Stats
  const loadDashboardData = async (targetSessionId?: string) => {
    try {
      setLoading(true);
      const res = await fetch("/api/dashboard/stats" + (targetSessionId ? `?sessionId=${targetSessionId}` : ""));
      const json = await res.json();

      if (json.sessions) {
        setSessions(json.sessions);
      }
      if (json.currentSession) {
        setCurrentSession(json.currentSession);
      }
      if (json.metrics?.totalDpt !== undefined) {
        setTotalDpt(json.metrics.totalDpt);
      }
      if (json.attendances) {
        setAttendances(json.attendances);
      }
    } catch (err) {
      console.error("Gagal memuat data dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load master students
  const loadStudents = async () => {
    try {
      setLoadingStudents(true);
      const res = await fetch("/api/students");
      const json = await res.json();
      if (json.success && json.data) {
        setStudents(json.data);
      }
    } catch (err) {
      console.error("Gagal memuat mahasiswa:", err);
    } finally {
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (activeTab === "students" && students.length === 0) {
      loadStudents();
    }
  }, [activeTab]);

  // Keep input focused for continuous barcode scanning
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, [currentSession, scanResult]);

  // Handle Scan / Submit NIM
  const handleScanSubmit = async (e?: React.FormEvent, nimToUse?: string, autoName?: string) => {
    if (e) e.preventDefault();
    const nimVal = (nimToUse || scanNim).trim();
    if (!nimVal) return;

    if (!currentSession) {
      alert("Pilih atau buat sesi presensi terlebih dahulu.");
      return;
    }

    setScanLoading(true);
    setScanResult(null);

    try {
      const res = await fetch(`/api/sessions/${currentSession.id}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nim: nimVal,
          allowAutoRegisterName: autoName || undefined,
        }),
      });

      const data = await res.json();

      if (data.status === "success") {
        if (soundEnabled) playSuccessSound();
        try {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.8 },
          });
        } catch {
          // ignore
        }

        setScanResult({
          status: "success",
          message: data.message || "Presensi berhasil dicatat!",
          student: data.student,
          timestamp: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        });
        setScanNim("");
        setUnregisteredNim("");
        setUnregisteredName("");

        // Refresh stats
        loadDashboardData(currentSession.id);
      } else if (data.status === "already_attended") {
        if (soundEnabled) playWarningSound();
        setScanResult({
          status: "already",
          message: data.message || "Mahasiswa ini sudah presensi sebelumnya!",
          student: data.student,
          timestamp: data.attendance?.scanned_at || "Sebelumnya",
        });
        setScanNim("");
      } else if (data.status === "not_found") {
        if (soundEnabled) playErrorSound();
        setScanResult({
          status: "not_found",
          message: data.message || `NIM ${nimVal} tidak terdaftar di DPT.`,
          student: { nim: nimVal, name: "Belum Terdaftar" },
        });
        setUnregisteredNim(nimVal);
        setUnregisteredName("");
      } else {
        if (soundEnabled) playErrorSound();
        setScanResult({
          status: "error",
          message: data.error || data.message || "Terjadi kesalahan saat mencatat presensi.",
        });
      }
    } catch (err: unknown) {
      if (soundEnabled) playErrorSound();
      setScanResult({
        status: "error",
        message: err instanceof Error ? err.message : "Gagal terhubung ke server.",
      });
    } finally {
      setScanLoading(false);
      inputRef.current?.focus();
    }
  };

  // Quick Register + Attend
  const handleQuickRegisterAndAttend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unregisteredNim || !unregisteredName.trim()) return;
    await handleScanSubmit(undefined, unregisteredNim, unregisteredName.trim());
  };

  // Delete Attendance
  const handleDeleteAttendance = async (nim: string, name: string) => {
    if (!currentSession) return;
    if (!confirm(`Batalkan presensi untuk ${name} (${nim})?`)) return;

    try {
      const res = await fetch(`/api/sessions/${currentSession.id}/attendance?nim=${encodeURIComponent(nim)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setAttendances((prev) => prev.filter((a) => a.nim !== nim));
        loadDashboardData(currentSession.id);
      } else {
        alert(data.error || "Gagal membatalkan presensi");
      }
    } catch {
      alert("Terjadi kesalahan jaringan");
    }
  };

  // Add Student Manual
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNim.trim() || !newName.trim()) return;

    setAddStudentLoading(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nim: newNim.trim(), name: newName.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddStudentModal(false);
        setNewNim("");
        setNewName("");
        loadStudents();
        loadDashboardData(currentSession?.id);
        alert("Mahasiswa berhasil didaftarkan!");
      } else {
        alert(data.error || "Gagal menambahkan mahasiswa");
      }
    } catch {
      alert("Kesalahan jaringan");
    } finally {
      setAddStudentLoading(false);
    }
  };

  // Bulk Import Students
  const handleBulkImport = async () => {
    if (!importText.trim()) return;
    setImportLoading(true);

    try {
      // Parse format "NIM,Nama" or tab-delimited
      const lines = importText.split("\n");
      const studentsList = [];
      for (const line of lines) {
        const parts = line.includes("\t") ? line.split("\t") : line.split(",");
        if (parts.length >= 2) {
          const nim = parts[0].trim();
          const name = parts[1].trim();
          if (nim && name && !nim.toLowerCase().includes("nim")) {
            studentsList.push({ nim, name });
          }
        }
      }

      if (studentsList.length === 0) {
        alert("Format data tidak terbaca. Pastikan format: NIM,Nama per baris.");
        setImportLoading(false);
        return;
      }

      const res = await fetch("/api/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: studentsList }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || `Berhasil import ${studentsList.length} data mahasiswa!`);
        setShowImportModal(false);
        setImportText("");
        loadStudents();
        loadDashboardData(currentSession?.id);
      } else {
        alert(data.error || "Gagal import mahasiswa");
      }
    } catch {
      alert("Gagal menghubungi server");
    } finally {
      setImportLoading(false);
    }
  };

  // Create New Session
  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionTitle.trim() || !sessionDate) return;

    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: sessionTitle.trim(),
          date: sessionDate,
          note: sessionNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowNewSessionModal(false);
        setSessionTitle("");
        setSessionNote("");
        await loadDashboardData(data.data.id);
      } else {
        alert(data.error || "Gagal membuat sesi");
      }
    } catch {
      alert("Gagal menghubungi server");
    }
  };

  // Calculated metrics
  const totalHadir = attendances.length;
  const persentase = totalDpt > 0 ? Math.round((totalHadir / totalDpt) * 100) : 0;
  const belumHadir = Math.max(0, totalDpt - totalHadir);

  // Filtered attendance list
  const filteredAttendances = attendances.filter((att) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return att.nim.toLowerCase().includes(q) || att.name.toLowerCase().includes(q);
  });

  // Filtered students list
  const filteredStudents = students.filter((st) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return st.nim.toLowerCase().includes(q) || st.name.toLowerCase().includes(q);
  });

  // Attendance NIM set for quick lookup
  const attendedNims = new Set(attendances.map((a) => a.nim));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-700 via-indigo-600 to-indigo-500 text-white flex items-center justify-center font-black shadow-md shadow-indigo-200">
              IT
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-slate-900 text-lg leading-tight tracking-tight">
                  Dashboard Presensi
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Panel Panitia
                </span>
              </div>
              <p className="text-xs text-slate-500">Institut Teknologi Sumatera (ITERA)</p>
            </div>
          </div>

          {/* Quick Actions & Navigation */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Monitor Shortcut */}
            <Link
              href="/monitor"
              target="_blank"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm shadow-emerald-200 transition-all hover:scale-[1.02] active:scale-95"
            >
              <Tv className="w-4 h-4" />
              <span>Buka Layar Monitor</span>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
              </span>
            </Link>

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Suara Aktif (Klik untuk mute)" : "Suara Bisu (Klik untuk aktifkan)"}
              className={`p-2 rounded-xl border text-xs font-medium transition-colors ${
                soundEnabled
                  ? "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
                  : "bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100"
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Refresh */}
            <button
              onClick={() => loadDashboardData(currentSession?.id)}
              disabled={loading}
              title="Refresh Data"
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-indigo-600" : ""}`} />
            </button>

            {/* Logout */}
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/login";
              }}
              title="Keluar"
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-500 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1 flex flex-col gap-6">
        {/* Active Session Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                Sesi Presensi Aktif
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-base">
                  {currentSession ? currentSession.title : "Belum ada sesi aktif"}
                </span>
                {currentSession && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      currentSession.status === "active"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {currentSession.status === "active" ? "Aktif" : "Ditutup"}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Session Switcher Dropdown */}
            {sessions.length > 0 && (
              <select
                value={currentSession?.id || ""}
                onChange={(e) => {
                  const sel = sessions.find((s) => s.id === e.target.value);
                  if (sel) {
                    setCurrentSession(sel);
                    loadDashboardData(sel.id);
                  }
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.status === "active" ? "Aktif" : "Selesai"})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowNewSessionModal(true)}
              className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Sesi Baru</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Hadir */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Hadir</span>
              <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
              </span>
            </div>
            <div className="text-3xl font-black text-slate-900 tracking-tight">{totalHadir}</div>
            <p className="text-xs text-slate-400 mt-1">Mahasiswa tercatat di aula</p>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500" />
          </div>

          {/* Card 2: DPT */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Target / DPT</span>
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <Users className="w-5 h-5" />
              </span>
            </div>
            <div className="text-3xl font-black text-slate-900 tracking-tight">{totalDpt}</div>
            <p className="text-xs text-slate-400 mt-1">Total mahasiswa terdaftar</p>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-500" />
          </div>

          {/* Card 3: Persentase */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Persentase</span>
              <span className="p-2 rounded-xl bg-violet-50 text-violet-600">
                <Sparkles className="w-5 h-5" />
              </span>
            </div>
            <div className="text-3xl font-black text-slate-900 tracking-tight">{persentase}%</div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-violet-600 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(persentase, 100)}%` }}
              />
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-violet-500" />
          </div>

          {/* Card 4: Belum Hadir */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Belum Hadir</span>
              <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <Clock className="w-5 h-5" />
              </span>
            </div>
            <div className="text-3xl font-black text-slate-900 tracking-tight">{belumHadir}</div>
            <p className="text-xs text-slate-400 mt-1">Mahasiswa belum masuk</p>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-amber-500" />
          </div>
        </div>

        {/* SCANNER HERO SECTION: Fast Barcode/NIM Entry */}
        <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-indigo-200 text-xs font-semibold mb-4 border border-white/10">
              <ScanLine className="w-3.5 h-3.5 text-indigo-300" />
              <span>Pemindaian Cepat Panitia (USB Scanner & Manual)</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-2">
              Scan Barcode KTM atau Ketik NIM
            </h2>
            <p className="text-indigo-200 text-xs sm:text-sm mb-6">
              Arahkan scanner barcode fisik ke barcode pada KTM atau ketikkan NIM peserta lalu tekan <kbd className="px-1.5 py-0.5 bg-white/20 rounded font-mono text-white text-[11px]">Enter</kbd>.
            </p>

            {/* Input Form */}
            <form onSubmit={(e) => handleScanSubmit(e)} className="flex flex-col sm:flex-row items-stretch gap-3">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <CreditCard className="w-5 h-5 text-indigo-400" />
                </div>
                <input
                  ref={inputRef}
                  type="text"
                  value={scanNim}
                  onChange={(e) => setScanNim(e.target.value)}
                  placeholder="Ketik NIM / Scan Barcode di sini..."
                  autoFocus
                  disabled={scanLoading || !currentSession}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white text-slate-900 font-mono text-base sm:text-lg font-bold placeholder:text-slate-400 placeholder:font-normal focus:outline-hidden focus:ring-4 focus:ring-indigo-400 shadow-inner"
                />
              </div>

              <button
                type="submit"
                disabled={scanLoading || !scanNim.trim() || !currentSession}
                className="px-6 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {scanLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>Catat Presensi</span>
                  </>
                )}
              </button>
            </form>

            {/* Live Feedback Card */}
            {scanResult && (
              <div
                className={`mt-5 p-4 rounded-2xl border transition-all animate-in fade-in slide-in-from-top-2 duration-300 ${
                  scanResult.status === "success"
                    ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-100"
                    : scanResult.status === "already"
                    ? "bg-amber-500/20 border-amber-400/40 text-amber-100"
                    : scanResult.status === "not_found"
                    ? "bg-rose-500/20 border-rose-400/40 text-rose-100"
                    : "bg-red-500/20 border-red-400/40 text-red-100"
                }`}
              >
                <div className="flex items-start gap-3">
                  {scanResult.status === "success" && (
                    <div className="p-2 bg-emerald-500 rounded-xl text-white font-bold shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                  )}
                  {scanResult.status === "already" && (
                    <div className="p-2 bg-amber-500 rounded-xl text-white font-bold shrink-0">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                  )}
                  {(scanResult.status === "not_found" || scanResult.status === "error") && (
                    <div className="p-2 bg-rose-500 rounded-xl text-white font-bold shrink-0">
                      <X className="w-6 h-6" />
                    </div>
                  )}

                  <div className="flex-1">
                    <div className="font-bold text-white text-base">
                      {scanResult.status === "success" && "Presensi Berhasil Masuk Aula!"}
                      {scanResult.status === "already" && "Peringatan: Sudah Presensi Sebelumnya!"}
                      {scanResult.status === "not_found" && "NIM Tidak Terdaftar dalam DPT"}
                      {scanResult.status === "error" && "Gagal Memproses Presensi"}
                    </div>
                    <div className="text-xs opacity-90 mt-0.5">{scanResult.message}</div>

                    {scanResult.student && scanResult.student.name !== "Belum Terdaftar" && (
                      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                        <span className="px-2.5 py-1 rounded-lg bg-white/20 text-white">
                          👤 {scanResult.student.name}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-white/20 text-white font-mono">
                          🆔 {scanResult.student.nim}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-white/20 text-white">
                          🎓 {getProdiFromNim(scanResult.student.nim)}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-white/20 text-white">
                          📅 Angkatan {getAngkatanFromNim(scanResult.student.nim)}
                        </span>
                      </div>
                    )}

                    {/* Inline Quick Register when Not Found */}
                    {scanResult.status === "not_found" && unregisteredNim && (
                      <form onSubmit={handleQuickRegisterAndAttend} className="mt-3 pt-3 border-t border-rose-400/30 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-rose-200 font-medium">Daftarkan langsung:</span>
                        <input
                          type="text"
                          value={unregisteredName}
                          onChange={(e) => setUnregisteredName(e.target.value)}
                          placeholder="Masukkan Nama Lengkap Mahasiswa"
                          className="px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-semibold placeholder:text-slate-400 flex-1 min-w-[200px]"
                        />
                        <button
                          type="submit"
                          disabled={!unregisteredName.trim() || scanLoading}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Daftar &amp; Catat Hadir</span>
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tab Controls & Filter */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            {/* Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab("attendance")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "attendance"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Daftar Hadir Sesi Ini ({attendances.length})
              </button>
              <button
                onClick={() => setActiveTab("students")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "students"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Data Mahasiswa / DPT ({totalDpt})
              </button>
              <button
                onClick={() => setActiveTab("sessions")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "sessions"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Semua Sesi ({sessions.length})
              </button>
            </div>

            {/* Search Input & Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari NIM atau Nama..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {activeTab === "attendance" && currentSession && (
                <a
                  href={`/api/sessions/${currentSession.id}/attendance?format=csv`}
                  download
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Ekspor CSV</span>
                </a>
              )}

              {activeTab === "students" && (
                <>
                  <button
                    onClick={() => setShowAddStudentModal(true)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Mahasiswa</span>
                  </button>
                  <button
                    onClick={() => setShowImportModal(true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Import Data</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* TAB 1: DAFTAR HADIR SESI INI */}
        {activeTab === "attendance" && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Peserta yang Sudah Hadir</h3>
                <p className="text-xs text-slate-500">
                  {filteredAttendances.length} mahasiswa tercatat pada sesi ini
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4">NIM</th>
                    <th className="py-3 px-4">Nama Mahasiswa</th>
                    <th className="py-3 px-4">Program Studi</th>
                    <th className="py-3 px-4">Angkatan</th>
                    <th className="py-3 px-4">Waktu Presensi</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredAttendances.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p className="font-semibold">Belum ada data kehadiran pada sesi ini</p>
                        <p className="text-[11px] mt-0.5">
                          Arahkan barcode scanner ke KTM atau ketik NIM di atas untuk mencatat presensi.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredAttendances.map((att, index) => (
                      <tr key={att.id || att.nim} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 text-center font-bold text-slate-400">{index + 1}</td>
                        <td className="py-3 px-4 font-mono font-bold text-indigo-700">{att.nim}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">{att.name}</td>
                        <td className="py-3 px-4 text-slate-600">{getProdiFromNim(att.nim)}</td>
                        <td className="py-3 px-4 text-slate-600">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-[11px]">
                            {getAngkatanFromNim(att.nim)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 font-mono">
                          {att.scanned_at ? att.scanned_at.split(" ")[1] || att.scanned_at : "-"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleDeleteAttendance(att.nim, att.name)}
                            title="Batalkan presensi ini"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: DATA MAHASISWA MASTER / DPT */}
        {activeTab === "students" && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Daftar Pemilih Tetap (DPT) / Mahasiswa</h3>
                <p className="text-xs text-slate-500">
                  {filteredStudents.length} mahasiswa terdaftar di database
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4">NIM</th>
                    <th className="py-3 px-4">Nama Mahasiswa</th>
                    <th className="py-3 px-4">Program Studi</th>
                    <th className="py-3 px-4">Angkatan</th>
                    <th className="py-3 px-4 text-center">Status Sesi Aktif</th>
                    <th className="py-3 px-4 text-center">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loadingStudents ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                        <p className="font-semibold">Memuat master data mahasiswa...</p>
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p className="font-semibold">Tidak ada mahasiswa yang cocok</p>
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((st, index) => {
                      const isAttended = attendedNims.has(st.nim);
                      return (
                        <tr key={st.id || st.nim} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 text-center font-bold text-slate-400">{index + 1}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">{st.nim}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{st.name}</td>
                          <td className="py-3 px-4 text-slate-600">{getProdiFromNim(st.nim)}</td>
                          <td className="py-3 px-4 text-slate-600">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-[11px]">
                              {getAngkatanFromNim(st.nim)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isAttended ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                <Check className="w-3 h-3" /> Hadir
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500">
                                Belum
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {!isAttended ? (
                              <button
                                onClick={() => handleScanSubmit(undefined, st.nim)}
                                disabled={scanLoading || !currentSession}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 text-xs font-bold transition-all disabled:opacity-50"
                              >
                                Tandai Hadir
                              </button>
                            ) : (
                              <button
                                onClick={() => handleDeleteAttendance(st.nim, st.name)}
                                className="px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors"
                              >
                                Batalkan
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: MANAJEMEN SESI */}
        {activeTab === "sessions" && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Daftar Sesi Acara</h3>
                <p className="text-xs text-slate-500">Kelola sesi presensi dan acara</p>
              </div>
              <button
                onClick={() => setShowNewSessionModal(true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Buat Sesi Baru</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {sessions.map((ses) => (
                <div
                  key={ses.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-sm">{ses.title}</h4>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          ses.status === "active"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {ses.status === "active" ? "Aktif" : "Ditutup"}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                      <span>📅 {ses.date}</span>
                      <span>👥 {ses.total_attendance || 0} Hadir</span>
                      {ses.note && <span>📝 {ses.note}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {currentSession?.id !== ses.id && (
                      <button
                        onClick={() => {
                          setCurrentSession(ses);
                          loadDashboardData(ses.id);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                      >
                        Pilih Sesi Ini
                      </button>
                    )}
                    <a
                      href={`/api/sessions/${ses.id}/attendance?format=csv`}
                      download
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* MODAL: Tambah Mahasiswa Manual */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Tambah Mahasiswa Baru ke DPT</h3>
              <button onClick={() => setShowAddStudentModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">NIM Mahasiswa</label>
                <input
                  type="text"
                  required
                  value={newNim}
                  onChange={(e) => setNewNim(e.target.value)}
                  placeholder="Contoh: 121140089"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={addStudentLoading}
                  className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {addStudentLoading ? "Menyimpan..." : "Simpan Mahasiswa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Import Mahasiswa */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Import Data Mahasiswa</h3>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Tempelkan data mahasiswa dengan format <strong>NIM,Nama</strong> per baris (atau salin langsung dari kolom Excel):
              </p>
              <textarea
                rows={8}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={"121140001,Ahmad Fauzi\n121140002,Bambang Pamungkas\n122140015,Citra Lestari"}
                className="w-full p-3 font-mono text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleBulkImport}
                  disabled={importLoading || !importText.trim()}
                  className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {importLoading ? "Mengimpor..." : "Proses Import"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Buat Sesi Baru */}
      {showNewSessionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Buat Sesi Presensi Baru</h3>
              <button onClick={() => setShowNewSessionModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSession} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nama / Judul Acara</label>
                <input
                  type="text"
                  required
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  placeholder="Contoh: Debat Publik Calon Ketua BEM"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Catatan (Opsional)</label>
                <input
                  type="text"
                  value={sessionNote}
                  onChange={(e) => setSessionNote(e.target.value)}
                  placeholder="Contoh: Gedung Kuliah Umum (GKU) Lantai 3"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewSessionModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
                >
                  Buat Sesi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
