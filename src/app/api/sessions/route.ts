import { NextResponse } from "next/server";
import { listSessions, createSession } from "@/lib/db-service";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const sessions = await listSessions();
    return NextResponse.json({ success: true, data: sessions });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengambil daftar sesi";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const body = await request.json();
    const { title, date, note } = body;

    if (!title || !date) {
      return NextResponse.json(
        { error: "Judul sesi dan tanggal wajib diisi." },
        { status: 400 }
      );
    }

    const session = await createSession({ title, date, note });
    return NextResponse.json({ success: true, data: session }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal membuat sesi";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
