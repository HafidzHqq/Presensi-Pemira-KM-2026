"use client";

import React, { useEffect, useState, useRef, useCallback, use } from "react";
import Link from "next/link";
import { RefreshCw, ArrowLeft, WifiOff } from "lucide-react";
import confetti from "canvas-confetti";
import { useAutoFocus } from "@/hooks/useAutoFocus";
import { useAudioFeedback } from "@/hooks/useAudioFeedback";
import {
  WorkstationHeader,
  ScanStatusBanner,
  ScannerTerminalCard,
  SessionStats,
  LiveLog,
  ManualRegisterModal,
  DeleteAttendanceModal,
} from "@/components/session";
import type { ScanResult } from "@/components/session/ScanStatusBanner";
import { Session, Attendance } from "@/types";
import { getNowWibString } from "@/lib/date-utils";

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
  const [isOffline, setIsOffline] = useState(false);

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
  const { handleBlur } = useAutoFocus({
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

  // Deteksi status koneksi internet (online / offline)
  useEffect(() => {
    const updateOnlineStatus = () => {
      const offline = !navigator.onLine;
      setIsOffline(offline);
      if (offline) playError();
    };

    setIsOffline(!navigator.onLine);
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);
    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, [playError]);

  // Handle input submission
  const handleScan = useCallback(async (rawNim: string) => {
    const nim = rawNim.trim();
    if (!nim) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsOffline(true);
      playError();
      setScanResult({
        type: "error",
        title: "Koneksi Internet Terputus — Presensi Belum Tersimpan!",
        nim,
        message: "Perangkat sedang offline. Sambungkan kembali ke internet sebelum scan ulang.",
        timestamp: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      });
      return;
    }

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
          scanned_at: getNowWibString(),
        };

        setAttendances((prev) => [
          newAttendance,
          ...prev.filter((a) => a.nim !== newAttendance.nim),
        ]);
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
          type: "error",
          title: "Bukan Lingkup Sesi Ini",
          nim: data.student?.nim || nim,
          name: data.student?.name,
          message: data.message || "Mahasiswa ini tidak termasuk lingkup sesi ini.",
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
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setIsOffline(true);
      }
      playError();
      setScanResult({
        type: "error",
        title: "Koneksi Internet Terputus — Presensi Belum Tersimpan!",
        nim,
        message: "Gagal menghubungi server. Periksa jaringan internet workstation sebelum scan ulang.",
        timestamp: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [sessionId, playSuccess, playWarning, playError]);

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
          scanned_at: getNowWibString(),
        };

        setAttendances((prev) => [
          newAttendance,
          ...prev.filter((a) => a.nim !== newAttendance.nim),
        ]);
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
          <h2 className="text-xl font-bold text-slate-900 mb-2 font-serif">Sesi Tidak Ditemukan</h2>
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
      <WorkstationHeader
        session={session}
        isClosed={isClosed}
        muted={muted}
        onToggleMute={toggleMute}
        refreshing={refreshing}
        onRefresh={() => fetchData()}
        onOpenManualRegister={() => {
          setRegisterNim("");
          setRegisterName("");
          setRegisterError("");
          setShowRegisterModal(true);
        }}
      />

      {/* Workstation Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Input Station & Status Banner (Span 7) */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {isOffline && (
            <div
              role="alert"
              aria-live="assertive"
              className="w-full rounded-lg px-5 py-4 bg-red-600 text-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex items-center gap-3.5"
            >
              <div className="p-2 rounded-md bg-white text-red-600 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] shrink-0">
                <WifiOff className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <p className="font-bold text-sm sm:text-base leading-tight">
                  Koneksi Internet Terputus — Presensi Belum Tersimpan!
                </p>
                <p className="text-xs font-medium text-red-100 mt-0.5">
                  Periksa Wi-Fi atau jaringan kabel workstation sebelum melakukan scan berikutnya.
                </p>
              </div>
            </div>
          )}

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

          <ScannerTerminalCard
            onSubmit={handleScan}
            isSubmitting={isSubmitting}
            disabled={isClosed}
            inputRef={inputRef}
            onBlur={handleBlur}
          />
        </section>

        {/* Right Column: Stats & Live Logs (Span 5) */}
        <section className="lg:col-span-5 flex flex-col gap-5">
          <SessionStats
            totalAttendance={attendances.length}
            totalDpt={totalDpt}
            status={session.status}
          />

          <LiveLog
            attendances={attendances}
            canDelete={!isClosed}
            onDeleteAttendance={(att) => setAttendanceToDelete(att)}
            highlightedId={highlightedId}
          />
        </section>
      </main>

      {/* Quick Register Modal */}
      <ManualRegisterModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSubmit={handleQuickRegister}
        registerNim={registerNim}
        setRegisterNim={setRegisterNim}
        registerName={registerName}
        setRegisterName={setRegisterName}
        registerError={registerError}
        registering={registering}
      />

      {/* Delete / Cancel Attendance Modal */}
      <DeleteAttendanceModal
        isOpen={!!attendanceToDelete}
        attendance={attendanceToDelete}
        onClose={() => setAttendanceToDelete(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}
