import { NextRequest, NextResponse } from "next/server";
import { getStudentsCount, listSessions } from "@/lib/db-service";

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

    // Monitor dipolling tiap 2,5 detik: cukup angka agregat, tanpa daftar
    // nama/angkatan (tidak ditampilkan) supaya egress tetap kecil.
    const totalDpt = await getStudentsCount(sessionId);

    const totalHadir = session?.total_attendance ?? 0;
    const persentase =
      totalDpt > 0 ? parseFloat(((totalHadir / totalDpt) * 100).toFixed(1)) : 0;
    const belumHadir = Math.max(0, totalDpt - totalHadir);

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
      serverTime: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
