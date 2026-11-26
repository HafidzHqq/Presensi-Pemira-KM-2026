"use client";

import React, { useState, useEffect } from "react";
import { X, FileSpreadsheet, FileText, Download, RefreshCw } from "lucide-react";
import { Session } from "@/types";
import { getTodayWibDateString } from "@/lib/date-utils";

export interface ExportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSearchQuery?: string;
}

export function ExportExcelModal({
  isOpen,
  onClose,
  activeSearchQuery = "",
}: ExportExcelModalProps) {
  const [format, setFormat] = useState<"xlsx" | "csv">("xlsx");
  const [scope, setScope] = useState<"all" | "tpb" | "fs" | "fti" | "ftik">("all");
  const [angkatan, setAngkatan] = useState<string>("all");
  const [sessionId, setSessionId] = useState<string>("");
  const [attendanceStatus, setAttendanceStatus] = useState<"all" | "present" | "absent">("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [includeSummary, setIncludeSummary] = useState<boolean>(false);
  const [useActiveSearch, setUseActiveSearch] = useState<boolean>(true);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [loadingSessions, setLoadingSessions] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Fetch session list when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setLoadingSessions(true);

    fetch("/api/sessions")
      .then((res) => res.json())
      .then((json) => {
        if (isMounted && json.success) {
          setSessions(json.data || []);
        }
      })
      .catch((err) => console.error("Gagal memuat sesi untuk filter ekspor:", err))
      .finally(() => {
        if (isMounted) setLoadingSessions(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleReset = () => {
    setFormat("xlsx");
    setScope("all");
    setAngkatan("all");
    setSessionId("");
    setAttendanceStatus("all");
    setStartDate("");
    setEndDate("");
    setIncludeSummary(false);
    setUseActiveSearch(true);
  };

  const handleDownload = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      params.set("format", format);
      if (useActiveSearch && activeSearchQuery.trim()) {
        params.set("q", activeSearchQuery.trim());
      }
      if (scope !== "all") params.set("scope", scope);
      if (angkatan !== "all") params.set("angkatan", angkatan);
      if (sessionId) params.set("sessionId", sessionId);
      if (attendanceStatus !== "all") params.set("attendanceStatus", attendanceStatus);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (format === "xlsx" && includeSummary) params.set("includeSummary", "true");

      const res = await fetch(`/api/students/export?${params.toString()}`);
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error || `Gagal mengunduh file ${format.toUpperCase()}`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;

      const disposition = res.headers.get("content-disposition");
      let filename = `data-mahasiswa-${getTodayWibDateString()}.${format}`;
      if (disposition && disposition.includes("filename=")) {
        const match = disposition.match(/filename="?([^";]+)"?/);
        if (match?.[1]) filename = match[1];
      }

      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      onClose();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Terjadi kesalahan saat mengekspor data");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] rounded-lg w-full max-w-lg overflow-hidden my-8">
        {/* Header */}
        <div className="p-5 border-b-2 border-slate-900 bg-stone-50 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md shrink-0 flex items-center justify-center ${
              format === "csv" ? "bg-blue-600" : "bg-emerald-600"
            }`}>
              {format === "csv" ? (
                <FileText className="w-5 h-5 stroke-[2.5]" />
              ) : (
                <FileSpreadsheet className="w-5 h-5 stroke-[2.5]" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-serif">
                Ekspor Data Mahasiswa
              </h3>
              <p className="text-xs text-slate-600 font-medium mt-0.5">
                Pilih format file dan atur filter opsional di bawah.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 bg-white border-2 border-slate-900 hover:bg-red-500 hover:text-white rounded-md transition-colors shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer shrink-0"
            title="Tutup modal"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Format Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Format File
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setFormat("xlsx")}
                className={`py-2 px-3 rounded-md border-2 border-slate-900 transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  format === "xlsx"
                    ? "bg-amber-400 text-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-bold"
                    : "bg-white text-slate-700 hover:bg-stone-100"
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={() => setFormat("csv")}
                className={`py-2 px-3 rounded-md border-2 border-slate-900 transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  format === "csv"
                    ? "bg-amber-400 text-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-bold"
                    : "bg-white text-slate-700 hover:bg-stone-100"
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>CSV (.csv)</span>
              </button>
            </div>
          </div>

          {/* Active Search Banner */}
          {activeSearchQuery.trim() && (
            <div className="p-3 bg-amber-50 border-2 border-slate-900 rounded-md shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900">
                  Filter Pencarian Aktif: <span className="font-mono text-red-900 font-bold">&quot;{activeSearchQuery}&quot;</span>
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={useActiveSearch}
                    onChange={(e) => setUseActiveSearch(e.target.checked)}
                    className="w-4 h-4 accent-slate-900 rounded border-2 border-slate-900"
                  />
                  <span>Terapkan</span>
                </label>
              </div>
            </div>
          )}

          {/* Scope / Kelompok Fakultas */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Kelompok / Fakultas (Opsional)
            </label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as any)}
              className="w-full bg-white border-2 border-slate-900 rounded-md px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)]"
            >
              <option value="all">Semua Kelompok & Fakultas (Semua Data)</option>
              <option value="tpb">TPB (Tahap Persiapan Bersama - Angkatan 2026)</option>
              <option value="fs">Fakultas Sains (FS)</option>
              <option value="fti">Fakultas Teknologi Industri (FTI)</option>
              <option value="ftik">Fakultas Teknologi Infrastruktur & Kewilayahan (FTIK)</option>
            </select>
          </div>

          {/* Angkatan */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Angkatan (Opsional)
            </label>
            <select
              value={angkatan}
              onChange={(e) => setAngkatan(e.target.value)}
              className="w-full bg-white border-2 border-slate-900 rounded-md px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)]"
            >
              <option value="all">Semua Angkatan (2020 – 2026)</option>
              <option value="2026">Angkatan 2026 (TPB)</option>
              <option value="2025">Angkatan 2025</option>
              <option value="2024">Angkatan 2024</option>
              <option value="2023">Angkatan 2023</option>
              <option value="2022">Angkatan 2022</option>
              <option value="2021">Angkatan 2021</option>
              <option value="2020">Angkatan 2020</option>
            </select>
          </div>

          {/* Sesi Presensi */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Sertakan Data Sesi Presensi (Opsional)
            </label>
            <select
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              disabled={loadingSessions}
              className="w-full bg-white border-2 border-slate-900 rounded-md px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] disabled:opacity-50"
            >
              <option value="">Tanpa Data Sesi (Data Mentah Mahasiswa Saja)</option>
              {sessions.map((ses) => (
                <option key={ses.id} value={ses.id}>
                  {ses.title} ({ses.date}) {ses.status === "closed" ? "[Tutup]" : "[Aktif]"}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Status Kehadiran (Selalu Tampil) */}
          <div className="p-3.5 bg-stone-50 border-2 border-slate-900 rounded-md shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Filter Status Kehadiran
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAttendanceStatus("all")}
                className={`py-2 px-2 rounded-md border-2 border-slate-900 transition-all cursor-pointer ${
                  attendanceStatus === "all"
                    ? "bg-amber-400 text-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-bold"
                    : "bg-white text-slate-700 hover:bg-stone-100"
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setAttendanceStatus("present")}
                className={`py-2 px-2 rounded-md border-2 border-slate-900 transition-all cursor-pointer ${
                  attendanceStatus === "present"
                    ? "bg-emerald-400 text-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-bold"
                    : "bg-white text-slate-700 hover:bg-stone-100"
                }`}
              >
                Hanya Hadir
              </button>
              <button
                type="button"
                onClick={() => setAttendanceStatus("absent")}
                className={`py-2 px-2 rounded-md border-2 border-slate-900 transition-all cursor-pointer ${
                  attendanceStatus === "absent"
                    ? "bg-rose-400 text-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-bold"
                    : "bg-white text-slate-700 hover:bg-stone-100"
                }`}
              >
                Belum Hadir
              </button>
            </div>

            {/* Helper Text Dinamis */}
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              {sessionId
                ? "Menyaring status kehadiran pada sesi yang dipilih."
                : startDate || endDate
                ? "Menyaring status kehadiran pada seluruh sesi dalam rentang tanggal tersebut."
                : attendanceStatus !== "all"
                ? "Menyaring berdasarkan riwayat kehadiran mahasiswa di seluruh sesi."
                : "Mode default: mengekspor seluruh data mentah mahasiswa."}
            </p>
          </div>

          {/* Rentang Tanggal (Opsional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Dari Tanggal (Opsional)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-white border-2 border-slate-900 rounded-md px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Sampai Tanggal (Opsional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-white border-2 border-slate-900 rounded-md px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)]"
              />
            </div>
          </div>

          {/* Checkbox Summary Sheet (Hanya untuk Excel) */}
          {format === "csv" ? (
            <div className="p-3 bg-stone-100 border-2 border-slate-300 rounded-md text-xs text-slate-600 font-medium flex items-start gap-2">
              <FileText className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>Format CSV mengekspor 1 tabel data mentah yang ringan dan cepat.</span>
            </div>
          ) : (
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeSummary}
                  onChange={(e) => setIncludeSummary(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-slate-900 rounded border-2 border-slate-900"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    Sertakan sheet Ringkasan & Rekap per Prodi
                  </span>
                  <span className="text-slate-600 block mt-0.5">
                    Menambahkan sheet rekapitulasi jumlah mahasiswa, partisi fakultas/TPB, dan persentase kehadiran per prodi.
                  </span>
                </div>
              </label>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="p-4 border-t-2 border-slate-900 bg-stone-50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={isExporting}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 underline cursor-pointer disabled:opacity-50"
          >
            Reset Filter
          </button>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isExporting}
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-4 py-2 text-sm transition-all cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              className="bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[5px_5px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-5 py-2 text-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin stroke-[2.5]" />
                  <span>Mengekspor Data...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 stroke-[2.5]" />
                  <span>Unduh {format === "csv" ? "CSV (.csv)" : "Excel (.xlsx)"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
