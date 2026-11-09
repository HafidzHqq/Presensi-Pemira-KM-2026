import { NextRequest, NextResponse } from "next/server";
import {
  getProdiFromNim,
  getAngkatanFromNim,
  listSessions,
  listAllStudentsCached,
  listAttendanceBySession,
} from "@/lib/db-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const requestedSessionId = searchParams.get("sessionId");

    // Semua sesi beserta jumlah presensinya.
    const allSessions = await listSessions();

    let session =
      (requestedSessionId
        ? allSessions.find((item) => item.id === requestedSessionId)
        : null) || null;
    if (!session) {
      session = allSessions.find((item) => item.status === "active") || allSessions[0] || null;
    }

    const allStudents = await listAllStudentsCached();
    const totalDpt = allStudents.length;

    const attendances = session ? await listAttendanceBySession(session.id) : [];

    const totalHadir = attendances.length;
    const persentase =
      totalDpt > 0 ? parseFloat(((totalHadir / totalDpt) * 100).toFixed(1)) : 0;
    const belumHadir = Math.max(0, totalDpt - totalHadir);

    // Presensi terbaru (10 terakhir).
    const recentAttendees = attendances.slice(0, 10).map((att) => {
      const timePart = att.scanned_at ? att.scanned_at.split(" ")[1]?.substring(0, 8) : "";
      return {
        id: att.id,
        nim: att.nim,
        name: att.name,
        prodi: getProdiFromNim(att.nim),
        angkatan: getAngkatanFromNim(att.nim),
        scanned_at: att.scanned_at,
        timeFormatted: timePart ? `${timePart} WIB` : "-",
      };
    });

    // Rincian per angkatan.
    const angkatanYears = ["2022", "2023", "2024", "2025"];
    const angkatanMap: Record<string, { total: number; hadir: number }> = {};
    for (const year of angkatanYears) {
      angkatanMap[year] = { total: 0, hadir: 0 };
    }

    allStudents.forEach((student) => {
      const year = getAngkatanFromNim(student.nim);
      if (angkatanMap[year]) {
        angkatanMap[year].total += 1;
      }
    });

    attendances.forEach((att) => {
      const year = getAngkatanFromNim(att.nim);
      if (angkatanMap[year]) {
        angkatanMap[year].hadir += 1;
      }
    });

    const angkatan = angkatanYears.map((year) => {
      const data = angkatanMap[year] || { total: 0, hadir: 0 };
      const pct = data.total > 0 ? Math.round((data.hadir / data.total) * 100) : 0;
      return {
        year,
        label: `Angkatan ${year}`,
        hadir: data.hadir,
        total: data.total,
        persentase: pct,
      };
    });

    return NextResponse.json({
      success: true,
      session,
      allSessions,
      stats: {
        totalHadir,
        totalDpt,
        persentase,
        belumHadir,
      },
      angkatan,
      recentAttendees,
      serverTime: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
