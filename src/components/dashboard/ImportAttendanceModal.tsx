"use client";

import React, { useRef, useState } from "react";
import Papa from "papaparse";
import { FileSpreadsheet, Upload, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export interface ImportAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId?: string;
  sessionTitle?: string;
  isClosed?: boolean;
  onSuccess: () => void;
}

interface ImportResult {
  inserted: number;
  alreadyAttended: number;
  notFound: string[];
  notEligible: string[];
  invalid: number;
}

type Cell = string | number | boolean | Date | null | undefined;

const NIM_PATTERN = /^\d{6,15}$/;

function normalizeNim(value: Cell): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : "";
  return String(value)
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replace(/\.0+$/, "");
}

/**
 * Ambil NIM dari tabel mentah. Kalau ada baris judul berisi "NIM", pakai
 * kolom itu; kalau tidak, ambil sel pertama yang berbentuk NIM di tiap baris.
 */
function extractNims(rows: Cell[][]): string[] {
  let headerRow = -1;
  let nimCol = -1;
  for (let r = 0; r < Math.min(rows.length, 15) && nimCol < 0; r++) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length; c++) {
      const text = String(row[c] ?? "")
        .replace(/[\u200B-\u200D\uFEFF]/g, "")
        .trim()
        .toLowerCase();
      if (text === "nim" || text.startsWith("nim ") || text.startsWith("nim_") || text.startsWith("nim.")) {
        headerRow = r;
        nimCol = c;
        break;
      }
    }
  }

  const result: string[] = [];
  if (nimCol >= 0) {
    for (let r = headerRow + 1; r < rows.length; r++) {
      const nim = normalizeNim(rows[r]?.[nimCol]);
      if (nim) result.push(nim);
    }
    return result;
  }

  for (const row of rows) {
    for (const cell of row || []) {
      const nim = normalizeNim(cell);
      if (NIM_PATTERN.test(nim)) {
        result.push(nim);
        break;
      }
    }
  }
  return result;
}

async function readRowsFromFile(file: File): Promise<Cell[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/universal");
    return (await readSheet(file)) as Cell[][];
  }
  if (name.endsWith(".xls")) {
    throw new Error("Format .xls lama tidak didukung. Simpan ulang file sebagai .xlsx atau .csv.");
  }
  return new Promise((resolve, reject) => {
    Papa.parse<string[]>(file, {
      skipEmptyLines: true,
      complete: (res) => resolve(res.data),
      error: (err) => reject(err),
    });
  });
}

export function ImportAttendanceModal({
  isOpen,
  onClose,
  sessionId,
  sessionTitle,
  isClosed,
  onSuccess,
}: ImportAttendanceModalProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [fileNims, setFileNims] = useState<string[]>([]);
  const [parsing, setParsing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setFileName(null);
      setPasteText("");
      setFileNims([]);
      setError(null);
      setResult(null);
    }
  }, [isOpen]);

  const pastedNims = React.useMemo(
    () =>
      pasteText.trim()
        ? extractNims(pasteText.split(/\r?\n/).map((line) => line.split(/[\t,;]/)))
        : [],
    [pasteText]
  );

  const nims = fileName ? fileNims : pastedNims;
  const uniqueCount = React.useMemo(() => new Set(nims).size, [nims]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);
    setParsing(true);
    try {
      const rows = await readRowsFromFile(file);
      const found = extractNims(rows);
      if (found.length === 0) {
        throw new Error("Tidak ada NIM yang terbaca. Pastikan file punya kolom berjudul \"NIM\".");
      }
      setFileName(file.name);
      setFileNims(found);
    } catch (err) {
      setFileName(null);
      setFileNims([]);
      setError(err instanceof Error ? err.message : "Gagal membaca file.");
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const clearFile = () => {
    setFileName(null);
    setFileNims([]);
    setResult(null);
  };

  const handleSubmit = async () => {
    if (!sessionId || nims.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/attendance/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nims }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Gagal mengimpor kehadiran");
      setResult(data.result as ImportResult);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghubungi server");
    } finally {
      setSubmitting(false);
    }
  };

  const disabledReason = !sessionId
    ? "Pilih sesi terlebih dahulu."
    : isClosed
      ? "Sesi ini sudah ditutup. Buka kembali sesi untuk mengimpor kehadiran."
      : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Import Kehadiran"
      description={
        sessionTitle
          ? `Tandai hadir mahasiswa dari file Excel/CSV pada sesi "${sessionTitle}".`
          : "Tandai hadir mahasiswa dari file Excel/CSV."
      }
      size="lg"
    >
      <div className="p-6 space-y-4">
        {(error || disabledReason) && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
            {error || disabledReason}
          </div>
        )}

        {result ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              {[
                { label: "Berhasil", value: result.inserted, cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
                { label: "Sudah hadir", value: result.alreadyAttended, cls: "bg-amber-50 text-amber-800 border-amber-200" },
                { label: "Tidak terdaftar", value: result.notFound.length, cls: "bg-rose-50 text-rose-800 border-rose-200" },
                { label: "Di luar cakupan", value: result.notEligible.length, cls: "bg-stone-50 text-stone-700 border-stone-200" },
              ].map((item) => (
                <div key={item.label} className={`rounded-xl border p-3 ${item.cls}`}>
                  <div className="text-2xl font-bold tabular-nums">{item.value.toLocaleString("id-ID")}</div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide mt-0.5">{item.label}</div>
                </div>
              ))}
            </div>
            {result.invalid > 0 && (
              <p className="text-xs text-slate-500">{result.invalid} baris dilewati karena NIM tidak valid.</p>
            )}
            {(result.notFound.length > 0 || result.notEligible.length > 0) && (
              <details className="text-xs text-slate-600">
                <summary className="cursor-pointer font-semibold">Lihat NIM yang tidak tercatat</summary>
                <p className="mt-2 font-mono break-words max-h-40 overflow-auto bg-stone-50 border border-stone-200 rounded-lg p-2">
                  {[...result.notFound, ...result.notEligible].join(", ")}
                </p>
              </details>
            )}
          </div>
        ) : (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />

            {fileName ? (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-300 bg-stone-50">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-700 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{fileName}</div>
                    <div className="text-xs text-slate-500">
                      {uniqueCount.toLocaleString("id-ID")} NIM unik terbaca
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearFile}
                  className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                  aria-label="Hapus file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={parsing}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className="w-full flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-slate-500 hover:bg-stone-50 text-slate-600 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-6 h-6" />
                <span className="text-sm font-semibold">
                  {parsing ? "Membaca file..." : "Pilih atau seret file Excel (.xlsx) / CSV"}
                </span>
                <span className="text-xs text-slate-500">
                  File harus punya kolom berjudul <strong>NIM</strong>. Kolom lain diabaikan.
                </span>
              </button>
            )}

            {!fileName && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600">
                  Atau tempel daftar NIM (satu per baris):
                </label>
                <textarea
                  rows={4}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={"121140001\n122140015"}
                  className="w-full p-3 font-mono text-base md:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-hidden"
                />
                {pastedNims.length > 0 && (
                  <p className="text-xs text-slate-500">
                    {uniqueCount.toLocaleString("id-ID")} NIM unik terbaca
                  </p>
                )}
              </div>
            )}
          </>
        )}

        <div className="flex gap-2.5 pt-3 border-t border-slate-100 justify-end">
          <Button type="button" variant="secondary" disabled={submitting} onClick={onClose}>
            {result ? "Tutup" : "Batal"}
          </Button>
          {!result && (
            <Button
              type="button"
              variant="primary"
              disabled={submitting || parsing || nims.length === 0 || Boolean(disabledReason)}
              onClick={handleSubmit}
              className="text-sm font-semibold"
            >
              {submitting
                ? "Mengimpor..."
                : `Tandai Hadir${uniqueCount ? ` (${uniqueCount.toLocaleString("id-ID")})` : ""}`}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
