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
  AddStudentModal,
  ImportStudentsModal,
  CreateSessionModal,
  type SessionItem,
  type AttendanceItem,
} from "@/components/dashboard";
import { getProdiFromNim } from "@/lib/nim-utils";

type StudentRecord = { id: string; nim: string; name: string; created_at?: string };
type RawAttendance = { id: string; session_id: string; nim: string; name?: string; student_name?: string; scanned_at: string };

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

  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showNewSessionModal, setShowNewSessionModal] = useState(false);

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

  const loadStudents = useCallback(async () => {
    try {
      setLoadingStudents(true);
      const res = await fetch("/api/students");
      const json = await res.json();
      if (json.success && json.data) setStudents(json.data);
    } catch (err) {
      console.error("Gagal memuat mahasiswa:", err);
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    if (activeTab === "dpt" && students.length === 0) loadStudents();
  }, [activeTab, students.length, loadStudents]);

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

  const totalHadir = attendances.length;
  const belumHadir = Math.max(0, totalDpt - totalHadir);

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

  const filteredStudents = useMemo(() => {
    const q = debouncedSearch.toLowerCase().trim();
    if (!q) return students;
    return students.filter(
      (st) =>
        st.nim.toLowerCase().includes(q) ||
        st.name.toLowerCase().includes(q) ||
        getProdiFromNim(st.nim).toLowerCase().includes(q)
    );
  }, [students, debouncedSearch]);

  const attendedNims = useMemo(() => new Set(attendances.map((a) => a.nim)), [attendances]);

  return (
    <div className="min-h-screen bg-stone-100 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <main className="max-w-7xl mx-auto flex flex-col">
        {/* Area Judul Dasbor */}
        <h1 className="sr-only text-2xl font-bold tracking-tight text-stone-900">
          Dasbor Presensi
        </h1>

        {/* Lapisan Atas: Kontrol Sesi & Aksi Workstation */}
        <SessionBar
          sessions={sessions}
          currentSession={currentSession}
          onSelectSession={(ses) => {
            setCurrentSession(ses);
            loadDashboardData(ses.id);
          }}
          onOpenNewSessionModal={() => setShowNewSessionModal(true)}
        />

        {/* Lapisan Tengah: Ringkasan Metrik 3 Kolom */}
        <SummaryMetrics
          totalHadir={totalHadir}
          totalDpt={totalDpt}
          belumHadir={belumHadir}
          loading={loading}
        />

        {/* Lapisan Bawah: Kontainer Tabel Utama Terpadu */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden mb-8 flex flex-col">
          <TableToolbar
            activeTab={activeTab}
            onTabChange={(tab) => {
              setActiveTab(tab);
              if (tab === "dpt" && students.length === 0) loadStudents();
            }}
            attendanceCount={filteredAttendances.length}
            dptCount={totalDpt}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onClearSearch={() => setSearchQuery("")}
            currentSessionId={currentSession?.id}
            onOpenAddModal={() => setShowAddModal(true)}
            onOpenImportModal={() => setShowImportModal(true)}
            onRefresh={() => {
              loadDashboardData(currentSession?.id);
              if (activeTab === "dpt") loadStudents();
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
              students={filteredStudents}
              attendedNims={attendedNims}
              currentSessionStatus={currentSession?.status}
              loading={loadingStudents}
              onMarkAttended={handleMarkAttendedFromDpt}
              onCancelAttendance={handleDeleteAttendance}
            />
          )}
        </div>
      </main>

      <AddStudentModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => { loadStudents(); loadDashboardData(currentSession?.id, true); }}
      />
      <ImportStudentsModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={(count) => { alert(`Berhasil import ${count} data mahasiswa!`); loadStudents(); loadDashboardData(currentSession?.id); }}
      />
      <CreateSessionModal
        isOpen={showNewSessionModal}
        onClose={() => setShowNewSessionModal(false)}
        onSuccess={(newId) => loadDashboardData(newId)}
      />
    </div>
  );
}
