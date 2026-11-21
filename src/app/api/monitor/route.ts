import { NextRequest, NextResponse } from "next/server";
import {
  getProdiFromNim,
  getAngkatanFromNim,
  getAngkatanStats,
  getStudentsCount,
  listRecentAttendance,
  listSessions,
} from "@/lib/db-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const requestedSessionId = searchParams.get("sessionId");

    const allSessions = await listSessions();

    let session =
      (requestedSessionId
        ? allSessions.find((item) => item.id === requestedSessionId)
        : null) || null;
    if (!session) {
      session = allSessions.find((item) => item.status === "active") || allSessions[0] || null;
    }

    const sessionId = session?.id || "";

    // Agregat dihitung Postgres; tidak ada 21.000 baris yang ditarik ke Node.
    const [totalDpt, angkatanStats, recentAttendance] = await Promise.all([
      getStudentsCount(sessionId),
      getAngkatanStats(sessionId),
      sessionId ? listRecentAttendance(sessionId, 10) : Promise.resolve([]),
    ]);

    const totalHadir = session?.total_attendance ?? 0;
    const persentase =
      totalDpt > 0 ? parseFloat(((totalHadir / totalDpt) * 100).toFixed(1)) : 0;
    const belumHadir = Math.max(0, totalDpt - totalHadir);

    const recentAttendees = recentAttendance.map((att) => {
      const timePart = att.scanned_at ? att.scanned_at.split(" ")[1]?.substring(0, 8) : "";
      return {
        id: att.id,
        nim: att.nim,
        name: att.name,
        prodi: att.prodi || getProdiFromNim(att.nim),
        angkatan: att.angkatan || getAngkatanFromNim(att.nim),
        scanned_at: att.scanned_at,
        timeFormatted: timePart ? `${timePart} WIB` : "-",
      };
    });

    const angkatan = angkatanStats
      .map((row) => ({
        year: row.year,
        label: `Angkatan ${row.year}`,
        hadir: row.hadir,
        total: row.total,
        persentase: row.total > 0 ? Math.round((row.hadir / row.total) * 100) : 0,
      }))
      .sort((a, b) => a.year.localeCompare(b.year));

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
