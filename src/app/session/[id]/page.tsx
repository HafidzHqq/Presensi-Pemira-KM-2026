"use client";

import { useEffect, useState, useRef, use } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileSpreadsheet,
  Users,
  Search,
  Trash2,
  Send,
  UserPlus,
  RefreshCw,
  Volume2,
  VolumeX,
  ArrowLeft,
  Calendar,
  CreditCard,
  ShieldCheck,
  Check,
  X
} from "lucide-react";
import confetti from "canvas-confetti";
import { playSuccessSound, playWarningSound, playErrorSound } from "@/lib/sound";

interface Session {
  id: string;
  title: string;
  date: string;
  note: string | null;
  status: "active" | "closed";
  created_at: string;
  total_attendance: number;
}

interface Attendance {
  id: string;
  session_id: string;
  nim: string;
  name: string;
  scanned_at: string;
}

interface ScanFeedback {
  type: "success" | "warning" | "error";
  title: string;
  nim: string;
  name?: string;
  timestamp: string;
  timeString?: string;
}

export default function SessionScanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: sessionId } = use(params);

  const [session, setSession] = useState<Session | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Rapid NIM Input State
  const [nimInput, setNimInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Quick Register Modal for Unknown NIM
  const [unknownNimToRegister, setUnknownNimToRegister] = useState<string | null>(null);
  const [registerStudentName, setRegisterStudentName] = useState("");
  const [registering, setRegistering] = useState(false);

  // Scan feedback state
  const [scanFeedback, setScanFeedback] = useState<ScanFeedback | null>(null);
  const [searchAttendee, setSearchAttendee] = useState("");

  // Fetch session data & attendance
  const fetchSessionAndAttendance = async () => {
    try {
      const res = await fetch(`/api/sessions/${sessionId}/attendance`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat sesi");
      }
      setSession(data.session);
      setAttendances(data.data);
    } catch (err: unknown) {
      setSessionError(err instanceof Error ? err.message : "Terjadi kesalahan memuat sesi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndAttendance();
  }, [sessionId]);

  // Keep input focused for rapid keystroke entry
  useEffect(() => {
    if (!loading && session?.status === "active") {
      inputRef.current?.focus();
    }
  }, [loading, session]);

  // Process Submitted NIM
  const processAttendance = async (rawCode: string, autoRegisterName?: string) => {
    const cleanNim = rawCode.trim();
    if (!cleanNim) return;

    if (session?.status === "closed") {
      setScanFeedback({
        type: "error",
        title: "Sesi Ditutup",
        nim: cleanNim,
        timestamp: new Date().toLocaleTimeString("id-ID"),
      });
      if (soundEnabled) playErrorSound();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nim: cleanNim,
          allowAutoRegisterName: autoRegisterName,
        }),
      });

      const data = await res.json();

      if (data.status === "success") {
        setScanFeedback({
          type: "success",
          title: "Verifikasi Berhasil & Hadir",
          nim: data.student.nim,
          name: data.student.name,
          timestamp: new Date().toLocaleTimeString("id-ID"),
        });

        if (soundEnabled) playSuccessSound();

        // Confetti burst
        try {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 },
            colors: ["#5145D8", "#10b981", "#3b82f6"],
          });
        } catch {}

        fetchSessionAndAttendance();
        setNimInput("");
      } else if (data.status === "already_attended") {
        setScanFeedback({
          type: "warning",
          title: "Sudah Melakukan Presensi di Aula",
          nim: data.student?.nim || cleanNim,
          name: data.student?.name,
          timestamp: new Date().toLocaleTimeString("id-ID"),
          timeString: data.attendance?.scanned_at,
        });

        if (soundEnabled) playWarningSound();
        setNimInput("");
      } else if (data.status === "not_found") {
        setScanFeedback({
          type: "error",
          title: "NIM Tidak Terdaftar di Data Peserta",
          nim: cleanNim,
          timestamp: new Date().toLocaleTimeString("id-ID"),
        });

        setUnknownNimToRegister(cleanNim);
        if (soundEnabled) playErrorSound();
      } else {
        setScanFeedback({
          type: "error",
          title: data.message || "Gagal Verifikasi",
          nim: cleanNim,
          timestamp: new Date().toLocaleTimeString("id-ID"),
        });
        if (soundEnabled) playErrorSound();
        setNimInput("");
      }
    } catch {
      setScanFeedback({
        type: "error",
        title: "Koneksi Bermasalah",
        nim: cleanNim,
        timestamp: new Date().toLocaleTimeString("id-ID"),
      });
      if (soundEnabled) playErrorSound();
    } finally {
      setIsSubmitting(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nimInput.trim() && !isSubmitting) {
      processAttendance(nimInput.trim());
    }
  };

  // Quick Register and Record Attendance
  const handleRegisterUnknownStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unknownNimToRegister || !registerStudentName.trim() || registering) return;

    setRegistering(true);
    try {
      await processAttendance(unknownNimToRegister, registerStudentName.trim());
      setUnknownNimToRegister(null);
      setRegisterStudentName("");
    } finally {
      setRegistering(false);
    }
  };

  // Delete Attendance (Undo)
  const handleDeleteAttendance = async (att: Attendance) => {
    if (!confirm(`Batalkan kehadiran peserta ${att.name} (${att.nim})?`)) return;

    try {
      const res = await fetch(`/api/sessions/${sessionId}/attendance?nim=${encodeURIComponent(att.nim)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchSessionAndAttendance();
      }
    } catch {
      alert("Gagal membatalkan kehadiran");
    }
  };

  const filteredAttendances = attendances.filter(
    (a) =>
      a.nim.toLowerCase().includes(searchAttendee.toLowerCase()) ||
      a.name.toLowerCase().includes(searchAttendee.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-3 border-[#5145D8] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500">Memuat workstation verifikasi...</p>
        </div>
      </div>
    );
  }

  if (sessionError || !session) {
    return (
      <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl max-w-md w-full text-center border border-slate-200 shadow-sm">
          <XCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800">Sesi Tidak Ditemukan</h2>
          <p className="text-sm text-slate-500 mt-1 mb-4">{sessionError || "Data sesi tidak tersedia."}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#5145D8] text-white text-sm font-semibold rounded-xl hover:bg-indigo-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-[#E7EBF2] px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title="Kembali ke Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                {session.title}
              </h1>
              {session.status === "active" ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Aktif
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
                  Ditutup
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {session.date}
              </span>
              {session.note && <span>&bull; {session.note}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? "Nonaktifkan Suara" : "Aktifkan Suara"}
            className={`p-2 rounded-xl border text-sm font-medium transition-colors ${
              soundEnabled
                ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                : "bg-rose-50 border-rose-200 text-rose-600"
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <a
            href={`/api/sessions/${sessionId}/attendance?format=csv`}
            download
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl shadow-sm transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Unduh CSV</span>
          </a>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Rapid NIM Entry & Visual Feedback (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Rapid NIM Input Card */}
            <div className="bg-white rounded-2xl p-6 border border-[#E7EBF2] shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#EFEDFF] text-[#5145D8] flex items-center justify-center font-bold">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Presensi Cepat Peserta Debat</h2>
                    <p className="text-xs text-slate-500">Ketik NIM atau tempel/pindai barcode KTM fisik</p>
                  </div>
                </div>
                <div className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[11px] font-semibold border border-emerald-100 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Mode Cepat Aktif
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Nomor Induk Mahasiswa (NIM)
                  </label>
                  <div className="relative">
                    <input
                      ref={inputRef}
                      type="text"
                      value={nimInput}
                      onChange={(e) => setNimInput(e.target.value)}
                      placeholder="Ketik NIM lalu tekan Enter (Contoh: 123140018)..."
                      disabled={isSubmitting || session.status === "closed"}
                      className="w-full px-5 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-xl font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#5145D8] focus:border-[#5145D8] focus:bg-white transition-all shadow-inner"
                    />
                    <button
                      type="submit"
                      disabled={!nimInput.trim() || isSubmitting || session.status === "closed"}
                      className="absolute right-3 top-2.5 bottom-2.5 px-5 bg-[#5145D8] hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 shadow-md shadow-indigo-500/20"
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Verifikasi</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <span>Tips: Tekan tombol <strong>Enter</strong> untuk verifikasi instan.</span>
                  <span>Input selalu otomatis fokus.</span>
                </div>
              </form>
            </div>

            {/* Scan Feedback Banner */}
            {scanFeedback && (
              <div
                className={`p-6 rounded-2xl border shadow-lg transition-all animate-in fade-in zoom-in-95 duration-200 ${
                  scanFeedback.type === "success"
                    ? "bg-emerald-600 text-white border-emerald-700 shadow-emerald-600/20"
                    : scanFeedback.type === "warning"
                    ? "bg-amber-400 text-slate-950 border-amber-500 shadow-amber-400/20"
                    : "bg-rose-600 text-white border-rose-700 shadow-rose-600/20"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div
                      className={`p-3 rounded-2xl shrink-0 ${
                        scanFeedback.type === "success"
                          ? "bg-emerald-700/60"
                          : scanFeedback.type === "warning"
                          ? "bg-amber-500/50"
                          : "bg-rose-700/60"
                      }`}
                    >
                      {scanFeedback.type === "success" && <CheckCircle2 className="w-8 h-8" />}
                      {scanFeedback.type === "warning" && <AlertTriangle className="w-8 h-8" />}
                      {scanFeedback.type === "error" && <XCircle className="w-8 h-8" />}
                    </div>

                    <div>
                      <div className="text-xs uppercase font-extrabold tracking-wider opacity-90">
                        {scanFeedback.title}
                      </div>
                      {scanFeedback.name && (
                        <h2 className="text-2xl font-black tracking-tight mt-1">
                          {scanFeedback.name}
                        </h2>
                      )}
                      <div className="text-base font-mono font-bold mt-1 opacity-95">
                        NIM: {scanFeedback.nim}
                      </div>

                      {scanFeedback.timeString && (
                        <div className="text-xs opacity-90 mt-1">
                          Tercatat pada: {scanFeedback.timeString}
                        </div>
                      )}
                    </div>
                  </div>

                  <span className="text-xs font-mono opacity-80 shrink-0">
                    {scanFeedback.timestamp}
                  </span>
                </div>

                {/* Quick Register button if unknown */}
                {scanFeedback.type === "error" && unknownNimToRegister && (
                  <div className="mt-4 pt-3 border-t border-rose-500/50 flex items-center justify-between">
                    <p className="text-xs opacity-90">Peserta belum ada di daftar data mahasiswa.</p>
                    <button
                      onClick={() => setUnknownNimToRegister(scanFeedback.nim)}
                      className="px-4 py-1.5 bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-lg shadow-sm"
                    >
                      + Tambah ke Peserta &amp; Hadir
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Privacy and Verification Rules */}
            <div className="p-4 bg-white rounded-2xl border border-[#E7EBF2] shadow-sm flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-800">Tata Tertib &amp; Akses Masuk Debat Publik</p>
                <p>
                  Sistem memverifikasi identitas mahasiswa untuk memastikan kuota aula terpenuhi secara tertib dan presensi kehadiran tercatat akurat.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Attendance Records (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E7EBF2] shadow-sm flex flex-col h-[650px] overflow-hidden">
            {/* Header & Counter */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#5145D8]" />
                  <span>Daftar Peserta Hadir</span>
                </h3>
                <p className="text-[11px] text-slate-400">Tersinkronisasi otomatis dengan SQLite</p>
              </div>

              <div className="px-3 py-1 bg-[#EFEDFF] rounded-full text-[#5145D8] font-bold text-xs flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>{attendances.length} Peserta</span>
              </div>
            </div>

            {/* Search Attendee */}
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchAttendee}
                  onChange={(e) => setSearchAttendee(e.target.value)}
                  placeholder="Cari nama atau NIM..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#5145D8]"
                />
              </div>
            </div>

            {/* Scrollable Attendees List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
              {filteredAttendances.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400">
                  <Users className="w-10 h-10 text-slate-200 mb-2" />
                  <p className="text-xs font-semibold text-slate-600">
                    {searchAttendee ? "Tidak ada hasil pencarian" : "Belum ada peserta yang hadir"}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {searchAttendee
                      ? "Coba gunakan kata kunci NIM atau Nama lain"
                      : "Ketik NIM peserta pada kolom di sebelah kiri"}
                  </p>
                </div>
              ) : (
                filteredAttendances.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3 hover:bg-slate-50 rounded-xl transition-colors flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#EFEDFF] text-[#5145D8] flex items-center justify-center text-[10px] font-bold">
                        {filteredAttendances.length - idx}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-slate-800">{item.name}</div>
                        <div className="text-[11px] font-mono text-[#5145D8] font-semibold">{item.nim}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400 font-mono">
                        {item.scanned_at ? item.scanned_at.slice(11, 16) : ""}
                      </span>

                      {session.status === "active" && (
                        <button
                          onClick={() => handleDeleteAttendance(item)}
                          title="Batalkan Kehadiran"
                          className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer summary */}
            <div className="p-3 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
              <span>Total Peserta Hadir: <strong className="text-slate-800">{attendances.length}</strong></span>
              <a
                href={`/api/sessions/${sessionId}/attendance?format=csv`}
                download
                className="text-[#5145D8] hover:underline font-semibold"
              >
                Unduh Rekap CSV &rarr;
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* QUICK REGISTER MODAL FOR UNKNOWN NIM */}
      {unknownNimToRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5 text-[#5145D8]">
                <UserPlus className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-900">Daftarkan Peserta Baru</h3>
              </div>
              <button
                onClick={() => setUnknownNimToRegister(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              NIM <strong className="font-mono text-[#5145D8]">{unknownNimToRegister}</strong> belum tercatat di data peserta. Masukkan nama lengkap untuk mendaftarkannya sebagai peserta debat dan langsung mencatat kehadirannya.
            </p>

            <form onSubmit={handleRegisterUnknownStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Induk Mahasiswa (NIM)
                </label>
                <input
                  type="text"
                  value={unknownNimToRegister}
                  readOnly
                  className="w-full px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono text-slate-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap Mahasiswa
                </label>
                <input
                  type="text"
                  value={registerStudentName}
                  onChange={(e) => setRegisterStudentName(e.target.value)}
                  placeholder="Contoh: Rian Anggara"
                  required
                  autoFocus
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#5145D8] focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setUnknownNimToRegister(null);
                    setRegisterStudentName("");
                  }}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!registerStudentName.trim() || registering}
                  className="px-4 py-2 bg-[#5145D8] hover:bg-indigo-700 text-white text-sm font-medium rounded-xl shadow-sm transition-colors disabled:opacity-50"
                >
                  {registering ? "Menyimpan..." : "Daftarkan & Hadir"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
