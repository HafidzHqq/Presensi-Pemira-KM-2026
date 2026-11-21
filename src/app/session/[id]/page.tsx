"use client";

import React, { useEffect, useState, useRef, useCallback, use } from "react";
import Link from "next/link";
import {
  Volume2,
  VolumeX,
  ArrowLeft,
  RefreshCw,
  FileSpreadsheet,
  UserPlus,
  Radio,
  Clock,
  Sparkles,
  Info,
} from "lucide-react";
import confetti from "canvas-confetti";
import { useAutoFocus } from "@/hooks/useAutoFocus";
import { useAudioFeedback } from "@/hooks/useAudioFeedback";
import {
  ScannerInput,
  ScanStatusBanner,
  SessionStats,
  LiveLog,
} from "@/components/session";
import type { ScanResult } from "@/components/session/ScanStatusBanner";
import { Modal } from "@/components/ui";
import { Session, Attendance } from "@/types";

interface SessionPageProps {
  params: Promise<{ id: string }>;
}

export default function SessionWorkstationPage({ params }: SessionPageProps) {
  const resolvedParams = use(params);
  const sessionId = resolvedParams.id;

  const [session, setSession] = useState<Session | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [totalDpt, setTotalDpt] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Input result state for banner
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Quick Registration modal state
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [registerNim, setRegisterNim] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState("");

  // Delete attendance modal state
  const [attendanceToDelete, setAttendanceToDelete] = useState<Attendance | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Audio feedback hook
  const { muted, toggleMute, playSuccess, playWarning, playError } = useAudioFeedback();

  // Strict auto focus hook
  const inputRef = useRef<HTMLInputElement>(null);
  useAutoFocus({
    inputRef,
    isModalOpen: showRegisterModal || !!attendanceToDelete,
  });

  // Fetch session data
  const fetchData = useCallback(async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/attendance`);
      if (!res.ok) throw new Error("Gagal mengambil data sesi");
      const json = await res.json();
      if (json.success) {
        setSession(json.session);
        setAttendances(json.data || []);
        setTotalDpt(json.totalDpt || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [sessionId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle input submission
  const handleScan = async (nim: string) => {
    if (!nim || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/sessions/${sessionId}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nim }),
      });

      const data = await res.json();
      const nowFormatted = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      if (data.status === "success") {
        playSuccess();
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
          colors: ["#991b1b", "#ea580c", "#16a34a"],
        });

        const newAttendance: Attendance = data.attendance || {
          id: `att_${Date.now()}`,
          session_id: sessionId,
          nim: data.student.nim,
          name: data.student.name,
          scanned_at: new Date().toISOString(),
        };

        setAttendances((prev) => [newAttendance, ...prev]);
        setHighlightedId(newAttendance.id);
        setScanResult({
          type: "success",
          title: "Presensi Berhasil Diverifikasi",
          nim: data.student.nim,
          name: data.student.name,
          timestamp: nowFormatted,
        });
      } else if (data.status === "already_attended") {
        playWarning();
        setScanResult({
          type: "duplicate",
          title: "Mahasiswa Sudah Melakukan Presensi!",
          nim: data.student?.nim || nim,
          name: data.student?.name,
          firstScannedAt: data.attendance?.scanned_at,
          message: data.message || "Telah tercatat hadir pada sesi ini sebelumnya.",
          timestamp: nowFormatted,
        });
      } else if (data.status === "not_found") {
        playError();
        setScanResult({
          type: "not_found",
          title: "NIM Tidak Ditemukan di DPT",
          nim,
          message: data.message || "NIM belum terdaftar di basis data mahasiswa.",
          timestamp: nowFormatted,
        });
      } else if (data.status === "not_eligible") {
        playError();
        setScanResult({
          type: "not_found",
          title: "Mahasiswa Tidak Termasuk DPT Sesi Ini",
          nim,
          message: data.message || "NIM ini tidak termasuk peserta sesi terkunci tersebut.",
          timestamp: nowFormatted,
        });
      } else {
        playError();
        setScanResult({
          type: "error",
          title: "Gagal Mencatat Presensi",
          nim,
          message: data.error || data.message || "Terjadi kesalahan pada sistem.",
          timestamp: nowFormatted,
        });
      }
    } catch {
      playError();
      setScanResult({
        type: "error",
        title: "Koneksi Bermasalah",
        nim,
        message: "Gagal menghubungi server. Periksa jaringan internet workstation.",
        timestamp: new Date().toLocaleTimeString("id-ID"),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick Register Submit
  const handleQuickRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerNim.trim() || !registerName.trim() || registering) return;

    setRegistering(true);
    setRegisterError("");

    try {
      const res = await fetch(`/api/sessions/${sessionId}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nim: registerNim.trim(),
          allowAutoRegisterName: registerName.trim(),
        }),
      });

      const data = await res.json();
      if (data.status === "success") {
        playSuccess();
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
          colors: ["#991b1b", "#ea580c", "#16a34a"],
        });

        const newAttendance: Attendance = data.attendance || {
          id: `att_${Date.now()}`,
          session_id: sessionId,
          nim: data.student.nim,
          name: data.student.name,
          scanned_at: new Date().toISOString(),
        };

        setAttendances((prev) => [newAttendance, ...prev]);
        setTotalDpt((prev) => prev + 1);
        setHighlightedId(newAttendance.id);
        setScanResult({
          type: "success",
          title: "Registrasi & Presensi Berhasil",
          nim: data.student.nim,
          name: data.student.name,
          timestamp: new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        });

        setShowRegisterModal(false);
        setRegisterNim("");
        setRegisterName("");
      } else {
        playError();
        setRegisterError(data.error || data.message || "Gagal mendaftarkan mahasiswa.");
      }
    } catch (err: unknown) {
      playError();
      const msg = err instanceof Error ? err.message : "Kesalahan server.";
      setRegisterError(msg);
    } finally {
      setRegistering(false);
    }
  };

  // Delete Attendance Handlers
  const handleConfirmDelete = async () => {
    if (!attendanceToDelete || isDeleting) return;
    setIsDeleting(true);

    try {
      const res = await fetch(
        `/api/sessions/${sessionId}/attendance?nim=${encodeURIComponent(attendanceToDelete.nim)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (res.ok && json.success) {
        setAttendances((prev) => prev.filter((a) => a.nim !== attendanceToDelete.nim));
        setAttendanceToDelete(null);
      } else {
        alert(json.error || "Gagal membatalkan presensi.");
      }
    } catch {
      alert("Terjadi kesalahan jaringan saat menghapus.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-red-600 mb-3" />
        <p className="font-semibold text-sm">Memuat workstation presensi...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-lg border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] max-w-md w-full">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Sesi Tidak Ditemukan</h2>
          <p className="text-sm font-medium text-slate-600 mb-6">
            Sesi dengan ID tersebut tidak ada atau telah dihapus.
          </p>
          <Link href="/">
            <button
              type="button"
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md px-4 py-2 hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer"
            >
              Kembali ke Beranda
            </button>
          </Link>
        </div>
      </div>
    );
  }

  const isClosed = session.status === "closed";

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Workstation Header */}
      <header className="bg-white border-b-2 border-slate-900 sticky top-0 z-30 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 -ml-2 text-slate-900 hover:bg-stone-100 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md transition-all hover:-translate-y-0.5 active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer"
              title="Kembali ke Manajemen Sesi"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
            </Link>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-2.5 w-2.5 relative">
                  {!isClosed ? (
                    <>
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </>
                  ) : (
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-slate-400"></span>
                  )}
                </span>
                <h1 className="text-base sm:text-lg font-serif font-bold text-stone-900 tracking-tight flex items-center gap-2">
                  {session.title}
                </h1>
                <span
                  className={
                    isClosed
                      ? "bg-stone-200 text-slate-700 border-2 border-slate-900 font-bold px-2 py-0.5 rounded-md text-xs"
                      : "bg-green-400 text-slate-900 border-2 border-slate-900 font-bold px-2 py-0.5 rounded-md text-xs"
                  }
                >
                  {isClosed ? "Ditutup" : "Aktif"}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-stone-600 font-bold mt-0.5">
                <span className="flex items-center gap-1 font-mono tabular-nums">
                  <Radio className="w-3.5 h-3.5 text-red-600 stroke-[2.5]" />
                  Workstation ID: {session.id.slice(0, 8)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {session.date}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Audio Mute Toggle */}
            <button
              onClick={toggleMute}
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-3 py-1.5 transition-all text-sm flex items-center gap-2 cursor-pointer"
              title={muted ? "Nyalakan Suara Feedback" : "Bisukan Suara Feedback"}
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-amber-600 stroke-[2.5]" />
                  <span className="hidden sm:inline">Suara: Bisu</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-600 stroke-[2.5]" />
                  <span className="hidden sm:inline">Suara: Aktif</span>
                </>
              )}
            </button>

            {/* Refresh Data */}
            <button
              onClick={() => fetchData()}
              disabled={refreshing}
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-3 py-1.5 transition-all text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
              title="Sinkronisasi Ulang Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-red-600" : ""}`} />
              <span className="hidden sm:inline">Sinkron</span>
            </button>

            {/* View Full Report */}
            <Link href={`/session/${sessionId}/report`}>
              <button
                type="button"
                className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-3 py-1.5 transition-all text-sm flex items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-slate-700" />
                <span className="hidden sm:inline">Laporan Sesi</span>
              </button>
            </Link>

            {/* Quick Register Student Modal trigger */}
            {!isClosed && (
              <button
                type="button"
                onClick={() => {
                  setRegisterNim("");
                  setRegisterName("");
                  setRegisterError("");
                  setShowRegisterModal(true);
                }}
                className="bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-4 py-1.5 transition-all text-sm flex items-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4 stroke-[2.5]" />
                <span className="hidden sm:inline">Daftar Manual</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workstation Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Input Station & Status Banner (Span 7) */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {/* Input Status Banner */}
          <ScanStatusBanner
            result={scanResult}
            onDismiss={() => setScanResult(null)}
            onQuickRegister={(nim) => {
              setRegisterNim(nim);
              setRegisterName("");
              setRegisterError("");
              setShowRegisterModal(true);
            }}
          />

          {/* Scanner Input Box */}
          <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-red-600 stroke-[2.5]" />
                  Terminal Input Presensi
                </h2>
                <p className="text-sm font-medium text-stone-600 mt-0.5">
                  Arahkan scanner barcode ke KTM atau masukkan NIM mahasiswa secara langsung.
                </p>
              </div>
            </div>

            <ScannerInput
              onSubmit={handleScan}
              isSubmitting={isSubmitting}
              disabled={isClosed}
              inputRef={inputRef}
              placeholder={
                isClosed
                  ? "Sesi telah ditutup, input presensi dinonaktifkan."
                  : "Ketik NIM mahasiswa lalu tekan Enter..."
              }
            />

            {/* Workstation tips */}
            <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-stone-50 border-2 border-slate-900 text-xs text-slate-700 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
              <Info className="w-4 h-4 text-slate-700 shrink-0 mt-0.5 stroke-[2.5]" />
              <div>
                <span className="font-bold text-slate-900">Mode Kerja Cepat:</span> Sistem
                otomatis menjaga fokus pada kolom NIM. Input berturut-turut akan
                diantrikan dan diproses secara berurutan tanpa jeda manual.
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Stats & Live Logs (Span 5) */}
        <section className="lg:col-span-5 flex flex-col gap-5">
          {/* Session Attendance Stats */}
          <SessionStats
            totalAttendance={attendances.length}
            totalDpt={totalDpt}
            status={session.status}
          />

          {/* 10 Most Recent Entries Live Log */}
          <LiveLog
            attendances={attendances}
            canDelete={!isClosed}
            onDeleteAttendance={(att) => setAttendanceToDelete(att)}
            highlightedId={highlightedId}
          />
        </section>
      </main>

      {/* Quick Register Modal */}
      <Modal
        isOpen={showRegisterModal}
        onClose={() => {
          if (!registering) setShowRegisterModal(false);
        }}
        title="Registrasi Cepat Mahasiswa"
        description="NIM belum terdaftar di DPT. Masukkan nama lengkap untuk mendaftarkan mahasiswa ke master data sekaligus memverifikasi kehadiran pada sesi ini."
      >
        <form
          onSubmit={handleQuickRegister}
          className="space-y-4 pt-2"
          data-no-autofocus="true"
        >
          {registerError && (
            <div className="p-3 bg-red-100 border-2 border-slate-900 text-red-900 text-xs rounded-md font-bold shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
              {registerError}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-slate-900 mb-1">
              Nomor Induk Mahasiswa (NIM)
            </label>
            <input
              type="text"
              required
              value={registerNim}
              onChange={(e) => setRegisterNim(e.target.value)}
              placeholder="Contoh: 121140001"
              className="w-full px-4 py-2.5 rounded-md bg-white border-2 border-slate-900 font-mono text-base md:text-sm font-bold tabular-nums focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] transition-shadow"
              data-no-autofocus="true"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-900 mb-1">
              Nama Lengkap Mahasiswa
            </label>
            <input
              type="text"
              required
              autoFocus
              value={registerName}
              onChange={(e) => setRegisterName(e.target.value)}
              placeholder="Masukkan nama lengkap sesuai KTM..."
              className="w-full px-4 py-2.5 rounded-md bg-white border-2 border-slate-900 text-base md:text-sm font-medium focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] transition-shadow"
              data-no-autofocus="true"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t-2 border-slate-900">
            <button
              type="button"
              disabled={registering}
              onClick={() => setShowRegisterModal(false)}
              className="px-4 py-2 bg-white hover:bg-stone-100 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={registering || !registerNim.trim() || !registerName.trim()}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {registering ? "Menyimpan..." : "Daftarkan & Hadir"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete / Cancel Attendance Modal */}
      <Modal
        isOpen={!!attendanceToDelete}
        onClose={() => {
          if (!isDeleting) setAttendanceToDelete(null);
        }}
        title="Batalkan Kehadiran Mahasiswa"
        description="Apakah Anda yakin ingin membatalkan status presensi mahasiswa ini dari sesi?"
      >
        {attendanceToDelete && (
          <div className="space-y-4 pt-2">
            <div className="p-3.5 bg-stone-50 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md space-y-1 text-sm">
              <div className="text-xs font-bold text-slate-500 uppercase">Mahasiswa:</div>
              <div className="font-bold text-slate-900 text-base">{attendanceToDelete.name}</div>
              <div className="font-mono text-xs font-bold text-red-900">NIM: {attendanceToDelete.nim}</div>
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t-2 border-slate-900">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setAttendanceToDelete(null)}
                className="px-4 py-2 bg-white hover:bg-stone-100 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? "Menghapus..." : "Batalkan Presensi"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
