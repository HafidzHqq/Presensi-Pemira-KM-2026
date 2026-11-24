"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  ReportActionHeader,
  PrintDocumentHeader,
  ReportFilterToolbar,
  ReportTable,
  PrintSignatureBlock,
  exportPresentCsv,
  exportFullCsv,
  type ReportItem,
} from "@/components/report";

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
        setAttendances(dataAtt.data || []);
      }
      if (dataStudents.success) {
        setAllStudents(dataStudents.data || []);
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
  const absentStudents = allStudents.filter((s) => !attendedNims.has(s.nim));

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] p-6 rounded-lg">
            <div className="w-8 h-8 border-3 border-slate-900 border-t-red-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-900">Memuat laporan rekap...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded-lg max-w-md w-full text-center border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
            <h2 className="text-lg font-bold text-slate-900 font-serif">Sesi tidak ditemukan</h2>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md text-sm transition-all"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" /> Kembali ke Dashboard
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
    <div className="min-h-screen flex flex-col print:bg-white">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 print:p-0 print:max-w-none">
        {/* Navigation & Action Top Bar (Hidden on Print) */}
        <ReportActionHeader
          sessionId={sessionId}
          isActive={session.status === "active"}
          onExportPresent={() => exportPresentCsv(session, attendances)}
          onExportFull={() => exportFullCsv(session, attendances, allStudents)}
          onPrint={() => window.print()}
        />

        {/* Official Header Card for Print & Display */}
        <PrintDocumentHeader
          title={session.title}
          date={session.date}
          note={session.note}
          status={session.status}
          attendedCount={attendances.length}
          absentCount={absentStudents.length}
          totalCount={allStudents.length}
          attendancePercentage={attendancePercentage}
        />

        {/* Tab & Search Controls + Report Table Container */}
        <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg overflow-hidden print:shadow-none print:border print:border-slate-400">
          <ReportFilterToolbar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            presentCount={attendances.length}
            absentCount={absentStudents.length}
            totalCount={allStudents.length}
            search={search}
            onSearchChange={setSearch}
          />
          <ReportTable items={filteredList} />
        </div>

        {/* Print Footer with Signature Block */}
        <PrintSignatureBlock />
      </main>
    </div>
  );
}
