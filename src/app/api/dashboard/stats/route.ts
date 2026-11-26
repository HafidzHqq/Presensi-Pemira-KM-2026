import { NextRequest, NextResponse } from "next/server";
import { getStudentsCount, listAttendanceBySession, listSessions } from "@/lib/db-service";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Data dasbor: daftar sesi, sesi terpilih, jumlah DPT, dan daftar hadir.
 *
 * `?since=<scanned_at>` mengembalikan HANYA presensi baru sejak waktu itu
 * (dipakai sinkron latar setelah "Tandai Hadir"), supaya egress Supabase tidak
 * membengkak menarik seluruh daftar hadir di setiap klik.
 */
export async function GET(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const requestedSessionId = searchParams.get("sessionId");
    const since = searchParams.get("since") || undefined;

    const allSessions = await listSessions();

    let currentSession =
      (requestedSessionId
        ? allSessions.find((item) => item.id === requestedSessionId)
        : null) || null;
    if (!currentSession) {
      currentSession =
        allSessions.find((item) => item.status === "active") || allSessions[0] || null;
    }

    const sessionId = currentSession?.id || "";
    // Delta hanya sah bila sesi yang diminta memang sesi yang dikembalikan.
    const isDelta = Boolean(since && sessionId && sessionId === requestedSessionId);

    const [totalDpt, attendances] = await Promise.all([
      getStudentsCount(sessionId),
      sessionId
        ? listAttendanceBySession(sessionId, isDelta ? { since } : {})
        : Promise.resolve([]),
    ]);

    const votedCount = currentSession?.total_attendance ?? attendances.length;

    return NextResponse.json({
      success: true,
      currentSession,
      allSessions,
      metrics: {
        totalDpt,
        votedCount,
        participationRate: totalDpt > 0 ? Math.round((votedCount / totalDpt) * 100) : 0,
      },
      delta: isDelta,
      attendances,
    });
  } catch (err: unknown) {
    console.error("Dashboard stats error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat statistik dashboard" },
      { status: 500 }
    );
  }
}
