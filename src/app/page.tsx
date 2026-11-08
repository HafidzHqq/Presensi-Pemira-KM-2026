"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  FileSpreadsheet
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

interface DashboardMetrics {
  totalDpt: number;
  votedCount: number;
  verifiedCount: number;
  unverifiedCount: number;
  verifiedNotVoted: number;
  participationRate: number;
}

interface AngkatanStat {
  label: string;
  year: string;
  count: number;
  total: number;
  percentage: number;
}

interface HourlyPoint {
  hour: string;
  count: number;
  cumulative: number;
}

interface VerificationRow {
  id: string;
  nim: string;
  name: string;
  prodi: string;
  time: string;
  status: "Menunggu" | "Perlu perbaikan" | "Terverifikasi";
  isAttended: boolean;
}

interface AdminProfile {
  id: string;
  name: string;
  email: string;
}

export default function DebatPublikDashboard() {
  const router = useRouter();

  // State
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalDpt: 4800,
    votedCount: 3120,
    verifiedCount: 4560,
    unverifiedCount: 240,
    verifiedNotVoted: 1440,
    participationRate: 65,
  });
  const [currentSession, setCurrentSession] = useState<SessionInfo | null>(null);
  const [allSessions, setAllSessions] = useState<SessionInfo[]>([]);
  const [angkatanStats, setAngkatanStats] = useState<AngkatanStat[]>([
    { label: "Angkatan 2022", year: "2022", count: 840, total: 1200, percentage: 70 },
    { label: "Angkatan 2023", year: "2023", count: 816, total: 1200, percentage: 68 },
    { label: "Angkatan 2024", year: "2024", count: 768, total: 1200, percentage: 64 },
    { label: "Angkatan 2025", year: "2025", count: 696, total: 1200, percentage: 58 },
  ]);
  const [hourlyPoints, setHourlyPoints] = useState<HourlyPoint[]>([
    { hour: "08.00", count: 200, cumulative: 200 },
    { hour: "09.00", count: 500, cumulative: 700 },
    { hour: "10.00", count: 800, cumulative: 1500 },
    { hour: "11.00", count: 700, cumulative: 2200 },
    { hour: "12.00", count: 400, cumulative: 2600 },
    { hour: "13.00", count: 320, cumulative: 2920 },
    { hour: "14.00", count: 200, cumulative: 3120 },
  ]);
  const [verificationRows, setVerificationRows] = useState<VerificationRow[]>([
    {
      id: "1",
      nim: "123140018",
      name: "Nadia Putri",
      prodi: "Teknik Informatika",
      time: "13.58 WIB",
      status: "Menunggu",
      isAttended: false,
    },
    {
      id: "2",
      nim: "122120045",
      name: "Rizky Pratama",
      prodi: "Teknik Geofisika",
      time: "13.55 WIB",
      status: "Menunggu",
      isAttended: false,
    },
    {
      id: "3",
      nim: "124250032",
      name: "Aulia Rahma",
      prodi: "Teknik Lingkungan",
      time: "13.52 WIB",
      status: "Perlu perbaikan",
      isAttended: false,
    },
    {
      id: "4",
      nim: "125160024",
      name: "Dimas Saputra",
      prodi: "Matematika",
      time: "13.49 WIB",
      status: "Menunggu",
      isAttended: false,
    },
  ]);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);

  // Modals & Popups
  const [selectedStudentForReview, setSelectedStudentForReview] = useState<VerificationRow | null>(null);
  const [selectedStudentForKtm, setSelectedStudentForKtm] = useState<VerificationRow | null>(null);
  const [isQuickVerifyOpen, setIsQuickVerifyOpen] = useState(false);
  const [quickNim, setQuickNim] = useState("");
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [sessionDropdownOpen, setSessionDropdownOpen] = useState(false);

  // Fetch data from backend
  const fetchDashboardData = async (sessId?: string) => {
    try {
      setLoading(true);
      const url = sessId ? `/api/dashboard/stats?sessionId=${sessId}` : "/api/dashboard/stats";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Gagal memuat statistik");
      const data = await res.json();

      if (data.success) {
        if (data.metrics) {
          setMetrics(data.metrics);
        }
        if (data.currentSession) {
          setCurrentSession(data.currentSession);
        }
        if (data.allSessions) {
          setAllSessions(data.allSessions);
        }
        if (data.angkatanStats && data.angkatanStats.length > 0) {
          setAngkatanStats(data.angkatanStats);
        }
        if (data.hourlyParticipation && data.hourlyParticipation.length > 0) {
          setHourlyPoints(data.hourlyParticipation);
        }
        if (data.recentVerifications && data.recentVerifications.length > 0) {
          setVerificationRows(data.recentVerifications);
        }
      }
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Fetch Admin Info
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.admin) {
          setAdmin(data.admin);
        }
      })
      .catch(() => {});
  }, []);

  const showToast = (type: "success" | "error" | "info", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleLogout = async () => {
    if (!confirm("Keluar dari panel dashboard panitia?")) return;
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    }
  };

  // Perform quick verification / attendance
  const executeVerify = async (nim: string, studentName?: string) => {
    if (!currentSession) {
      showToast("error", "Tidak ada sesi acara debat yang aktif.");
      return;
    }
    setVerifyLoading(true);
    try {
      const res = await fetch(`/api/sessions/${currentSession.id}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nim, allowAutoRegisterName: studentName }),
      });
      const result = await res.json();

      if (res.ok && result.status === "success") {
        playSuccessSound();
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 },
        });
        showToast("success", `KTM ${result.student.name} (${result.student.nim}) berhasil diverifikasi & tercatat hadir.`);
        setSelectedStudentForReview(null);
        setIsQuickVerifyOpen(false);
        setQuickNim("");
        // Refresh dashboard
        fetchDashboardData(currentSession.id);
      } else if (result.status === "already_attended") {
        playWarningSound();
        showToast("info", result.message || "Peserta sudah presensi sebelumnya.");
      } else {
        playErrorSound();
        showToast("error", result.error || result.message || "Gagal mencatat presensi peserta.");
      }
    } catch (err: unknown) {
      playErrorSound();
      showToast("error", err instanceof Error ? err.message : "Terjadi kendala jaringan.");
    } finally {
      setVerifyLoading(false);
    }
  };

  // Download Attendance CSV
  const handleDownloadReport = () => {
    if (!currentSession) {
      showToast("error", "Belum ada sesi acara debat yang aktif.");
      return;
    }
    window.open(`/api/sessions/${currentSession.id}/attendance?format=csv`, "_blank");
  };

  // Calculate initials
  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (name.substring(0, 2) || "M").toUpperCase();
  };

  // Format number
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("id-ID").format(num);
  };

  // Calculate SVG curve for Hourly Chart
  const chartHeight = 145;
  const chartWidth = 786;
  const maxVote = Math.max(...hourlyPoints.map((p) => p.cumulative), metrics.votedCount, 10);
  const svgPoints = hourlyPoints.map((p, i) => {
    const x = (i / Math.max(1, hourlyPoints.length - 1)) * chartWidth;
    const y = chartHeight - (p.cumulative / maxVote) * (chartHeight - 20) - 10;
    return { x, y, ...p };
  });

  const pathD = svgPoints.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cp1x = prev.x + (pt.x - prev.x) / 2;
    const cp1y = prev.y;
    const cp2x = prev.x + (pt.x - prev.x) / 2;
    const cp2y = pt.y;
    return `${acc} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pt.x} ${pt.y}`;
  }, "");

  const areaD = `${pathD} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z`;

  // Status distributions
  const totalDptCalc = metrics.totalDpt > 0 ? metrics.totalDpt : 1;
  const votedPct = Math.round((metrics.votedCount / totalDptCalc) * 100);
  const verifiedNotVotedPct = Math.round((metrics.verifiedNotVoted / totalDptCalc) * 100);
  const unverifiedPct = Math.max(0, 100 - votedPct - verifiedNotVotedPct);

  return (
    <div className="w-full min-h-screen bg-[#F6F7FB] flex flex-col justify-start items-center">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-3 transition-all ${
            toastMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : toastMessage.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : "bg-indigo-50 border-indigo-200 text-indigo-900"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : toastMessage.type === "error" ? (
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          ) : (
            <Check className="w-5 h-5 text-indigo-600" />
          )}
          <span className="text-xs font-semibold">{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Container - Exact 1440 Structure matching user design */}
      <div
        style={{
          width: "100%",
          maxWidth: 1440,
          minHeight: 1150,
          background: "#F6F7FB",
          overflow: "hidden",
          flexDirection: "column",
          justifyContent: "flex-start",
          alignItems: "flex-start",
          display: "inline-flex",
        }}
      >
        {/* Top Navbar */}
        <div
          style={{
            alignSelf: "stretch",
            height: 80,
            paddingLeft: 48,
            paddingRight: 48,
            background: "white",
            overflow: "visible",
            borderBottom: "1px #E7EBF2 solid",
            justifyContent: "space-between",
            alignItems: "center",
            display: "inline-flex",
          }}
        >
          {/* Logo / Brand */}
          <Link href="/" style={{ overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 12, display: "flex", textDecoration: "none" }}>
            <div style={{ width: 4, height: 34, background: "#5145D8", borderRadius: 2 }} />
            <div style={{ overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 3, display: "inline-flex" }}>
              <div style={{ color: "#17223B", fontSize: 14, fontFamily: "Inter", fontWeight: "800", letterSpacing: 0.8, wordWrap: "break-word" }}>
                DEBAT PUBLIK
              </div>
              <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "600", letterSpacing: 2.2, wordWrap: "break-word" }}>
                KM ITERA
              </div>
            </div>
          </Link>

          {/* Navigation Links */}
          <div style={{ overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 6, display: "flex" }}>
            <Link
              href="/"
              style={{
                height: 38,
                paddingLeft: 13,
                paddingRight: 13,
                background: "#EFEDFF",
                borderRadius: 8,
                justifyContent: "flex-start",
                alignItems: "center",
                gap: 8,
                display: "flex",
                textDecoration: "none",
              }}
            >
              <div style={{ width: 16, height: 16, position: "relative", overflow: "hidden" }}>
                <div style={{ width: 12, height: 12, left: 2, top: 2, position: "absolute", outline: "1.70px #5145D8 solid", outlineOffset: "-0.85px" }} />
              </div>
              <div style={{ color: "#5145D8", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>Dashboard</div>
            </Link>

            <Link
              href="/students"
              style={{
                height: 38,
                paddingLeft: 13,
                paddingRight: 13,
                background: "white",
                borderRadius: 8,
                justifyContent: "flex-start",
                alignItems: "center",
                gap: 8,
                display: "flex",
                textDecoration: "none",
              }}
              className="hover:bg-slate-50 transition-colors"
            >
              <div style={{ width: 16, height: 16, position: "relative", overflow: "hidden" }}>
                <div style={{ width: 13.33, height: 12, left: 1.33, top: 2, position: "absolute", outline: "1.70px #748096 solid", outlineOffset: "-0.85px" }} />
              </div>
              <div style={{ color: "#748096", fontSize: 12, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>Data peserta</div>
            </Link>

            <button
              onClick={() => {
                if (currentSession) {
                  router.push(`/session/${currentSession.id}`);
                } else {
                  setIsQuickVerifyOpen(true);
                }
              }}
              style={{
                height: 38,
                paddingLeft: 13,
                paddingRight: 13,
                background: "white",
                borderRadius: 8,
                justifyContent: "flex-start",
                alignItems: "center",
                gap: 8,
                display: "flex",
                border: "none",
                cursor: "pointer",
              }}
              className="hover:bg-slate-50 transition-colors"
            >
              <div style={{ width: 16, height: 16, position: "relative", overflow: "hidden" }}>
                <div style={{ width: 13.34, height: 13.33, left: 1.33, top: 1.34, position: "absolute", outline: "1.70px #748096 solid", outlineOffset: "-0.85px" }} />
              </div>
              <div style={{ color: "#748096", fontSize: 12, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>Presensi KTM</div>
            </button>

            <button
              onClick={() => {
                const rekapEl = document.getElementById("rekap-section");
                if (rekapEl) rekapEl.scrollIntoView({ behavior: "smooth" });
              }}
              style={{
                height: 38,
                paddingLeft: 13,
                paddingRight: 13,
                background: "white",
                borderRadius: 8,
                justifyContent: "flex-start",
                alignItems: "center",
                gap: 8,
                display: "flex",
                border: "none",
                cursor: "pointer",
              }}
              className="hover:bg-slate-50 transition-colors"
            >
              <div style={{ width: 16, height: 16, position: "relative", overflow: "hidden" }}>
                <div style={{ width: 13.33, height: 12, left: 1.33, top: 2, position: "absolute", outline: "1.70px #748096 solid", outlineOffset: "-0.85px" }} />
              </div>
              <div style={{ color: "#748096", fontSize: 12, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>Rekap presensi</div>
            </button>
          </div>

          {/* User & Session Switcher Info */}
          <div style={{ overflow: "visible", justifyContent: "flex-start", alignItems: "center", gap: 14, display: "flex", position: "relative" }}>
            <button
              onClick={() => fetchDashboardData(currentSession?.id)}
              title="Perbarui data"
              className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-indigo-600" : ""}`} />
            </button>

            <div style={{ width: 1, height: 28, background: "#E7EBF2" }} />

            <div
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="cursor-pointer flex items-center gap-2 select-none"
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  background: "#EFEDFF",
                  overflow: "hidden",
                  borderRadius: 100,
                  justifyContent: "center",
                  alignItems: "center",
                  display: "flex",
                }}
              >
                <div style={{ color: "#5145D8", fontSize: 11, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                  {admin ? getInitials(admin.name) : "AP"}
                </div>
              </div>
              <div style={{ overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 3, display: "inline-flex" }}>
                <div style={{ color: "#17223B", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                  {admin?.name || "Admin Panitia"}
                </div>
                <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  {admin?.email || "Administrator"}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
            </div>

            {/* User Dropdown */}
            {userDropdownOpen && (
              <div className="absolute right-0 top-14 w-48 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-800">{admin?.name || "Admin Panitia"}</p>
                  <p className="text-[10px] text-slate-400 truncate">{admin?.email}</p>
                </div>
                <Link
                  href="/students"
                  className="flex items-center gap-2 px-4 py-2 text-xs text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  Data Peserta Terdaftar
                </Link>
                {currentSession && (
                  <Link
                    href={`/session/${currentSession.id}`}
                    className="flex items-center gap-2 px-4 py-2 text-xs text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                    Meja Presensi Acara
                  </Link>
                )}
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors text-left"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar dari Sistem
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Dashboard Content */}
        <div
          style={{
            alignSelf: "stretch",
            paddingTop: 30,
            paddingBottom: 48,
            paddingLeft: 48,
            paddingRight: 48,
            overflow: "hidden",
            flexDirection: "column",
            justifyContent: "flex-start",
            alignItems: "flex-start",
            gap: 24,
            display: "flex",
          }}
        >
          {/* Top Section */}
          <div style={{ alignSelf: "stretch", overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 22, display: "flex" }}>
            {/* Title & Actions Row */}
            <div style={{ alignSelf: "stretch", overflow: "visible", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
              <div style={{ overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 7, display: "inline-flex" }}>
                <div style={{ color: "#17223B", fontSize: 27, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                  Dashboard panitia
                </div>
                <div style={{ color: "#748096", fontSize: 13, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  Kelola registrasi, verifikasi identitas KTM, dan pantau kehadiran peserta debat dalam satu ruang.
                </div>
              </div>

              {/* Action buttons on top right */}
              <div style={{ overflow: "visible", justifyContent: "flex-start", alignItems: "center", gap: 10, display: "flex", position: "relative" }}>
                {/* Session Selector / Simulation Mode */}
                <div className="relative">
                  <button
                    onClick={() => setSessionDropdownOpen(!sessionDropdownOpen)}
                    style={{
                      paddingLeft: 12,
                      paddingRight: 12,
                      paddingTop: 7,
                      paddingBottom: 7,
                      background: "#EFEDFF",
                      borderRadius: 100,
                      justifyContent: "flex-start",
                      alignItems: "center",
                      gap: 6,
                      display: "flex",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ width: 6, height: 6, background: "#5145D8", borderRadius: 9999 }} />
                    <div style={{ color: "#5145D8", fontSize: 11, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                      {currentSession?.title || "Mode simulasi"}
                    </div>
                    <ChevronDown className="w-3 h-3 text-[#5145D8]" />
                  </button>

                  {sessionDropdownOpen && allSessions.length > 0 && (
                    <div className="absolute right-0 top-10 w-64 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50">
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Pilih Sesi Debat
                      </div>
                      {allSessions.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => {
                            setCurrentSession(s);
                            fetchDashboardData(s.id);
                            setSessionDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                            s.id === currentSession?.id ? "bg-indigo-50 text-indigo-700 font-semibold" : "text-slate-700"
                          }`}
                        >
                          <span className="truncate">{s.title}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{s.total_attendance} hadir</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Unduh Laporan */}
                <button
                  onClick={handleDownloadReport}
                  style={{
                    height: 38,
                    paddingLeft: 14,
                    paddingRight: 14,
                    background: "white",
                    borderRadius: 8,
                    outline: "1px #E7EBF2 solid",
                    outlineOffset: "-1px",
                    justifyContent: "flex-start",
                    alignItems: "center",
                    gap: 8,
                    display: "flex",
                    border: "none",
                    cursor: "pointer",
                  }}
                  className="hover:bg-slate-50 transition-colors active:scale-95"
                >
                  <Download className="w-4 h-4 text-[#5145D8]" />
                  <div style={{ color: "#17223B", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    Unduh laporan
                  </div>
                </button>
              </div>
            </div>

            {/* Hero Card with Exact Colors & Graphic */}
            <div
              style={{
                alignSelf: "stretch",
                height: 164,
                paddingLeft: 26,
                paddingRight: 26,
                background: "linear-gradient(117deg, #39318B 0%, #191F43 100%)",
                overflow: "hidden",
                borderRadius: 16,
                justifyContent: "flex-start",
                alignItems: "center",
                gap: 30,
                display: "inline-flex",
                boxShadow: "0 10px 25px -5px rgba(57, 49, 139, 0.25)",
              }}
            >
              {/* Left text */}
              <div style={{ flex: "1 1 0", overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 12, display: "inline-flex" }}>
                <div style={{ overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 8, display: "inline-flex" }}>
                  <div style={{ width: 6, height: 6, background: "#88D4B5", borderRadius: 9999 }} className="animate-pulse" />
                  <div style={{ color: "#A9E0CB", fontSize: 10, fontFamily: "Inter", fontWeight: "700", letterSpacing: 1.2, wordWrap: "break-word" }}>
                    DEBAT PUBLIK BERLANGSUNG
                  </div>
                </div>
                <div style={{ alignSelf: "stretch", color: "white", fontSize: 25, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                  Debat Terbuka Calon Pemimpin KM ITERA.
                </div>
                <div style={{ alignSelf: "stretch", color: "#C8C8EB", fontSize: 12, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  Pastikan seluruh peserta terverifikasi dengan tertib dan absensi tercatat langsung di sistem.
                </div>
                <div style={{ overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 16, display: "inline-flex" }}>
                  <div style={{ color: "#C8C8EB", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    Debat Capresma &amp; Cawapresma
                  </div>
                  <div style={{ width: 3, height: 3, background: "#C8C8EB", borderRadius: 9999 }} />
                  <div style={{ color: "#C8C8EB", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    Institut Teknologi Sumatera • Aula Utama / GKU
                  </div>
                </div>
              </div>

              {/* Graphic illustration */}
              <div style={{ width: 246, height: 146, position: "relative", overflow: "hidden", justifyContent: "flex-start", alignItems: "flex-start", display: "flex" }}>
                <div style={{ width: 146, height: 146, left: 42, top: 0, position: "absolute", borderRadius: 9999, border: "1px rgba(255, 255, 255, 0.08) solid" }} />
                <div style={{ width: 102, height: 102, left: 64, top: 22, position: "absolute", borderRadius: 9999, border: "1px rgba(255, 255, 255, 0.08) solid" }} />
                <div style={{ width: 144, height: 79, left: 50, top: 63, position: "absolute" }} />
                <div style={{ width: 144, height: 42, left: 50, top: 63, position: "absolute", background: "#A8A4EE", borderRadius: "8px 8px 0 0" }} />
                <div style={{ width: 74, height: 58, left: 50, top: 84, position: "absolute", background: "#716AC9" }} />
                <div style={{ width: 70, height: 58, left: 124, top: 84, position: "absolute", background: "#5550A4" }} />
                <div style={{ width: 56, height: 4, left: 94, top: 82, position: "absolute", transform: "rotate(-16deg)", transformOrigin: "top left", background: "#202054", borderRadius: 2 }} />
                <div
                  style={{
                    width: 61,
                    height: 72,
                    left: 90,
                    top: 13,
                    position: "absolute",
                    transform: "rotate(-12deg)",
                    transformOrigin: "top left",
                    background: "#F4F2FF",
                    overflow: "hidden",
                    borderRadius: 6,
                    flexDirection: "column",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 8,
                    display: "inline-flex",
                    boxShadow: "0 8px 16px rgba(0,0,0,0.2)",
                  }}
                >
                  <div style={{ width: 32, height: 32, background: "#EAF7F1", overflow: "hidden", borderRadius: 6, justifyContent: "center", alignItems: "center", display: "inline-flex" }}>
                    <CheckCircle2 className="w-5 h-5 text-[#178267]" />
                  </div>
                  <div style={{ width: 31, height: 9, background: "#C6C1EB", borderRadius: 2 }} />
                </div>
                <div style={{ width: 7, height: 7, left: 204, top: 37, position: "absolute", background: "#A9E0CB", borderRadius: 9999 }} />
              </div>

              {/* Right CTA */}
              <div style={{ width: 220, overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 12, display: "inline-flex" }}>
                <button
                  onClick={() => {
                    if (currentSession) {
                      router.push(`/session/${currentSession.id}`);
                    } else {
                      setIsQuickVerifyOpen(true);
                    }
                  }}
                  style={{
                    height: 42,
                    paddingLeft: 16,
                    paddingRight: 16,
                    background: "white",
                    borderRadius: 10,
                    justifyContent: "flex-start",
                    alignItems: "center",
                    gap: 8,
                    display: "inline-flex",
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  }}
                  className="hover:bg-indigo-50 transition-all hover:scale-105 active:scale-95"
                >
                  <CreditCard className="w-4 h-4 text-[#5145D8]" />
                  <div style={{ color: "#5145D8", fontSize: 13, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                    Presensi KTM peserta
                  </div>
                </button>
                <div style={{ overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 6, display: "inline-flex" }}>
                  <Clock className="w-3.5 h-3.5 text-[#C8C8EB]" />
                  <div style={{ color: "#C8C8EB", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    {formatNumber(metrics.unverifiedCount)} peserta belum presensi
                  </div>
                </div>
              </div>
            </div>

            {/* Metric Cards (Row 1) */}
            <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "flex-start", gap: 16, display: "inline-flex" }}>
              {/* Card 1: Total Target Peserta */}
              <div
                style={{
                  flex: "1 1 0",
                  height: 116,
                  padding: 18,
                  background: "white",
                  overflow: "hidden",
                  borderRadius: 12,
                  outline: "1px #E7EBF2 solid",
                  outlineOffset: "-1px",
                  flexDirection: "column",
                  justifyContent: "flex-start",
                  alignItems: "flex-start",
                  gap: 10,
                  display: "inline-flex",
                }}
              >
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                  <div style={{ color: "#748096", fontSize: 12, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    Target peserta terdaftar
                  </div>
                  <div style={{ width: 32, height: 32, background: "#EFEDFF", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Users className="w-4 h-4 text-[#5145D8]" />
                  </div>
                </div>
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "baseline", gap: 12, display: "inline-flex" }}>
                  <div style={{ color: "#17223B", fontSize: 29, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                    {formatNumber(metrics.totalDpt)}
                  </div>
                </div>
                <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  Mahasiswa dalam daftar target peserta
                </div>
              </div>

              {/* Card 2: Peserta Terverifikasi */}
              <div
                style={{
                  flex: "1 1 0",
                  height: 116,
                  padding: 18,
                  background: "white",
                  overflow: "hidden",
                  borderRadius: 12,
                  outline: "1px #E7EBF2 solid",
                  outlineOffset: "-1px",
                  flexDirection: "column",
                  justifyContent: "flex-start",
                  alignItems: "flex-start",
                  gap: 10,
                  display: "inline-flex",
                }}
              >
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                  <div style={{ color: "#748096", fontSize: 12, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    Peserta terverifikasi
                  </div>
                  <div style={{ width: 32, height: 32, background: "#EAF7F1", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <CheckCircle2 className="w-4 h-4 text-[#178267]" />
                  </div>
                </div>
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "baseline", gap: 12, display: "inline-flex" }}>
                  <div style={{ color: "#17223B", fontSize: 29, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                    {formatNumber(metrics.verifiedCount)}
                  </div>
                </div>
                <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  {Math.round((metrics.verifiedCount / totalDptCalc) * 100)}% terdaftar • {formatNumber(metrics.unverifiedCount)} belum hadir
                </div>
              </div>

              {/* Card 3: Sudah Hadir di Aula */}
              <div
                style={{
                  flex: "1 1 0",
                  height: 116,
                  padding: 18,
                  background: "white",
                  overflow: "hidden",
                  borderRadius: 12,
                  outline: "1px #E7EBF2 solid",
                  outlineOffset: "-1px",
                  flexDirection: "column",
                  justifyContent: "flex-start",
                  alignItems: "flex-start",
                  gap: 10,
                  display: "inline-flex",
                }}
              >
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                  <div style={{ color: "#748096", fontSize: 12, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    Sudah hadir di aula
                  </div>
                  <div style={{ width: 32, height: 32, background: "#EFEDFF", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShieldCheck className="w-4 h-4 text-[#5145D8]" />
                  </div>
                </div>
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "baseline", gap: 12, display: "inline-flex" }}>
                  <div style={{ color: "#17223B", fontSize: 29, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                    {formatNumber(metrics.votedCount)}
                  </div>
                </div>
                <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  {formatNumber(metrics.verifiedNotVoted)} peserta terdaftar belum masuk aula
                </div>
              </div>

              {/* Card 4: Tingkat Kehadiran */}
              <div
                style={{
                  flex: "1 1 0",
                  height: 116,
                  padding: 18,
                  background: "white",
                  overflow: "hidden",
                  borderRadius: 12,
                  outline: "1px #E7EBF2 solid",
                  outlineOffset: "-1px",
                  flexDirection: "column",
                  justifyContent: "flex-start",
                  alignItems: "flex-start",
                  gap: 10,
                  display: "inline-flex",
                }}
              >
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                  <div style={{ color: "#748096", fontSize: 12, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    Tingkat kehadiran
                  </div>
                  <div style={{ width: 32, height: 32, background: "#EAF7F1", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div style={{ color: "#178267", fontSize: 12, fontWeight: "700" }}>%</div>
                  </div>
                </div>
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "baseline", gap: 12, display: "inline-flex" }}>
                  <div style={{ color: "#17223B", fontSize: 29, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                    {metrics.participationRate}%
                  </div>
                  <div style={{ color: "#178267", fontSize: 11, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    kehadiran
                  </div>
                </div>
                <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  {formatNumber(metrics.votedCount)} dari {formatNumber(metrics.totalDpt)} target peserta
                </div>
              </div>
            </div>
          </div>

          {/* Middle Row: Charts & Angkatan */}
          <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "flex-start", gap: 24, display: "inline-flex" }}>
            {/* Left: Kehadiran Peserta Per Jam */}
            <div
              style={{
                width: 884,
                height: 280,
                padding: 22,
                background: "white",
                overflow: "hidden",
                borderRadius: 12,
                outline: "1px #E7EBF2 solid",
                outlineOffset: "-1px",
                flexDirection: "column",
                justifyContent: "flex-start",
                alignItems: "flex-start",
                gap: 18,
                display: "inline-flex",
              }}
            >
              <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                <div style={{ overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 5, display: "inline-flex" }}>
                  <div style={{ color: "#17223B", fontSize: 16, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                    Arus kedatangan peserta
                  </div>
                  <div style={{ color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    Akumulasi kehadiran peserta debat per jam kedatangan
                  </div>
                </div>
                <div style={{ paddingLeft: 10, paddingRight: 10, paddingTop: 6, paddingBottom: 6, overflow: "hidden", borderRadius: 6, outline: "1px #E7EBF2 solid", outlineOffset: "-1px", justifyContent: "flex-start", alignItems: "center", gap: 8, display: "flex" }}>
                  <div style={{ color: "#17223B", fontSize: 11, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    {currentSession ? currentSession.title : "Sesi simulasi"}
                  </div>
                </div>
              </div>

              {/* Chart Body */}
              <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "flex-start", gap: 14, display: "inline-flex" }}>
                {/* Y Axis */}
                <div style={{ width: 36, height: 148, overflow: "hidden", flexDirection: "column", justifyContent: "space-between", alignItems: "flex-start", display: "inline-flex" }}>
                  <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400" }}>{formatNumber(maxVote)}</div>
                  <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400" }}>{formatNumber(Math.round(maxVote * 0.75))}</div>
                  <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400" }}>{formatNumber(Math.round(maxVote * 0.5))}</div>
                  <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400" }}>{formatNumber(Math.round(maxVote * 0.25))}</div>
                  <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400" }}>0</div>
                </div>

                {/* SVG Area Chart */}
                <div style={{ flex: "1 1 0", overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 11, display: "inline-flex" }}>
                  <div style={{ alignSelf: "stretch", height: 145, position: "relative", overflow: "hidden", flexDirection: "column", justifyContent: "space-between", alignItems: "flex-start", display: "flex" }}>
                    {/* Horizontal Grid lines */}
                    <div style={{ alignSelf: "stretch", height: 1, background: "#E7EBF2" }} />
                    <div style={{ alignSelf: "stretch", height: 1, background: "#E7EBF2" }} />
                    <div style={{ alignSelf: "stretch", height: 1, background: "#E7EBF2" }} />
                    <div style={{ alignSelf: "stretch", height: 1, background: "#E7EBF2" }} />
                    <div style={{ alignSelf: "stretch", height: 1, background: "#E7EBF2" }} />

                    {/* Dynamic SVG Area & Path */}
                    <svg
                      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                      className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                      preserveAspectRatio="none"
                    >
                      <defs>
                        <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#5145D8" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#5145D8" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>
                      <path d={areaD} fill="url(#chartGradient)" />
                      <path d={pathD} fill="none" stroke="#5145D8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>

                    {/* Active Point Indicator at latest hour */}
                    {svgPoints.length > 0 && (
                      <>
                        <div
                          style={{
                            width: 10,
                            height: 10,
                            left: `${(svgPoints[svgPoints.length - 1].x / chartWidth) * 98}%`,
                            top: `${svgPoints[svgPoints.length - 1].y}px`,
                            position: "absolute",
                            background: "#5145D8",
                            borderRadius: 9999,
                            border: "2.5px white solid",
                            transform: "translate(-50%, -50%)",
                            boxShadow: "0 0 10px rgba(81, 69, 216, 0.5)",
                          }}
                        />
                        <div
                          style={{
                            paddingLeft: 9,
                            paddingRight: 9,
                            paddingTop: 5,
                            paddingBottom: 5,
                            right: 14,
                            top: 8,
                            position: "absolute",
                            background: "#5145D8",
                            borderRadius: 6,
                            justifyContent: "flex-start",
                            alignItems: "flex-start",
                            display: "inline-flex",
                          }}
                        >
                          <div style={{ color: "white", fontSize: 10, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                            {formatNumber(metrics.votedCount)} peserta hadir
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* X Axis labels */}
                  <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "flex-start", display: "inline-flex" }}>
                    {hourlyPoints.map((p) => (
                      <div key={p.hour} style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400" }}>
                        {p.hour}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Chart footer */}
              <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                <div style={{ overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 6, display: "flex" }}>
                  <div style={{ width: 6, height: 6, background: "#5145D8", borderRadius: 9999 }} />
                  <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    Peserta hadir
                  </div>
                </div>
                <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  Data tersinkronisasi langsung dengan presensi SQLite
                </div>
              </div>
            </div>

            {/* Right: Kehadiran per Angkatan */}
            <div
              style={{
                flex: "1 1 0",
                height: 280,
                padding: 22,
                background: "white",
                overflow: "hidden",
                borderRadius: 12,
                outline: "1px #E7EBF2 solid",
                outlineOffset: "-1px",
                flexDirection: "column",
                justifyContent: "flex-start",
                alignItems: "flex-start",
                gap: 17,
                display: "inline-flex",
              }}
            >
              <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                <div style={{ color: "#17223B", fontSize: 16, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                  Kehadiran per angkatan
                </div>
                <Users className="w-4 h-4 text-slate-400" />
              </div>
              <div style={{ color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                Distribusi kehadiran peserta berdasarkan tahun angkatan mahasiswa
              </div>

              {/* Progress bars */}
              <div style={{ alignSelf: "stretch", overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 14, display: "flex" }}>
                {angkatanStats.map((ang) => (
                  <div key={ang.year} style={{ alignSelf: "stretch", overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 7, display: "flex" }}>
                    <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "flex-start", display: "inline-flex" }}>
                      <div style={{ color: "#17223B", fontSize: 11, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                        {ang.label}
                      </div>
                      <div style={{ color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                        {formatNumber(ang.count)} peserta  ·  {ang.percentage}%
                      </div>
                    </div>
                    <div style={{ alignSelf: "stretch", height: 5, background: "#EFEDFF", overflow: "hidden", borderRadius: 3, justifyContent: "flex-start", alignItems: "flex-start", display: "inline-flex" }}>
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(5, ang.percentage))}%`,
                          height: 5,
                          background: "#5145D8",
                          borderRadius: 3,
                          transition: "width 0.6s ease-in-out",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Row: Verifikasi KTM Table & Rekap */}
          <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "flex-start", gap: 24, display: "inline-flex" }}>
            {/* Left: Verifikasi KTM Table */}
            <div
              style={{
                width: 884,
                minHeight: 360,
                background: "white",
                overflow: "hidden",
                borderRadius: 12,
                outline: "1px #E7EBF2 solid",
                outlineOffset: "-1px",
                flexDirection: "column",
                justifyContent: "flex-start",
                alignItems: "flex-start",
                display: "inline-flex",
              }}
            >
              {/* Table Header */}
              <div style={{ alignSelf: "stretch", height: 65, paddingLeft: 20, paddingRight: 20, overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                <div style={{ overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 5, display: "inline-flex" }}>
                  <div style={{ overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 8, display: "inline-flex" }}>
                    <div style={{ color: "#17223B", fontSize: 16, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                      Presensi &amp; Verifikasi KTM
                    </div>
                    <div style={{ paddingLeft: 9, paddingRight: 9, paddingTop: 4, paddingBottom: 4, background: "#EFEDFF", borderRadius: 100, justifyContent: "flex-start", alignItems: "center", gap: 5, display: "flex" }}>
                      <div style={{ color: "#5145D8", fontSize: 10, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                        {formatNumber(metrics.unverifiedCount)} menunggu
                      </div>
                    </div>
                  </div>
                  <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    Cocokkan identitas KTM dengan data peserta sebelum menyetujui.
                  </div>
                </div>

                <Link
                  href="/students"
                  style={{ overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 6, display: "flex", textDecoration: "none" }}
                  className="hover:opacity-80 transition-opacity"
                >
                  <div style={{ color: "#5145D8", fontSize: 11, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    Lihat semua
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#5145D8]" />
                </Link>
              </div>

              {/* Table Column Headings */}
              <div
                style={{
                  alignSelf: "stretch",
                  height: 32,
                  paddingLeft: 20,
                  paddingRight: 20,
                  background: "#F9FAFD",
                  overflow: "hidden",
                  borderTop: "1px #E7EBF2 solid",
                  borderBottom: "1px #E7EBF2 solid",
                  justifyContent: "flex-start",
                  alignItems: "center",
                  gap: 14,
                  display: "inline-flex",
                }}
              >
                <div style={{ width: 258, color: "#748096", fontSize: 9, fontFamily: "Inter", fontWeight: "600", letterSpacing: 0.7, wordWrap: "break-word" }}>
                  MAHASISWA
                </div>
                <div style={{ width: 112, color: "#748096", fontSize: 9, fontFamily: "Inter", fontWeight: "600", letterSpacing: 0.7, wordWrap: "break-word" }}>
                  BERKAS
                </div>
                <div style={{ width: 92, color: "#748096", fontSize: 9, fontFamily: "Inter", fontWeight: "600", letterSpacing: 0.7, wordWrap: "break-word" }}>
                  DIAJUKAN
                </div>
                <div style={{ flex: "1 1 0", color: "#748096", fontSize: 9, fontFamily: "Inter", fontWeight: "600", letterSpacing: 0.7, wordWrap: "break-word" }}>
                  STATUS
                </div>
                <div style={{ width: 68, color: "#748096", fontSize: 9, fontFamily: "Inter", fontWeight: "600", letterSpacing: 0.7, wordWrap: "break-word" }}>
                  AKSI
                </div>
              </div>

              {/* Table Rows */}
              {verificationRows.map((row) => (
                <div
                  key={row.id + row.nim}
                  style={{
                    alignSelf: "stretch",
                    height: 57,
                    paddingLeft: 20,
                    paddingRight: 20,
                    overflow: "hidden",
                    borderBottom: "1px #E7EBF2 solid",
                    justifyContent: "flex-start",
                    alignItems: "center",
                    gap: 14,
                    display: "inline-flex",
                  }}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  {/* Mahasiswa Info */}
                  <div style={{ width: 258, overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 10, display: "flex" }}>
                    <div style={{ width: 30, height: 30, background: "#F9FAFD", overflow: "hidden", borderRadius: 100, justifyContent: "center", alignItems: "center", display: "flex" }}>
                      <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                        {getInitials(row.name)}
                      </div>
                    </div>
                    <div style={{ overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 4, display: "inline-flex" }}>
                      <div style={{ color: "#17223B", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                        {row.name}
                      </div>
                      <div style={{ color: "#748096", fontSize: 9, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                        {row.nim} · {row.prodi}
                      </div>
                    </div>
                  </div>

                  {/* Berkas / Lihat KTM button */}
                  <button
                    onClick={() => setSelectedStudentForKtm(row)}
                    style={{
                      width: 112,
                      overflow: "hidden",
                      justifyContent: "flex-start",
                      alignItems: "center",
                      gap: 6,
                      display: "flex",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                    className="hover:underline"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-[#5145D8]" />
                    <div style={{ color: "#5145D8", fontSize: 11, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                      Lihat KTM
                    </div>
                  </button>

                  {/* Diajukan Time */}
                  <div style={{ width: 92, color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    {row.time}
                  </div>

                  {/* Status Pill */}
                  <div style={{ flex: "1 1 0", overflow: "hidden", justifyContent: "flex-start", alignItems: "flex-start", display: "flex" }}>
                    {row.status === "Terverifikasi" || row.isAttended ? (
                      <div style={{ paddingLeft: 9, paddingRight: 9, paddingTop: 4, paddingBottom: 4, background: "#EAF7F1", borderRadius: 100, justifyContent: "flex-start", alignItems: "center", gap: 5, display: "flex" }}>
                        <div style={{ width: 5, height: 5, background: "#178267", borderRadius: 9999 }} />
                        <div style={{ color: "#178267", fontSize: 10, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                          Hadir
                        </div>
                      </div>
                    ) : row.status === "Perlu perbaikan" ? (
                      <div style={{ paddingLeft: 9, paddingRight: 9, paddingTop: 4, paddingBottom: 4, background: "#FFF5E2", borderRadius: 100, justifyContent: "flex-start", alignItems: "center", gap: 5, display: "flex" }}>
                        <div style={{ width: 5, height: 5, background: "#A56B17", borderRadius: 9999 }} />
                        <div style={{ color: "#A56B17", fontSize: 10, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                          Perlu perbaikan
                        </div>
                      </div>
                    ) : (
                      <div style={{ paddingLeft: 9, paddingRight: 9, paddingTop: 4, paddingBottom: 4, background: "#EFEDFF", borderRadius: 100, justifyContent: "flex-start", alignItems: "center", gap: 5, display: "flex" }}>
                        <div style={{ width: 5, height: 5, background: "#5145D8", borderRadius: 9999 }} />
                        <div style={{ color: "#5145D8", fontSize: 10, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                          Menunggu
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Aksi / Tinjau button */}
                  <button
                    onClick={() => setSelectedStudentForReview(row)}
                    style={{
                      width: 68,
                      overflow: "hidden",
                      justifyContent: "flex-start",
                      alignItems: "center",
                      gap: 4,
                      display: "flex",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                    }}
                    className="hover:opacity-75 transition-opacity"
                  >
                    <div style={{ color: "#5145D8", fontSize: 11, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                      Tinjau
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-[#5145D8]" />
                  </button>
                </div>
              ))}

              {/* Table Footer */}
              <div style={{ alignSelf: "stretch", height: 35, paddingLeft: 20, paddingRight: 20, overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  {verificationRows.length} peserta ditampilkan dari data mahasiswa
                </div>
                <div style={{ color: "#A56B17", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  Siap diverifikasi oleh Panitia Debat
                </div>
              </div>
            </div>

            {/* Right: Rekap Kehadiran */}
            <div
              id="rekap-section"
              style={{
                flex: "1 1 0",
                height: 360,
                padding: 22,
                background: "white",
                overflow: "hidden",
                borderRadius: 12,
                outline: "1px #E7EBF2 solid",
                outlineOffset: "-1px",
                flexDirection: "column",
                justifyContent: "flex-start",
                alignItems: "flex-start",
                gap: 17,
                display: "inline-flex",
              }}
            >
              <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                <div style={{ color: "#17223B", fontSize: 16, fontFamily: "Inter", fontWeight: "700", wordWrap: "break-word" }}>
                  Rekap kehadiran
                </div>
                <FileSpreadsheet className="w-4 h-4 text-slate-400" />
              </div>

              {/* Distribution status bar */}
              <div style={{ alignSelf: "stretch", overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 10, display: "flex" }}>
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "baseline", display: "inline-flex" }}>
                  <div style={{ color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    Distribusi status kehadiran peserta
                  </div>
                  <div style={{ color: "#17223B", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    {formatNumber(metrics.totalDpt)} Peserta
                  </div>
                </div>

                {/* 3-colored bar */}
                <div style={{ alignSelf: "stretch", height: 10, overflow: "hidden", borderRadius: 5, justifyContent: "flex-start", alignItems: "flex-start", gap: 3, display: "inline-flex" }}>
                  <div
                    style={{
                      width: `${Math.max(5, votedPct)}%`,
                      height: 10,
                      background: "#5145D8",
                      transition: "width 0.5s",
                    }}
                    title={`Sudah hadir di aula: ${votedPct}%`}
                  />
                  <div
                    style={{
                      width: `${Math.max(3, verifiedNotVotedPct)}%`,
                      height: 10,
                      background: "#AAA5EE",
                      transition: "width 0.5s",
                    }}
                    title={`Terdaftar, belum hadir: ${verifiedNotVotedPct}%`}
                  />
                  <div
                    style={{
                      flex: "1 1 0",
                      height: 10,
                      background: "#DFE3ED",
                    }}
                    title={`Belum konfirmasi / presensi: ${unverifiedPct}%`}
                  />
                </div>
              </div>

              {/* Status List */}
              <div style={{ alignSelf: "stretch", overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 13, display: "flex" }}>
                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 8, display: "inline-flex" }}>
                  <div style={{ width: 7, height: 7, background: "#5145D8", borderRadius: 9999 }} />
                  <div style={{ flex: "1 1 0", color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    Sudah hadir di aula
                  </div>
                  <div style={{ color: "#17223B", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    {formatNumber(metrics.votedCount)}
                  </div>
                  <div style={{ width: 32, textAlign: "right", color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    {votedPct}%
                  </div>
                </div>

                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 8, display: "inline-flex" }}>
                  <div style={{ width: 7, height: 7, background: "#AAA5EE", borderRadius: 9999 }} />
                  <div style={{ flex: "1 1 0", color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    Terdaftar, belum hadir
                  </div>
                  <div style={{ color: "#17223B", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    {formatNumber(metrics.verifiedNotVoted)}
                  </div>
                  <div style={{ width: 32, textAlign: "right", color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    {verifiedNotVotedPct}%
                  </div>
                </div>

                <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "flex-start", alignItems: "center", gap: 8, display: "inline-flex" }}>
                  <div style={{ width: 7, height: 7, background: "#DFE3ED", borderRadius: 9999 }} />
                  <div style={{ flex: "1 1 0", color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                    Belum presensi / konfirmasi
                  </div>
                  <div style={{ color: "#17223B", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    {formatNumber(metrics.unverifiedCount)}
                  </div>
                  <div style={{ width: 32, textAlign: "right", color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "500", wordWrap: "break-word" }}>
                    {unverifiedPct}%
                  </div>
                </div>
              </div>

              {/* Ketertiban & Kapasitas Box */}
              <div
                style={{
                  alignSelf: "stretch",
                  padding: 12,
                  background: "#F9FAFD",
                  overflow: "hidden",
                  borderRadius: 8,
                  justifyContent: "flex-start",
                  alignItems: "flex-start",
                  gap: 9,
                  display: "inline-flex",
                }}
              >
                <ShieldCheck className="w-4 h-4 text-[#178267] flex-shrink-0 mt-0.5" />
                <div style={{ flex: "1 1 0", overflow: "hidden", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", gap: 4, display: "inline-flex" }}>
                  <div style={{ alignSelf: "stretch", color: "#17223B", fontSize: 11, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    Ketertiban &amp; Kuota Acara Terjaga
                  </div>
                  <div style={{ alignSelf: "stretch", color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", lineHeight: 1.4, wordWrap: "break-word" }}>
                    Sistem memastikan setiap peserta debat terverifikasi resmi dan kapasitas ruangan terpantau real-time.
                  </div>
                </div>
              </div>

              {/* Rekap export action */}
              <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex" }}>
                <div style={{ color: "#748096", fontSize: 10, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
                  Rekap kehadiran peserta • CSV
                </div>
                <button
                  onClick={handleDownloadReport}
                  style={{
                    height: 38,
                    paddingLeft: 14,
                    paddingRight: 14,
                    background: "white",
                    borderRadius: 8,
                    outline: "1px #E7EBF2 solid",
                    outlineOffset: "-1px",
                    justifyContent: "flex-start",
                    alignItems: "center",
                    gap: 8,
                    display: "flex",
                    border: "none",
                    cursor: "pointer",
                  }}
                  className="hover:bg-slate-50 transition-colors active:scale-95"
                >
                  <Download className="w-3.5 h-3.5 text-[#5145D8]" />
                  <div style={{ color: "#17223B", fontSize: 12, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
                    Ekspor rekap
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Footer Bar */}
          <div style={{ alignSelf: "stretch", overflow: "hidden", justifyContent: "space-between", alignItems: "center", display: "inline-flex", paddingTop: 12 }}>
            <div style={{ color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "400", wordWrap: "break-word" }}>
              Panel Panitia • Data kehadiran peserta tersinkronisasi langsung dengan presensi SQLite ITERA.
            </div>
            <div style={{ color: "#748096", fontSize: 11, fontFamily: "Inter", fontWeight: "600", wordWrap: "break-word" }}>
              DEBAT PUBLIK / KM ITERA
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: Tinjau & Verifikasi Mahasiswa */}
      {selectedStudentForReview && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-5 bg-gradient-to-r from-indigo-900 to-indigo-700 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">Tinjau Identitas Peserta Debat</h3>
                <p className="text-xs text-indigo-200">Verifikasi berkas &amp; status kehadiran</p>
              </div>
              <button
                onClick={() => setSelectedStudentForReview(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-base">
                  {getInitials(selectedStudentForReview.name)}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{selectedStudentForReview.name}</h4>
                  <p className="text-xs text-indigo-600 font-mono font-semibold">{selectedStudentForReview.nim}</p>
                  <p className="text-xs text-slate-500">{selectedStudentForReview.prodi}</p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Waktu Kedatangan</span>
                  <span className="font-semibold text-slate-800">{selectedStudentForReview.time}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Status Saat Ini</span>
                  <span className="font-semibold text-indigo-600">{selectedStudentForReview.status}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Sesi Acara</span>
                  <span className="font-semibold text-slate-800">{currentSession?.title || "Sesi Utama"}</span>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    showToast("info", `Catatan perbaikan dikirim untuk ${selectedStudentForReview.name}.`);
                    setSelectedStudentForReview(null);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Minta Perbaikan
                </button>
                <button
                  type="button"
                  disabled={verifyLoading}
                  onClick={() => executeVerify(selectedStudentForReview.nim, selectedStudentForReview.name)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#5145D8] text-white text-xs font-bold hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2"
                >
                  {verifyLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Setujui Hadir di Aula
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Lihat KTM Virtual Mahasiswa */}
      {selectedStudentForKtm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-400" />
                <span className="text-sm font-bold">Kartu Tanda Mahasiswa (KTM)</span>
              </div>
              <button
                onClick={() => setSelectedStudentForKtm(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Simulated ITERA Student ID Card */}
            <div className="p-6 flex flex-col items-center">
              <div className="w-full bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#312E81] text-white p-5 rounded-2xl shadow-xl relative overflow-hidden border border-slate-700">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl" />
                <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                  <div>
                    <h5 className="font-extrabold text-[12px] tracking-wider text-amber-400 leading-tight">
                      INSTITUT TEKNOLOGI SUMATERA
                    </h5>
                    <p className="text-[9px] text-slate-300 tracking-widest uppercase">KARTU TANDA MAHASISWA</p>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-indigo-600/60 flex items-center justify-center font-bold text-xs">
                    ITERA
                  </div>
                </div>

                <div className="flex gap-4 items-center">
                  <div className="w-20 h-24 bg-slate-800 rounded-lg border-2 border-white/20 flex flex-col items-center justify-center overflow-hidden flex-shrink-0">
                    <span className="text-2xl font-bold text-indigo-300">
                      {getInitials(selectedStudentForKtm.name)}
                    </span>
                    <span className="text-[8px] text-slate-400 mt-1">PASFOTO</span>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-indigo-300 font-semibold uppercase">Nama Lengkap</p>
                    <p className="text-sm font-bold text-white tracking-wide">{selectedStudentForKtm.name}</p>
                    <p className="text-[10px] text-indigo-300 font-semibold uppercase pt-1">NIM / Program Studi</p>
                    <p className="text-xs font-mono font-bold text-amber-300">{selectedStudentForKtm.nim}</p>
                    <p className="text-[11px] text-slate-200">{selectedStudentForKtm.prodi}</p>
                  </div>
                </div>

                {/* Simulated Barcode */}
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                  <div className="flex gap-0.5 items-center">
                    {[1, 2, 4, 2, 1, 3, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 2].map((w, idx) => (
                      <div key={idx} className="bg-white/80 h-7" style={{ width: `${w * 1.5}px` }} />
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{selectedStudentForKtm.nim}</span>
                </div>
              </div>

              <div className="mt-5 w-full flex gap-3">
                <button
                  onClick={() => setSelectedStudentForKtm(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Tutup
                </button>
                <button
                  onClick={() => {
                    const row = selectedStudentForKtm;
                    setSelectedStudentForKtm(null);
                    setSelectedStudentForReview(row);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-[#5145D8] text-white text-xs font-bold hover:bg-indigo-700 transition-colors"
                >
                  Lanjut Presensi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Presensi Cepat NIM */}
      {isQuickVerifyOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-5 bg-[#5145D8] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-white" />
                <h3 className="font-bold text-base">Presensi Cepat KTM Peserta Debat</h3>
              </div>
              <button
                onClick={() => setIsQuickVerifyOpen(false)}
                className="text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (quickNim.trim()) executeVerify(quickNim.trim());
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nomor Induk Mahasiswa (NIM)
                </label>
                <input
                  type="text"
                  autoFocus
                  placeholder="Contoh: 123140018"
                  value={quickNim}
                  onChange={(e) => setQuickNim(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#5145D8] focus:border-[#5145D8]"
                />
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Ketik NIM mahasiswa atau pindai barcode kartu identitas
                </p>
              </div>

              {currentSession && (
                <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl text-xs text-indigo-900 flex items-center justify-between">
                  <span>Sesi Acara:</span>
                  <span className="font-bold">{currentSession.title}</span>
                </div>
              )}

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsQuickVerifyOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={verifyLoading || !quickNim.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-[#5145D8] text-white text-xs font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {verifyLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Presensi &amp; Masuk Aula
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
