"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { useAudioFeedback } from "@/hooks/useAudioFeedback";
import {
  SummaryMetrics,
  SessionBar,
  TableToolbar,
  AttendanceTable,
  DptTable,
  ImportAttendanceModal,
  CreateSessionModal,
  type SessionItem,
  type AttendanceItem,
} from "@/components/dashboard";
import { getProdiFromNim } from "@/lib/nim-utils";
import { getSelectedSessionId, setSelectedSessionId } from "@/lib/selected-session";
import { getNowWibString } from "@/lib/date-utils";

type StudentRecord = {
  id: string;
  nim: string;
  name: string;
  created_at?: string;
  prodi?: string | null;
  angkatan?: string | null;
  fakultas?: string | null;
};
type RawAttendance = {
  id: string;
  session_id: string;
  nim: string;
  name?: string;
  student_name?: string;
  scanned_at: string;
  prodi?: string | null;
  angkatan?: string | null;
  fakultas?: string | null;
};

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { muted, toggleMute, playSuccess, playWarning, playError } = useAudioFeedback();

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [currentSession, setCurrentSession] = useState<SessionItem | null>(null);
  const [totalDpt, setTotalDpt] = useState(0);
  const [attendances, setAttendances] = useState<AttendanceItem[]>([]);

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [activeTab, setActiveTab] = useState<"attendance" | "dpt">("attendance");

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 250);

  const [showImportModal, setShowImportModal] = useState(false);
  const [showNewSessionModal, setShowNewSessionModal] = useState(false);
  const [sessionActionPending, setSessionActionPending] = useState(false);
  const [pendingNims, setPendingNims] = useState<Set<string>>(new Set());
  const pendingNimsRef = useRef<Set<string>>(new Set());
  const statsSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dashboardReqIdRef = useRef(0);
  const studentsReqIdRef = useRef(0);

  const addPendingNim = useCallback((nim: string) => {
    pendingNimsRef.current.add(nim);
    setPendingNims((prev) => {
      const next = new Set(prev);
      next.add(nim);
      return next;
    });
  }, []);

  const removePendingNim = useCallback((nim: string) => {
    pendingNimsRef.current.delete(nim);
    setPendingNims((prev) => {
      const next = new Set(prev);
      next.delete(nim);
      return next;
    });
  }, []);

  const loadDashboardData = useCallback(async (targetSessionId?: string, isSilent = false, since?: string) => {
    const reqId = ++dashboardReqIdRef.current;
    try {
      if (!isSilent) setRefreshing(true);
      const params = new URLSearchParams();
      if (targetSessionId) params.set("sessionId", targetSessionId);
      if (targetSessionId && since) params.set("since", since);
      const query = params.toString();
      const res = await fetch("/api/dashboard/stats" + (query ? `?${query}` : ""));
      const json = await res.json();
      if (reqId !== dashboardReqIdRef.current) return;

      if (json.sessions || json.allSessions) setSessions(json.sessions || json.allSessions || []);
      if (json.currentSession !== undefined) setCurrentSession(json.currentSession);
      if (json.metrics?.totalDpt !== undefined) setTotalDpt(json.metrics.totalDpt);
      if (json.attendances) {
        const activeSessionId: string = json.currentSession?.id || targetSessionId || "";
        const serverAttendances: AttendanceItem[] = json.attendances.map((a: RawAttendance) => ({
          id: a.id,
          session_id: a.session_id,
          nim: a.nim,
          name: a.name || a.student_name || "Mahasiswa",
          scanned_at: a.scanned_at,
          prodi: a.prodi,
          angkatan: a.angkatan,
          fakultas: a.fakultas,
        }));

        setAttendances((prev) => {
          // Cegah respon loadDashboardData yang datang terlambat menimpa optimistic state
          const pendingSet = pendingNimsRef.current;

          // Pertahankan item yang sedang diproses (pending) atau yang masih temporary ID pada sesi yang sama
          const pendingOrTempItems = prev.filter(
            (item) =>
              (!activeSessionId || item.session_id === activeSessionId) &&
              (pendingSet.has(item.nim) || item.id.startsWith("temp-"))
          );
          const pendingOrTempNims = new Set(pendingOrTempItems.map((item) => item.nim));

          // Dari data server, abaikan NIM yang sedang diproses (pending) atau yang sudah ada di pendingOrTempItems
          const filteredServer = serverAttendances.filter(
            (item) => !pendingSet.has(item.nim) && !pendingOrTempNims.has(item.nim)
          );

          if (json.delta) {
            // Mode delta: server hanya mengirim presensi baru; gabungkan ke daftar lama.
            const known = new Set(prev.map((item) => item.nim));
            const fresh = filteredServer.filter((item) => !known.has(item.nim));
            return fresh.length ? [...fresh, ...prev] : prev;
          }

          return [...pendingOrTempItems, ...filteredServer];
        });
      }
    } catch (err) {
      console.error("Gagal memuat data dashboard:", err);
    } finally {
      if (reqId === dashboardReqIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const loadStudents = useCallback(async (query = "", sessionId?: string) => {
    const reqId = ++studentsReqIdRef.current;
    try {
      setLoadingStudents(true);
      const params = new URLSearchParams({ limit: "100" });
      if (query.trim()) params.set("q", query.trim());
      if (sessionId) params.set("sessionId", sessionId);
      const res = await fetch(`/api/students?${params.toString()}`);
      const json = await res.json();
      if (reqId !== studentsReqIdRef.current) return;
      if (json.success && json.data) setStudents(json.data);
    } catch (err) {
      console.error("Gagal memuat mahasiswa:", err);
    } finally {
      if (reqId === studentsReqIdRef.current) {
        setLoadingStudents(false);
      }
    }
  }, []);

  useEffect(() => {
    // Pulihkan sesi terakhir yang dipilih (server fallback bila sudah dihapus).
    loadDashboardData(getSelectedSessionId() || undefined);
  }, [loadDashboardData]);

  // Simpan sesi terpilih agar halaman monitor ikut menampilkan sesi yang sama.
  useEffect(() => {
    if (currentSession?.id) setSelectedSessionId(currentSession.id);
  }, [currentSession?.id]);

  useEffect(() => {
    if (activeTab === "dpt") loadStudents(debouncedSearch, currentSession?.id);
  }, [activeTab, debouncedSearch, currentSession?.id, loadStudents]);

  // Waktu presensi terbaru (dari server, bukan baris sementara) untuk sinkron delta.
  const latestScannedAtRef = useRef<string>("");
  useEffect(() => {
    let latest = "";
    for (const a of attendances) {
      if (!a.id.startsWith("temp-") && a.scanned_at > latest) latest = a.scanned_at;
    }
    latestScannedAtRef.current = latest;
  }, [attendances]);

  const scheduleBackgroundStatsSync = useCallback(
    (sessionId: string) => {
      if (statsSyncTimerRef.current) {
        clearTimeout(statsSyncTimerRef.current);
      }
      statsSyncTimerRef.current = setTimeout(() => {
        // Tunda jika masih ada request in-flight dari klik beruntun
        if (pendingNimsRef.current.size > 0) {
          scheduleBackgroundStatsSync(sessionId);
          return;
        }
        // Ambil hanya presensi sejak data terbaru yang sudah dimiliki (hemat egress).
        loadDashboardData(sessionId, true, latestScannedAtRef.current || undefined);
      }, 1500);
    },
    [loadDashboardData]
  );

  useEffect(() => {
    return () => {
      if (statsSyncTimerRef.current) {
        clearTimeout(statsSyncTimerRef.current);
      }
    };
  }, []);

  const handleDeleteAttendance = useCallback(
    async (nim: string) => {
      if (!currentSession || pendingNimsRef.current.has(nim)) return;

      addPendingNim(nim);

      // Simpan record spesifik NIM ini untuk rollback presisi per-NIM
      let deletedRecord: AttendanceItem | undefined;

      // 0ms Optimistic UI Update: seketika hapus HANYA NIM terkait dari state lokal
      setAttendances((prev) => {
        deletedRecord = prev.find((a) => a.nim === nim);
        return prev.filter((a) => a.nim !== nim);
      });

      try {
        const res = await fetch(
          `/api/sessions/${currentSession.id}/attendance?nim=${encodeURIComponent(nim)}`,
          { method: "DELETE" }
        );
        const data = await res.json();
        if (data.success) {
          // Sinkronisasi statistik di latar belakang tanpa memblokir baris
          scheduleBackgroundStatsSync(currentSession.id);
        } else {
          // Rollback HANYA record NIM ini (JANGAN timpa seluruh array)
          if (deletedRecord) {
            const toRestore = deletedRecord;
            setAttendances((prev) => [toRestore, ...prev.filter((a) => a.nim !== nim)]);
          }
          alert(data.error || "Gagal membatalkan presensi");
        }
      } catch {
        // Rollback HANYA record NIM ini (JANGAN timpa seluruh array)
        if (deletedRecord) {
          const toRestore = deletedRecord;
          setAttendances((prev) => [toRestore, ...prev.filter((a) => a.nim !== nim)]);
        }
        alert("Terjadi kesalahan jaringan");
      } finally {
        removePendingNim(nim);
      }
    },
    [currentSession, addPendingNim, removePendingNim, scheduleBackgroundStatsSync]
  );

  const handleMarkAttendedFromDpt = useCallback(
    async (nim: string) => {
      if (!currentSession || pendingNimsRef.current.has(nim)) return;

      const targetStudent = students.find((s) => s.nim === nim);
      const studentName = targetStudent?.name || "Mahasiswa";

      addPendingNim(nim);

      // 0ms Optimistic UI Update: seketika sisipkan objek presensi sementara di paling atas secara sinkron
      const tempScannedAt = getNowWibString();

      const tempAttendance: AttendanceItem = {
        id: `temp-${nim}-${Date.now()}`,
        session_id: currentSession.id,
        nim,
        name: studentName,
        scanned_at: tempScannedAt,
        prodi: targetStudent?.prodi || null,
        angkatan: targetStudent?.angkatan || null,
        fakultas: targetStudent?.fakultas || null,
      };

      // WAJIB gunakan functional state update murni (tidak membaca attendances dari closure)
      setAttendances((prev) => [tempAttendance, ...prev.filter((a) => a.nim !== nim)]);
      playSuccess();

      try {
        const res = await fetch(`/api/sessions/${currentSession.id}/attendance`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nim }),
        });
        const data = await res.json();

        if (data.status === "success") {
          if (data.attendance) {
            const actual: AttendanceItem = {
              id: data.attendance.id,
              session_id: data.attendance.session_id,
              nim: data.attendance.nim,
              name: data.attendance.name || studentName,
              scanned_at: data.attendance.scanned_at || tempScannedAt,
              prodi: data.attendance.prodi || targetStudent?.prodi || null,
              angkatan: data.attendance.angkatan || targetStudent?.angkatan || null,
              fakultas: data.attendance.fakultas || targetStudent?.fakultas || null,
            };
            // Ganti HANYA record dengan NIM terkait
            setAttendances((prev) =>
              prev.map((a) => (a.nim === nim ? actual : a))
            );
          }
          // Sinkronisasi statistik di latar belakang tanpa memblokir baris
          scheduleBackgroundStatsSync(currentSession.id);
        } else if (data.status === "already_attended") {
          playWarning();
          alert(data.message || "Mahasiswa ini sudah tercatat hadir.");
          scheduleBackgroundStatsSync(currentSession.id);
        } else {
          playError();
          // Rollback: hapus HANYA record NIM ini (JANGAN timpa seluruh array)
          setAttendances((prev) => prev.filter((a) => a.nim !== nim));
          alert(data.message || data.error || "Gagal mencatat presensi");
        }
      } catch {
        playError();
        // Rollback: hapus HANYA record NIM ini (JANGAN timpa seluruh array)
        setAttendances((prev) => prev.filter((a) => a.nim !== nim));
        alert("Terjadi kesalahan jaringan");
      } finally {
        removePendingNim(nim);
      }
    },
    [
      currentSession,
      students,
      addPendingNim,
      removePendingNim,
      playSuccess,
      playWarning,
      playError,
      scheduleBackgroundStatsSync,
    ]
  );

  // --- Kontrol siklus hidup sesi (tutup / buka kembali / hapus) ---
  // Sebelumnya endpoint PUT & DELETE /api/sessions/[id] sudah ada tetapi tidak
  // pernah dipanggil dari UI, sehingga sesi tidak bisa ditutup atau dihapus.
  const handleToggleSessionStatus = async (ses: SessionItem) => {
    const nextStatus = ses.status === "active" ? "closed" : "active";
    if (
      nextStatus === "closed" &&
      !confirm(
        `Tutup sesi "${ses.title}"? Setelah ditutup, pencatatan presensi tidak bisa lagi dilakukan pada sesi ini.`
      )
    ) {
      return;
    }
    try {
      setSessionActionPending(true);
      const res = await fetch(`/api/sessions/${ses.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        throw new Error(json.error || "Gagal memperbarui status sesi");
      }
      await loadDashboardData(ses.id, true);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal memperbarui status sesi");
    } finally {
      setSessionActionPending(false);
    }
  };

  const handleDeleteSession = async (ses: SessionItem) => {
    if (ses.locked) {
      alert("Sesi ini adalah sesi tetap dan tidak dapat dihapus.");
      return;
    }
    const total = ses.total_attendance ?? 0;
    const pesan =
      `Hapus sesi "${ses.title}" secara permanen?` +
      (total > 0 ? `\n\n${total} data presensi pada sesi ini akan ikut terhapus.` : "") +
      `\n\nTindakan ini tidak bisa dibatalkan.`;
    if (!confirm(pesan)) return;

    try {
      setSessionActionPending(true);
      const res = await fetch(`/api/sessions/${ses.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        throw new Error(json.error || "Gagal menghapus sesi");
      }
      // Muat ulang tanpa target: server akan memilih sesi lain (atau null).
      setCurrentSession(null);
      setAttendances([]);
      await loadDashboardData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menghapus sesi");
    } finally {
      setSessionActionPending(false);
    }
  };

  const totalHadir = attendances.length;

  const filteredAttendances = useMemo(() => {
    const q = debouncedSearch.toLowerCase().trim();
    if (!q) return attendances;
    return attendances.filter(
      (att) =>
        att.nim.toLowerCase().includes(q) ||
        att.name.toLowerCase().includes(q) ||
        (att.prodi || getProdiFromNim(att.nim)).toLowerCase().includes(q) ||
        (att.fakultas || "").toLowerCase().includes(q)
    );
  }, [attendances, debouncedSearch]);

  const attendedNims = useMemo(() => new Set(attendances.map((a) => a.nim)), [attendances]);

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <main className="max-w-7xl mx-auto flex flex-col">
        {/* Area Judul Dasbor */}
        <h1 className="sr-only text-2xl font-bold tracking-tight text-stone-900">
          Dasbor Presensi
        </h1>

        {/* Lapisan Atas: Kontrol Sesi */}
        <SessionBar
          sessions={sessions}
          currentSession={currentSession}
          onSelectSession={(ses) => {
            if (ses.id === currentSession?.id) return;
            // Batalkan sinkron delta sesi lama agar barisnya tidak tercampur.
            if (statsSyncTimerRef.current) clearTimeout(statsSyncTimerRef.current);
            latestScannedAtRef.current = "";
            setCurrentSession(ses);
            setAttendances([]);
            loadDashboardData(ses.id);
          }}
          onOpenNewSessionModal={() => setShowNewSessionModal(true)}
          onCloseSession={handleToggleSessionStatus}
          onReopenSession={handleToggleSessionStatus}
          onDeleteSession={handleDeleteSession}
          sessionActionPending={sessionActionPending}
        />

        {/* Ringkasan Metrik */}
        <div className="mb-8">
          <SummaryMetrics
            totalHadir={totalHadir}
            totalDpt={totalDpt}
            loading={loading}
          />
        </div>

        {/* Lapisan Bawah: Kontainer Tabel Utama Terpadu */}
        <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg overflow-visible mb-8 flex flex-col">
          <TableToolbar
            activeTab={activeTab}
            onTabChange={(tab) => {
              setActiveTab(tab);
              if (tab === "dpt") loadStudents(debouncedSearch, currentSession?.id);
            }}
            attendanceCount={filteredAttendances.length}
            dptCount={totalDpt}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onClearSearch={() => setSearchQuery("")}
            currentSessionId={currentSession?.id}
            onOpenImportModal={() => setShowImportModal(true)}
            onRefresh={() => {
              loadDashboardData(currentSession?.id);
              if (activeTab === "dpt") loadStudents(debouncedSearch, currentSession?.id);
            }}
            isRefreshing={refreshing || loadingStudents}
            audioMuted={muted}
            onToggleAudio={toggleMute}
          />

          {activeTab === "attendance" ? (
            <AttendanceTable
              attendances={filteredAttendances}
              sessionId={currentSession?.id || ""}
              isClosed={currentSession?.status === "closed"}
              onDeleteAttendance={handleDeleteAttendance}
              pendingNims={pendingNims}
            />
          ) : (
            <DptTable
              students={students}
              attendedNims={attendedNims}
              currentSessionStatus={currentSession?.status}
              loading={loadingStudents}
              onMarkAttended={handleMarkAttendedFromDpt}
              onCancelAttendance={handleDeleteAttendance}
              pendingNims={pendingNims}
            />
          )}
        </div>
      </main>

      <ImportAttendanceModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        sessionId={currentSession?.id}
        sessionTitle={currentSession?.title}
        isClosed={currentSession?.status === "closed"}
        onSuccess={() => {
          loadDashboardData(currentSession?.id, true);
          if (activeTab === "dpt") loadStudents(debouncedSearch, currentSession?.id);
        }}
      />
      <CreateSessionModal
        isOpen={showNewSessionModal}
        onClose={() => setShowNewSessionModal(false)}
        onSuccess={(newId) => loadDashboardData(newId)}
      />
    </div>
  );
}
