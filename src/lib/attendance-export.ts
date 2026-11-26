import writeExcelFile from "write-excel-file/node";
import type { Attendance, Session } from "./db";
import {
  getProdiFromNim,
  getAngkatanFromNim,
  getFakultasFromNim,
  UNKNOWN_PRODI,
  UNKNOWN_ANGKATAN,
} from "./nim-utils";

type Cell = Record<string, unknown> | null;

const COLS = 7;
const BRAND = "#991B1B";
const BORDER = "#D6D3D1";
const ZEBRA = "#FAF7F2";
const MUTED = "#57534E";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-11-23 20:21:56" -> "23 Nov 2026, 20:21:56" */
function formatScannedAt(value?: string | null): string {
  if (!value) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2}:\d{2})/.exec(value);
  if (!m) return value;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}, ${m[4]}`;
}

/** "2026-11-23" -> "23 November 2026" */
function formatDate(value?: string | null): string {
  if (!value) return "-";
  const d = new Date(`${value.slice(0, 10)}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
}

const SMALL_WORDS = new Set(["dan", "&", "di", "ke", "dari"]);

/** "TEKNIK GEOFISIKA" -> "Teknik Geofisika" */
function titleCase(value?: string | null): string {
  if (!value) return "-";
  return value
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function spanRow(cell: Record<string, unknown>): Cell[] {
  return [{ ...cell, columnSpan: COLS }, ...Array(COLS - 1).fill(null)];
}

function summaryRow(label: string, value: string, bold = false): Cell[] {
  return [
    { value: label, columnSpan: 2, textColor: MUTED, fontSize: 10 },
    null,
    { value, fontWeight: bold ? "bold" : undefined, align: "left" },
    ...Array(COLS - 3).fill(null),
  ];
}

export async function buildAttendanceWorkbook(
  session: Pick<Session, "title" | "date" | "status">,
  attendance: Attendance[],
  totalDpt: number
): Promise<Buffer> {
  // Urut dari yang hadir paling awal.
  const rows = [...attendance].sort((a, b) => (a.scanned_at || "").localeCompare(b.scanned_at || ""));
  const hadir = rows.length;
  const persen = totalDpt > 0 ? ((hadir / totalDpt) * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 }) : "0";
  const now = new Date().toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const headerStyle = {
    fontWeight: "bold",
    textColor: "#FFFFFF",
    backgroundColor: BRAND,
    align: "center",
    alignVertical: "center",
    height: 22,
    borderColor: BRAND,
    borderStyle: "thin",
  };

  const sheet: Cell[][] = [
    spanRow({ value: "PEMIRA KM ITERA 2026", fontWeight: "bold", textColor: BRAND, fontSize: 10 }),
    spanRow({ value: `Rekap Presensi — ${session.title}`, fontWeight: "bold", fontSize: 16, height: 26, alignVertical: "center" }),
    spanRow({
      value: `Tanggal sesi: ${formatDate(session.date)}  ·  Status: ${session.status === "active" ? "Aktif" : "Ditutup"}  ·  Diunduh: ${now} WIB`,
      fontStyle: "italic",
      textColor: MUTED,
      fontSize: 10,
    }),
    [],
    summaryRow("Total DPT", totalDpt.toLocaleString("id-ID")),
    summaryRow("Hadir", hadir.toLocaleString("id-ID"), true),
    summaryRow("Belum hadir", Math.max(0, totalDpt - hadir).toLocaleString("id-ID")),
    summaryRow("Partisipasi", `${persen}%`, true),
    [],
    ["No", "NIM", "Nama Mahasiswa", "Program Studi", "Angkatan", "Fakultas", "Waktu Presensi (WIB)"].map((value) => ({
      value,
      ...headerStyle,
    })),
  ];
  const headerRowCount = sheet.length;

  if (rows.length === 0) {
    sheet.push(
      spanRow({ value: "Belum ada presensi pada sesi ini.", align: "center", fontStyle: "italic", textColor: MUTED, height: 22 })
    );
  }

  rows.forEach((a, i) => {
    const base = {
      borderColor: BORDER,
      borderStyle: "thin",
      alignVertical: "center",
      backgroundColor: i % 2 === 1 ? ZEBRA : undefined,
    };
    const derivedProdi = getProdiFromNim(a.nim);
    const derivedAngkatan = getAngkatanFromNim(a.nim);
    const prodiVal = a.prodi || (derivedProdi !== UNKNOWN_PRODI ? derivedProdi : null);
    const angkatanVal = a.angkatan || (derivedAngkatan !== UNKNOWN_ANGKATAN ? derivedAngkatan : "-");
    const fakultasVal = a.fakultas || getFakultasFromNim(a.nim);
    sheet.push([
      { ...base, value: i + 1, align: "center" },
      { ...base, value: a.nim, type: String, align: "center" },
      { ...base, value: a.name },
      { ...base, value: titleCase(prodiVal) },
      { ...base, value: angkatanVal, type: String, align: "center" },
      { ...base, value: titleCase(fakultasVal) },
      { ...base, value: formatScannedAt(a.scanned_at), align: "center" },
    ]);
  });

  return writeExcelFile(sheet as never, {
    sheet: "Presensi",
    columns: [{ width: 6 }, { width: 14 }, { width: 34 }, { width: 30 }, { width: 10 }, { width: 46 }, { width: 22 }],
    stickyRowsCount: headerRowCount,
    fontFamily: "Calibri",
    fontSize: 11,
  } as never).toBuffer();
}
