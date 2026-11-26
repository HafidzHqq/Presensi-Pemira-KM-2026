import { NextResponse } from "next/server";
import { buildAttendanceWorkbook } from "@/lib/attendance-export";
import {
  listAttendanceBySession,
  recordAttendance,
  deleteAttendance,
  getSessionById,
  getStudentsCount,
  getProdiFromNim,
  getAngkatanFromNim,
  getFakultasFromNim,
} from "@/lib/db-service";
import { requireAuth } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const session = await getSessionById(id);
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    }

    const attendance = await listAttendanceBySession(id);
    const { searchParams } = new URL(request.url);

    const fileBase = `rekap-pemira-${session.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

    if (searchParams.get("format") === "xlsx") {
      const buffer = await buildAttendanceWorkbook(session, attendance, await getStudentsCount(id));
      return new Response(new Uint8Array(buffer), {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${fileBase}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (searchParams.get("format") === "csv") {
      const escapeCsv = (val: string | number | null | undefined) =>
        `"${String(val ?? "").replace(/"/g, '""')}"`;
      const csvHeader =
        "No,NIM,Nama,Program Studi,Angkatan,Fakultas,Waktu Presensi,Status\r\n";
      const csvRows = attendance
        .map((a, i) =>
          [
            i + 1,
            a.nim,
            a.name,
            a.prodi || getProdiFromNim(a.nim) || "-",
            a.angkatan || getAngkatanFromNim(a.nim) || "-",
            a.fakultas || getFakultasFromNim(a.nim) || "-",
            a.scanned_at,
            "Terverifikasi",
          ]
            .map(escapeCsv)
            .join(",")
        )
        .join("\r\n");
      const csvContent = "\uFEFF" + csvHeader + csvRows;
      return new Response(csvContent, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${fileBase}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json({
      success: true,
      session,
      data: attendance,
      total: attendance.length,
      totalDpt: await getStudentsCount(id),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengambil daftar kehadiran";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = await request.json();
    const { nim, allowAutoRegisterName } = body;

    if (!nim || !nim.trim()) {
      return NextResponse.json({ error: "NIM wajib diisi." }, { status: 400 });
    }

    const result = await recordAttendance(id, nim, allowAutoRegisterName);

    // Return appropriate HTTP status codes based on business result
    if (result.status === "error") {
      return NextResponse.json({ ...result, error: result.message }, { status: 400 });
    }
    if (result.status === "session_closed" || result.status === "not_eligible") {
      return NextResponse.json({ ...result, error: result.message }, { status: 403 });
    }
    if (result.status === "already_attended") {
      return NextResponse.json({ ...result, error: result.message }, { status: 409 });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mencatat presensi";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const nim = searchParams.get("nim");

    if (!nim) {
      return NextResponse.json({ error: "Parameter NIM wajib disediakan." }, { status: 400 });
    }

    await deleteAttendance(id, nim);
    return NextResponse.json({ success: true, message: "Presensi berhasil dibatalkan." });
  } catch (error: unknown) {
    const statusCode = (error as { statusCode?: number }).statusCode;
    const message = error instanceof Error ? error.message : "Gagal menghapus presensi";
    const status = statusCode === 403 || statusCode === 404 ? statusCode : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
