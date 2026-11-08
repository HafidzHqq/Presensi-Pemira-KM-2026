import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getProdiFromNim, getAngkatanFromNim } from "@/lib/db-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const requestedSessionId = searchParams.get("sessionId");

    // All sessions
    const allSessions = await query<any>(`
      SELECT s.*, 
        (SELECT COUNT(*)::int FROM attendance a WHERE a.session_id = s.id) as total_attendance
      FROM sessions s
      ORDER BY s.date DESC, s.created_at DESC
    `);

    let session = null;
    if (requestedSessionId) {
      session = allSessions.find((s) => s.id === requestedSessionId) || null;
    }
    if (!session) {
      session = allSessions.find((s) => s.status === "active") || allSessions[0] || null;
    }

    const countStudentsRes = await query<{ count: number }>("SELECT count(*)::int as count FROM students");
    const totalDpt = countStudentsRes[0]?.count || 0;

    let attendances: any[] = [];
    if (session) {
      attendances = await query<any>(`
        SELECT a.id, a.session_id, a.nim, a.name, a.scanned_at
        FROM attendance a
        WHERE a.session_id = $1
        ORDER BY a.scanned_at DESC
      `, [session.id]);
    }

    const totalHadir = attendances.length;
    const persentase = totalDpt > 0 ? parseFloat(((totalHadir / totalDpt) * 100).toFixed(1)) : 0;
    const belumHadir = Math.max(0, totalDpt - totalHadir);

    // Recent attendees (latest 10)
    const recentAttendees = attendances.slice(0, 10).map((att) => {
      let timeFormatted = "-";
      if (att.scanned_at) {
        const d = new Date(att.scanned_at);
        if (!isNaN(d.getTime())) {
          const hh = String(d.getHours()).padStart(2, "0");
          const mm = String(d.getMinutes()).padStart(2, "0");
          const ss = String(d.getSeconds()).padStart(2, "0");
          timeFormatted = `${hh}:${mm}:${ss} WIB`;
        }
      }
      return {
        id: att.id,
        nim: att.nim,
        name: att.name,
        prodi: getProdiFromNim(att.nim),
        angkatan: getAngkatanFromNim(att.nim),
        scanned_at: att.scanned_at,
        timeFormatted,
      };
    });

    // Angkatan breakdown
    const angkatanYears = ["2022", "2023", "2024", "2025"];
    const angkatanMap: Record<string, { total: number; hadir: number }> = {};
    for (const y of angkatanYears) {
      angkatanMap[y] = { total: 0, hadir: 0 };
    }

    const allStudents = await query<{ nim: string }>("SELECT nim FROM students");
    allStudents.forEach((st) => {
      const yr = getAngkatanFromNim(st.nim);
      if (angkatanMap[yr]) {
        angkatanMap[yr].total += 1;
      }
    });

    attendances.forEach((att) => {
      const yr = getAngkatanFromNim(att.nim);
      if (angkatanMap[yr]) {
        angkatanMap[yr].hadir += 1;
      }
    });

    const angkatan = angkatanYears.map((yr) => {
      const data = angkatanMap[yr] || { total: 0, hadir: 0 };
      const pct = data.total > 0 ? Math.round((data.hadir / data.total) * 100) : 0;
      return {
        year: yr,
        label: `Angkatan ${yr}`,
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
