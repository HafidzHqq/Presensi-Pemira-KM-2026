"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Download,
  Printer,
  ArrowLeft,
  Calendar,
  Search,
  UserCheck
} from "lucide-react";
import Papa from "papaparse";
import { ReportSummary, ReportTable, ReportItem } from "@/components/report";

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

  const fetchData = useCallback(async () => {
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
  }, [sessionId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-3 border-red-700 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-500">Memuat laporan rekap...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded-2xl max-w-md w-full text-center border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800">Sesi tidak ditemukan</h2>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-xl text-sm font-semibold transition-colors"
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
  let displayList: ReportItem[] = [];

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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 print:p-0 print:max-w-none">
        {/* Navigation & Actions Top Bar (Hidden on Print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 print:hidden">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs"
              title="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Rekap Kehadiran Pemira KM ITERA
              </h1>
              <p className="text-xs text-slate-500">
                Laporan kehadiran resmi dan rekapitulasi data pemilih
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {session.status === "active" && (
              <Link
                href={`/session/${sessionId}`}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors"
              >
                <UserCheck className="w-4 h-4" />
                <span>Buka Meja Presensi</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleExportPresentCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-medium rounded-xl shadow-xs transition-colors"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Ekspor CSV (Hadir)</span>
            </button>

            <button
              type="button"
              onClick={handleExportFullCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-medium rounded-xl shadow-xs transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-red-700" />
              <span>Ekspor Lengkap CSV</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium rounded-xl shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / PDF</span>
            </button>
          </div>
        </div>

        {/* Official Header for Print & Display */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs mb-6 print:border-none print:shadow-none print:p-0 print:mb-4">
          <div className="border-b border-slate-200 print:border-slate-400 pb-5 mb-5 print:pb-3 print:mb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-red-700 print:text-black">
                  BERITA ACARA &amp; REKAPITULASI KEHADIRAN PEMIRA
                </span>
                <h2 className="text-2xl font-serif font-bold text-stone-900 print:text-black mt-1">
                  {session.title}
                </h2>
              </div>
              <div>
                {session.status === "active" ? (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 print:bg-white print:text-black print:border-slate-400">
                    Sesi Aktif
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 print:bg-white print:text-black print:border-slate-400">
                    Sesi Ditutup
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-xs text-slate-600 print:text-black">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400 print:hidden" />
                <span>
                  Tanggal Pelaksanaan: <strong>{session.date}</strong>
                </span>
              </div>
              {session.note && (
                <div className="sm:col-span-2 text-slate-500 print:text-slate-700 italic">
                  Catatan: {session.note}
                </div>
              )}
            </div>
          </div>

          {/* Statistics Summary Cards Extracted Component */}
          <ReportSummary
            attendedCount={attendances.length}
            absentCount={absentStudents.length}
            totalCount={allStudents.length}
            attendancePercentage={attendancePercentage}
          />
        </div>

        {/* Tab & Search Controls (Hidden on Print) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab("present")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === "present"
                  ? "bg-white text-red-700 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Hadir ({attendances.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("absent")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === "absent"
                  ? "bg-white text-rose-700 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Belum Hadir ({absentStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === "all"
                  ? "bg-white text-slate-900 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Semua ({allStudents.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari NIM atau Nama..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base md:text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-red-600"
            />
          </div>
        </div>

        {/* Report Table Extracted Component */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden print:border print:border-slate-300 print:shadow-none print:rounded-none">
          <ReportTable items={filteredList} />
        </div>

        {/* Print Footer with Signature Block */}
        <div className="hidden print:block mt-8 pt-4 border-t border-slate-400 text-xs print:text-[10pt] font-sans text-black">
          <div className="flex justify-between items-end">
            <div>
              <p className="font-semibold">Pemira KM ITERA 2026</p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Dokumen Berita Acara &amp; Rekapitulasi Presensi Resmi
              </p>
              <p className="text-[10px] text-slate-500 mt-2">
                Dicetak pada: {new Date().toLocaleString("id-ID")}
              </p>
            </div>
            <div className="text-center w-56">
              <p className="font-semibold">Panitia Pelaksana PEMIRA,</p>
              <div className="h-16" />
              <p className="font-bold border-t border-slate-400 pt-1">
                ( ........................................ )
              </p>
              <p className="text-[10px] text-slate-500">NIM: ....................................</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
