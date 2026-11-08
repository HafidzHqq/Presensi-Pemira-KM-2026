"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  FileSpreadsheet,
  Download,
  Printer,
  ArrowLeft,
  Calendar,
  Users,
  CheckCircle2,
  XCircle,
  Search,
  Clock,
  Percent,
  UserCheck
} from "lucide-react";
import Papa from "papaparse";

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

interface Student {
  id: string;
  nim: string;
  name: string;
  created_at: string;
}

export default function SessionReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: sessionId } = use(params);

  const [session, setSession] = useState<Session | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"present" | "absent" | "all">("present");
  const [search, setSearch] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resAtt, resStudents] = await Promise.all([
        fetch(`/api/sessions/${sessionId}/attendance`),
        fetch("/api/students"),
      ]);

      const dataAtt = await resAtt.json();
      const dataStudents = await resStudents.json();

      if (dataAtt.success) {
        setSession(dataAtt.session);
        setAttendances(dataAtt.data);
      }
      if (dataStudents.success) {
        setAllStudents(dataStudents.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [sessionId]);

  // Set of NIMs who attended
  const attendedNims = new Set(attendances.map((a) => a.nim));

  // Students who haven't attended
  const absentStudents = allStudents.filter((s) => !attendedNims.has(s.nim));

  // Export Present CSV
  const handleExportPresentCsv = () => {
    if (!session) return;

    const data = attendances.map((att, index) => ({
      No: index + 1,
      NIM: att.nim,
      Nama: att.name,
      "Waktu Scan Presensi": att.scanned_at,
      Status: "Hadir",
    }));

    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const sanitizedTitle = session.title.replace(/[^a-zA-Z0-9]/g, "_");
    link.setAttribute("download", `Rekap_Presensi_${sanitizedTitle}_${session.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Full (All Students: Present / Absent)
  const handleExportFullCsv = () => {
    if (!session) return;

    const presentMap = new Map<string, string>();
    attendances.forEach((a) => presentMap.set(a.nim, a.scanned_at));

    const data = allStudents.map((s, index) => {
      const isPresent = presentMap.has(s.nim);
      return {
        No: index + 1,
        NIM: s.nim,
        Nama: s.name,
        Status: isPresent ? "Hadir" : "Tidak Hadir",
        "Waktu Scan": isPresent ? presentMap.get(s.nim) : "-",
      };
    });

    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const sanitizedTitle = session.title.replace(/[^a-zA-Z0-9]/g, "_");
    link.setAttribute("download", `Laporan_Lengkap_${sanitizedTitle}_${session.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-500">Memuat laporan rekap...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded-2xl max-w-md w-full text-center border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800">Sesi tidak ditemukan</h2>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const attendancePercentage =
    allStudents.length > 0
      ? Math.round((attendances.length / allStudents.length) * 100)
      : 0;

  // Filter list by tab & search
  let displayList: { nim: string; name: string; isPresent: boolean; scanned_at?: string }[] = [];

  if (activeTab === "present") {
    displayList = attendances.map((a) => ({
      nim: a.nim,
      name: a.name,
      isPresent: true,
      scanned_at: a.scanned_at,
    }));
  } else if (activeTab === "absent") {
    displayList = absentStudents.map((s) => ({
      nim: s.nim,
      name: s.name,
      isPresent: false,
    }));
  } else {
    // All
    const presentMap = new Map<string, string>();
    attendances.forEach((a) => presentMap.set(a.nim, a.scanned_at));

    displayList = allStudents.map((s) => ({
      nim: s.nim,
      name: s.name,
      isPresent: presentMap.has(s.nim),
      scanned_at: presentMap.get(s.nim),
    }));
  }

  const filteredList = displayList.filter(
    (item) =>
      item.nim.toLowerCase().includes(search.toLowerCase()) ||
      item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col print:bg-white">
      {/* Hide navbar on print */}
      <div className="print:hidden">
        <Navbar />
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation & Actions Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 print:hidden">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-sm"
              title="Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Rekap Kehadiran Debat Publik
              </h1>
              <p className="text-xs text-slate-500">
                Laporan kehadiran resmi peserta Debat Terbuka KM ITERA
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {session.status === "active" && (
              <Link
                href={`/session/${sessionId}`}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#5145D8] hover:bg-[#4338CA] text-white text-xs sm:text-sm font-semibold rounded-xl shadow-sm transition-colors"
              >
                <UserCheck className="w-4 h-4" />
                <span>Buka Meja Presensi</span>
              </Link>
            )}

            <button
              onClick={handleExportPresentCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-medium rounded-xl shadow-sm transition-colors"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Ekspor CSV (Hadir)</span>
            </button>

            <button
              onClick={handleExportFullCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-medium rounded-xl shadow-sm transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              <span>Ekspor Lengkap CSV</span>
            </button>

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-medium rounded-xl shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / PDF</span>
            </button>
          </div>
        </div>

        {/* Official Header for Print & Display */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm mb-6 print:border-none print:shadow-none print:p-0">
          <div className="border-b border-slate-200 pb-6 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#5145D8]">
                  BERITA ACARA KEHADIRAN DEBAT
                </span>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">{session.title}</h2>
              </div>
              <div>
                {session.status === "active" ? (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Sesi Aktif
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    Sesi Ditutup
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Tanggal: <strong>{session.date}</strong></span>
              </div>
              {session.note && (
                <div className="sm:col-span-2 text-slate-500 italic">
                  Catatan: {session.note}
                </div>
              )}
            </div>
          </div>

          {/* Statistics Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Peserta Hadir</span>
              <div className="text-2xl font-bold text-emerald-600 mt-1">{attendances.length}</div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Belum Hadir</span>
              <div className="text-2xl font-bold text-rose-600 mt-1">{absentStudents.length}</div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Target Terdaftar</span>
              <div className="text-2xl font-bold text-slate-800 mt-1">{allStudents.length}</div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Tingkat Kehadiran</span>
              <div className="text-2xl font-bold text-[#5145D8] mt-1">{attendancePercentage}%</div>
            </div>
          </div>
        </div>

        {/* Tab & Search Controls (Hidden on Print) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
            <button
              onClick={() => setActiveTab("present")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === "present"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Hadir ({attendances.length})
            </button>
            <button
              onClick={() => setActiveTab("absent")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === "absent"
                  ? "bg-white text-rose-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Belum Hadir ({absentStudents.length})
            </button>
            <button
              onClick={() => setActiveTab("all")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === "all"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Semua ({allStudents.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari NIM atau Nama..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Table Content */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden print:border-none print:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5 w-16">No</th>
                  <th className="px-6 py-3.5">NIM Peserta</th>
                  <th className="px-6 py-3.5">Nama Lengkap</th>
                  <th className="px-6 py-3.5">Status Kehadiran</th>
                  <th className="px-6 py-3.5 text-right">Waktu Registrasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                      Tidak ada data yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item, idx) => (
                    <tr key={item.nim} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-3.5 text-xs text-slate-400 font-medium">{idx + 1}</td>
                      <td className="px-6 py-3.5 font-mono font-bold text-[#5145D8]">{item.nim}</td>
                      <td className="px-6 py-3.5 font-medium text-slate-800">{item.name}</td>
                      <td className="px-6 py-3.5">
                        {item.isPresent ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Hadir
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            Tidak Hadir
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-500">
                        {item.scanned_at || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Print Footer */}
        <div className="hidden print:block mt-12 pt-6 border-t border-slate-300 text-xs text-slate-600">
          <div className="flex justify-between items-end">
            <div>
              <p>Dicetak pada: {new Date().toLocaleString("id-ID")}</p>
              <p className="mt-1">Debat Publik KM ITERA 2026 - Presensi &amp; Verifikasi Peserta</p>
            </div>
            <div className="text-center w-56">
              <p>Ketua Pelaksana / Panitia Debat,</p>
              <div className="h-16" />
              <p className="font-bold border-t border-slate-400 pt-1">( ........................................ )</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
