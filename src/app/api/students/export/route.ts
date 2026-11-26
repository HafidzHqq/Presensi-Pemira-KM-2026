import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getSupabaseServerClient } from "@/lib/supabase";
import { Student } from "@/types";
import {
  getProdiFromNim,
  getAngkatanFromNim,
  getFakultasFromNim,
  UNKNOWN_PRODI,
  UNKNOWN_ANGKATAN,
} from "@/lib/nim-utils";
import { getTodayWibDateString } from "@/lib/date-utils";
import { requireAuth } from "@/lib/auth";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

type ExportStudentRow = Pick<Student, "nim" | "name" | "prodi" | "fakultas" | "angkatan">;

const BATCH_SIZE = 1000;

const SESSION_FIXED_SCOPE: Record<string, string> = {
  "session-fixed-tpb": "tpb",
  "session-fixed-fs": "fs",
  "session-fixed-fti": "fti",
  "session-fixed-ftik": "ftik",
};

function sanitizeFilterValue(value: string): string {
  return value.replace(/[\\%,.()"]/g, "").trim();
}

export async function GET(request: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "xlsx").toLowerCase();
    const q = searchParams.get("q") || undefined;
    const rawScope = (searchParams.get("scope") || "all").toLowerCase();
    const angkatan = searchParams.get("angkatan") || "all";
    const sessionId = searchParams.get("sessionId") || undefined;
    const scope =
      rawScope === "all" && sessionId && SESSION_FIXED_SCOPE[sessionId]
        ? SESSION_FIXED_SCOPE[sessionId]
        : rawScope;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const attendanceStatus = (searchParams.get("attendanceStatus") || "all").toLowerCase();
    const includeSummary = searchParams.get("includeSummary") === "true";

    const supabase = getSupabaseServerClient();
    const needle = q ? sanitizeFilterValue(q) : "";

    // 1. Fetch Students in Batches of 1,000 to handle all 21,857+ rows safely
    const allStudents: ExportStudentRow[] = [];
    let from = 0;
    let hasMore = true;

    while (hasMore) {
      let query = supabase
        .from("students")
        .select("nim, name, prodi, fakultas, angkatan")
        .like("nim", "1%");

      // Scope filter:
      if (scope === "tpb") {
        query = query.like("nim", "126%");
      } else if (scope === "fs") {
        query = query.eq("fakultas", "FAKULTAS SAINS").not("nim", "like", "126%");
      } else if (scope === "fti") {
        query = query.eq("fakultas", "FAKULTAS TEKNOLOGI INDUSTRI").not("nim", "like", "126%");
      } else if (scope === "ftik") {
        query = query.eq("fakultas", "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN").not("nim", "like", "126%");
      }

      // Angkatan filter:
      if (angkatan && angkatan !== "all") {
        query = query.eq("angkatan", angkatan);
      }

      // Search query filter:
      if (needle) {
        query = query.or(
          `nim.ilike.%${needle}%,name.ilike.%${needle}%,prodi.ilike.%${needle}%,fakultas.ilike.%${needle}%`
        );
      }

      const { data, error } = await query
        .order("nim", { ascending: true })
        .range(from, from + BATCH_SIZE - 1);

      if (error) throw new Error(error.message);

      if (!data || data.length === 0) {
        hasMore = false;
      } else {
        allStudents.push(...(data as ExportStudentRow[]));
        if (data.length < BATCH_SIZE) {
          hasMore = false;
        } else {
          from += BATCH_SIZE;
        }
      }
    }

    // 2. Fetch Attendance Data if sessionId, date range, or attendanceStatus is filtered
    let attendanceMap = new Map<string, { scanned_at: string; session_id?: string }>();
    const hasAttendanceContext = !!(sessionId || startDate || endDate || attendanceStatus !== "all");
    let sessionTitle = "";

    if (sessionId) {
      const { data: sessionData } = await supabase
        .from("sessions")
        .select("title")
        .eq("id", sessionId)
        .maybeSingle();
      if (sessionData) sessionTitle = sessionData.title;
    }

    if (hasAttendanceContext) {
      let attFrom = 0;
      let attHasMore = true;

      // Determine relevant sessions if date range without sessionId
      let relevantSessionIds: string[] = [];
      if (!sessionId && (startDate || endDate)) {
        let sQuery = supabase.from("sessions").select("id");
        if (startDate) sQuery = sQuery.gte("date", startDate);
        if (endDate) sQuery = sQuery.lte("date", endDate);
        const { data: sRows } = await sQuery;
        if (sRows && sRows.length > 0) {
          relevantSessionIds = sRows.map((s) => s.id);
        }
      }

      while (attHasMore) {
        let attQuery = supabase
          .from("attendance")
          .select("nim, scanned_at, session_id")
          .order("scanned_at", { ascending: false })
          .order("id", { ascending: true })
          .range(attFrom, attFrom + BATCH_SIZE - 1);

        if (sessionId) {
          attQuery = attQuery.eq("session_id", sessionId);
        } else if (relevantSessionIds.length > 0) {
          attQuery = attQuery.in("session_id", relevantSessionIds);
        } else if (!sessionId && (startDate || endDate) && !relevantSessionIds.length) {
          // Date range specified but no matching sessions found
          break;
        }

        if (startDate) {
          attQuery = attQuery.gte("scanned_at", `${startDate} 00:00:00`);
        }
        if (endDate) {
          attQuery = attQuery.lte("scanned_at", `${endDate} 23:59:59`);
        }

        const { data: attData, error: attError } = await attQuery;
        if (attError) throw new Error(attError.message);

        if (!attData || attData.length === 0) {
          attHasMore = false;
        } else {
          for (const row of attData) {
            if (!attendanceMap.has(row.nim)) {
              attendanceMap.set(row.nim, {
                scanned_at: row.scanned_at,
                session_id: row.session_id,
              });
            }
          }
          if (attData.length < BATCH_SIZE) {
            attHasMore = false;
          } else {
            attFrom += BATCH_SIZE;
          }
        }
      }
    }

    // 3. Filter by Attendance Status if applicable
    let finalStudents = allStudents;
    if (hasAttendanceContext && attendanceStatus !== "all") {
      if (attendanceStatus === "present") {
        finalStudents = allStudents.filter((s) => attendanceMap.has(s.nim));
      } else if (attendanceStatus === "absent") {
        finalStudents = allStudents.filter((s) => !attendanceMap.has(s.nim));
      }
    }

    const dateSlug = getTodayWibDateString();
    const scopeSlug = scope !== "all" ? `${scope}-` : "";

    const resolveStudentMeta = (student: ExportStudentRow) => {
      const derivedProdi = getProdiFromNim(student.nim);
      const derivedAngkatan = getAngkatanFromNim(student.nim);
      return {
        prodi: student.prodi || (derivedProdi !== UNKNOWN_PRODI ? derivedProdi : "-"),
        fakultas: student.fakultas || getFakultasFromNim(student.nim) || "-",
        angkatan:
          student.angkatan || (derivedAngkatan !== UNKNOWN_ANGKATAN ? derivedAngkatan : "-"),
      };
    };

    // 4. Jika format CSV, bangun string CSV dan kembalikan seketika
    if (format === "csv") {
      const escapeCsvCell = (val: string | number | null | undefined): string => {
        if (val === null || val === undefined) return "";
        const str = String(val);
        if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const csvHeaders = ["No", "NIM", "Nama Mahasiswa", "Program Studi", "Fakultas", "Angkatan"];
      if (hasAttendanceContext) {
        csvHeaders.push("Status Presensi", "Waktu Presensi");
      }

      const rows: string[] = [csvHeaders.map(escapeCsvCell).join(",")];

      finalStudents.forEach((student, index) => {
        const att = attendanceMap.get(student.nim);
        const isPresent = !!att;
        const meta = resolveStudentMeta(student);

        const rowValues: (string | number)[] = [
          index + 1,
          student.nim,
          student.name || "",
          meta.prodi,
          meta.fakultas,
          meta.angkatan,
        ];

        if (hasAttendanceContext) {
          rowValues.push(
            isPresent ? "Hadir" : "Belum Hadir",
            isPresent && att ? att.scanned_at : "-"
          );
        }

        rows.push(rowValues.map(escapeCsvCell).join(","));
      });

      const csvContent = "\uFEFF" + rows.join("\r\n");
      const filename = `data-mahasiswa-${scopeSlug}${dateSlug}.csv`;

      return new Response(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    // 5. Create Workbook with ExcelJS
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Presensi Pemira KM ITERA 2026";
    workbook.lastModifiedBy = "Presensi Pemira KM ITERA";
    workbook.created = new Date();
    workbook.modified = new Date();

    // -------------------------------------------------------------
    // SHEET 1: Data Mahasiswa (Raw Data - Selalu Dibuat)
    // -------------------------------------------------------------
    const sheetData = workbook.addWorksheet("Data Mahasiswa", {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    const columns: Partial<ExcelJS.Column>[] = [
      { header: "No", key: "no", width: 8 },
      { header: "NIM", key: "nim", width: 16 },
      { header: "Nama Mahasiswa", key: "name", width: 34 },
      { header: "Program Studi", key: "prodi", width: 30 },
      { header: "Fakultas", key: "fakultas", width: 36 },
      { header: "Angkatan", key: "angkatan", width: 12 },
    ];

    if (hasAttendanceContext) {
      columns.push(
        { header: "Status Presensi", key: "status_presensi", width: 18 },
        { header: "Waktu Presensi", key: "waktu_presensi", width: 22 }
      );
    }

    sheetData.columns = columns;

    // Header Styling Sheet 1
    const headerRow = sheetData.getRow(1);
    headerRow.height = 26;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FF0F172A" }, size: 10 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF1F5F9" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top: { style: "thin", color: { argb: "FF0F172A" } },
        left: { style: "thin", color: { argb: "FF0F172A" } },
        bottom: { style: "medium", color: { argb: "FF0F172A" } },
        right: { style: "thin", color: { argb: "FF0F172A" } },
      };
    });

    // Populate Rows Sheet 1
    finalStudents.forEach((student, index) => {
      const att = attendanceMap.get(student.nim);
      const isPresent = !!att;
      const meta = resolveStudentMeta(student);

      const rowValues: Record<string, string | number> = {
        no: index + 1,
        nim: String(student.nim || ""),
        name: student.name || "",
        prodi: meta.prodi,
        fakultas: meta.fakultas,
        angkatan: meta.angkatan,
      };

      if (hasAttendanceContext) {
        rowValues.status_presensi = isPresent ? "Hadir" : "Belum Hadir";
        rowValues.waktu_presensi = isPresent ? att.scanned_at : "-";
      }

      const row = sheetData.addRow(rowValues);
      row.height = 20;

      // Format cells
      row.getCell("no").alignment = { horizontal: "center", vertical: "middle" };
      const nimCell = row.getCell("nim");
      nimCell.numFmt = "@";
      nimCell.alignment = { horizontal: "center", vertical: "middle" };
      row.getCell("name").alignment = { vertical: "middle" };
      row.getCell("prodi").alignment = { vertical: "middle" };
      row.getCell("fakultas").alignment = { vertical: "middle" };
      row.getCell("angkatan").alignment = { horizontal: "center", vertical: "middle" };

      if (hasAttendanceContext) {
        const statusCell = row.getCell("status_presensi");
        statusCell.alignment = { horizontal: "center", vertical: "middle" };
        if (isPresent) {
          statusCell.font = { bold: true, color: { argb: "FF047857" } }; // Green
        } else {
          statusCell.font = { color: { argb: "FFDC2626" } }; // Red
        }
        row.getCell("waktu_presensi").alignment = { horizontal: "center", vertical: "middle" };
      }

      // Thin borders
      row.eachCell((cell) => {
        cell.border = {
          top: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
      });
    });

    // -------------------------------------------------------------
    // SHEET TAMBAHAN (HANYA JIKA includeSummary === true)
    // -------------------------------------------------------------
    if (includeSummary) {
      // Helper calculations for summary
      const scopeCounts = {
        tpb: { total: 0, hadir: 0 },
        fs: { total: 0, hadir: 0 },
        fti: { total: 0, hadir: 0 },
        ftik: { total: 0, hadir: 0 },
      };

      const prodiMap = new Map<string, { prodi: string; fakultas: string; total: number; hadir: number }>();

      finalStudents.forEach((s) => {
        const isPresent = attendanceMap.has(s.nim);
        const meta = resolveStudentMeta(s);

        // Group by scope
        if (s.nim.startsWith("126")) {
          scopeCounts.tpb.total++;
          if (isPresent) scopeCounts.tpb.hadir++;
        } else if (meta.fakultas === "FAKULTAS SAINS") {
          scopeCounts.fs.total++;
          if (isPresent) scopeCounts.fs.hadir++;
        } else if (meta.fakultas === "FAKULTAS TEKNOLOGI INDUSTRI") {
          scopeCounts.fti.total++;
          if (isPresent) scopeCounts.fti.hadir++;
        } else if (meta.fakultas === "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN") {
          scopeCounts.ftik.total++;
          if (isPresent) scopeCounts.ftik.hadir++;
        }

        // Group by prodi
        const prodiName = meta.prodi !== "-" ? meta.prodi : "Belum Ditentukan";
        const fakultasName = meta.fakultas;
        if (!prodiMap.has(prodiName)) {
          prodiMap.set(prodiName, { prodi: prodiName, fakultas: fakultasName, total: 0, hadir: 0 });
        }
        const pStat = prodiMap.get(prodiName)!;
        pStat.total++;
        if (isPresent) pStat.hadir++;
      });

      // --- SHEET 2: Ringkasan ---
      const sheetSummary = workbook.addWorksheet("Ringkasan");
      sheetSummary.views = [{ showGridLines: true }];

      // Title Banner
      sheetSummary.mergeCells("B2:G2");
      const titleCell = sheetSummary.getCell("B2");
      titleCell.value = "REKAPITULASI DATA MAHASISWA & PRESENSI PEMIRA KM ITERA 2026";
      titleCell.font = { bold: true, size: 14, color: { argb: "FF0F172A" } };
      titleCell.alignment = { vertical: "middle" };

      // Metadata info
      const metaRows = [
        ["Tanggal Ekspor", new Date().toLocaleString("id-ID")],
        ["Kelompok / Scope", scope.toUpperCase()],
        ["Angkatan", angkatan === "all" ? "Semua Angkatan" : angkatan],
        ["Sesi Presensi", sessionTitle || (sessionId ? sessionId : "Semua / Data Mentah")],
        ["Total Mahasiswa", finalStudents.length],
      ];

      metaRows.forEach((row, i) => {
        const r = sheetSummary.getRow(4 + i);
        r.getCell(2).value = row[0];
        r.getCell(2).font = { bold: true, size: 10, color: { argb: "FF475569" } };
        r.getCell(3).value = String(row[1]);
        r.getCell(3).font = { size: 10, color: { argb: "FF0F172A" } };
      });

      // Summary Table: Rekap Kelompok
      const tableStartRow = 11;
      const summaryHeader = sheetSummary.getRow(tableStartRow);
      summaryHeader.height = 24;

      const groupCols = hasAttendanceContext
        ? ["No", "Kelompok / Lingkup", "Total Pemilih", "Hadir", "Belum Hadir", "Partisipasi (%)"]
        : ["No", "Kelompok / Lingkup", "Total Mahasiswa"];

      groupCols.forEach((colName, idx) => {
        const cell = summaryHeader.getCell(2 + idx);
        cell.value = colName;
        cell.font = { bold: true, color: { argb: "FF0F172A" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = {
          top: { style: "medium", color: { argb: "FF0F172A" } },
          bottom: { style: "medium", color: { argb: "FF0F172A" } },
          left: { style: "thin", color: { argb: "FF0F172A" } },
          right: { style: "thin", color: { argb: "FF0F172A" } },
        };
      });

      const scopeDataList = [
        { label: "TPB (Tahap Persiapan Bersama / Angkatan 2026)", ...scopeCounts.tpb },
        { label: "Fakultas Sains (FS)", ...scopeCounts.fs },
        { label: "Fakultas Teknologi Industri (FTI)", ...scopeCounts.fti },
        { label: "Fakultas Teknologi Infrastruktur & Kewilayahan (FTIK)", ...scopeCounts.ftik },
      ];

      scopeDataList.forEach((item, idx) => {
        const r = sheetSummary.getRow(tableStartRow + 1 + idx);
        r.height = 20;
        r.getCell(2).value = idx + 1;
        r.getCell(2).alignment = { horizontal: "center" };
        r.getCell(3).value = item.label;
        r.getCell(4).value = item.total;
        r.getCell(4).alignment = { horizontal: "center" };

        if (hasAttendanceContext) {
          const belum = item.total - item.hadir;
          const pct = item.total > 0 ? (item.hadir / item.total) * 100 : 0;
          r.getCell(5).value = item.hadir;
          r.getCell(5).alignment = { horizontal: "center" };
          r.getCell(6).value = belum;
          r.getCell(6).alignment = { horizontal: "center" };
          r.getCell(7).value = `${pct.toFixed(1)}%`;
          r.getCell(7).alignment = { horizontal: "center" };
        }

        r.eachCell({ includeEmpty: false }, (cell, colNumber) => {
          if (colNumber >= 2 && colNumber <= (hasAttendanceContext ? 7 : 4)) {
            cell.border = {
              top: { style: "thin", color: { argb: "FFE2E8F0" } },
              bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
              left: { style: "thin", color: { argb: "FFE2E8F0" } },
              right: { style: "thin", color: { argb: "FFE2E8F0" } },
            };
          }
        });
      });

      sheetSummary.getColumn(2).width = 6;
      sheetSummary.getColumn(3).width = 46;
      sheetSummary.getColumn(4).width = 16;
      sheetSummary.getColumn(5).width = 14;
      sheetSummary.getColumn(6).width = 14;
      sheetSummary.getColumn(7).width = 16;

      // --- SHEET 3: Rekap per Prodi ---
      const sheetProdi = workbook.addWorksheet("Rekap per Prodi", {
        views: [{ state: "frozen", ySplit: 1 }],
      });

      const prodiCols = hasAttendanceContext
        ? [
            { header: "No", key: "no", width: 6 },
            { header: "Fakultas", key: "fakultas", width: 34 },
            { header: "Program Studi", key: "prodi", width: 34 },
            { header: "Total Mahasiswa", key: "total", width: 16 },
            { header: "Hadir", key: "hadir", width: 14 },
            { header: "Belum Hadir", key: "belum", width: 14 },
            { header: "Partisipasi (%)", key: "pct", width: 16 },
          ]
        : [
            { header: "No", key: "no", width: 6 },
            { header: "Fakultas", key: "fakultas", width: 34 },
            { header: "Program Studi", key: "prodi", width: 34 },
            { header: "Total Mahasiswa", key: "total", width: 18 },
          ];

      sheetProdi.columns = prodiCols;

      const prodiHeaderRow = sheetProdi.getRow(1);
      prodiHeaderRow.height = 24;
      prodiHeaderRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: "FF0F172A" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = {
          top: { style: "medium", color: { argb: "FF0F172A" } },
          bottom: { style: "medium", color: { argb: "FF0F172A" } },
          left: { style: "thin", color: { argb: "FF0F172A" } },
          right: { style: "thin", color: { argb: "FF0F172A" } },
        };
      });

      const sortedProdis = Array.from(prodiMap.values()).sort((a, b) => {
        if (a.fakultas !== b.fakultas) return a.fakultas.localeCompare(b.fakultas);
        return a.prodi.localeCompare(b.prodi);
      });

      sortedProdis.forEach((item, idx) => {
        const belum = item.total - item.hadir;
        const pct = item.total > 0 ? (item.hadir / item.total) * 100 : 0;

        const rowValues: Record<string, string | number> = {
          no: idx + 1,
          fakultas: item.fakultas,
          prodi: item.prodi,
          total: item.total,
        };

        if (hasAttendanceContext) {
          rowValues.hadir = item.hadir;
          rowValues.belum = belum;
          rowValues.pct = `${pct.toFixed(1)}%`;
        }

        const r = sheetProdi.addRow(rowValues);
        r.height = 20;

        r.getCell("no").alignment = { horizontal: "center" };
        r.getCell("total").alignment = { horizontal: "center" };
        if (hasAttendanceContext) {
          r.getCell("hadir").alignment = { horizontal: "center" };
          r.getCell("belum").alignment = { horizontal: "center" };
          r.getCell("pct").alignment = { horizontal: "center" };
        }

        r.eachCell((cell) => {
          cell.border = {
            top: { style: "thin", color: { argb: "FFE2E8F0" } },
            bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
            left: { style: "thin", color: { argb: "FFE2E8F0" } },
            right: { style: "thin", color: { argb: "FFE2E8F0" } },
          };
        });
      });
    }

    // 6. Generate and stream buffer
    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `data-mahasiswa-${scopeSlug}${dateSlug}.xlsx`;

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: unknown) {
    console.error("Export Excel error:", error);
    const message = error instanceof Error ? error.message : "Gagal mengekspor data ke Excel";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
