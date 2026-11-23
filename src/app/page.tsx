"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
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

  const loadDashboardData = useCallback(async (targetSessionId?: string, isSilent = false) => {
    try {
      if (!isSilent) setRefreshing(true);
      const res = await fetch("/api/dashboard/stats" + (targetSessionId ? `?sessionId=${targetSessionId}` : ""));
      const json = await res.json();
      if (json.sessions || json.allSessions) setSessions(json.sessions || json.allSessions || []);
      if (json.currentSession) setCurrentSession(json.currentSession);
      if (json.metrics?.totalDpt !== undefined) setTotalDpt(json.metrics.totalDpt);
      if (json.attendances) {
        setAttendances(
          json.attendances.map((a: RawAttendance) => ({
            id: a.id,
            session_id: a.session_id,
            nim: a.nim,
            name: a.name || a.student_name || "Mahasiswa",
            scanned_at: a.scanned_at,
            prodi: a.prodi,
            angkatan: a.angkatan,
            fakultas: a.fakultas,
          }))
        );
      }
    } catch (err) {
      console.error("Gagal memuat data dashboard:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadStudents = useCallback(async (query = "", sessionId?: string) => {
    try {
      setLoadingStudents(true);
      const params = new URLSearchParams({ limit: "100" });
      if (query.trim()) params.set("q", query.trim());
      if (sessionId) params.set("sessionId", sessionId);
      const res = await fetch(`/api/students?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) setStudents(json.data);
    } catch (err) {
      console.error("Gagal memuat mahasiswa:", err);
    } finally {
      setLoadingStudents(false);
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

  const handleDeleteAttendance = async (nim: string) => {
    if (!currentSession) return;
    try {
      const res = await fetch(`/api/sessions/${currentSession.id}/attendance?nim=${encodeURIComponent(nim)}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setAttendances((prev) => prev.filter((a) => a.nim !== nim));
        loadDashboardData(currentSession.id, true);
      } else {
        alert(data.error || "Gagal membatalkan presensi");
      }
    } catch {
      alert("Terjadi kesalahan jaringan");
    }
  };

  const handleMarkAttendedFromDpt = async (nim: string) => {
    if (!currentSession) return;
    try {
      const res = await fetch(`/api/sessions/${currentSession.id}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nim }),
      });
      const data = await res.json();
      if (data.status === "success") {
        playSuccess();
        loadDashboardData(currentSession.id, true);
      } else if (data.status === "already_attended") {
        playWarning();
        alert("Mahasiswa ini sudah tercatat hadir.");
      } else {
        playError();
        alert(data.message || data.error || "Gagal mencatat presensi");
      }
    } catch {
      playError();
      alert("Terjadi kesalahan jaringan");
    }
  };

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
        getProdiFromNim(att.nim).toLowerCase().includes(q)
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
            setCurrentSession(ses);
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
        <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg overflow-hidden mb-8 flex flex-col">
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
            />
          ) : (
            <DptTable
              students={students}
              attendedNims={attendedNims}
              currentSessionStatus={currentSession?.status}
              loading={loadingStudents}
              onMarkAttended={handleMarkAttendedFromDpt}
              onCancelAttendance={handleDeleteAttendance}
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
