import { NextResponse } from "next/server";
import { getSessionById, updateSession, deleteSession } from "@/lib/db-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSessionById(id);
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: session });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengambil data sesi";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, date, note, status } = body;

    const updated = await updateSession(id, { title, date, note, status });
    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memperbarui sesi";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await getSessionById(id);
    if (!existing) {
      return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    }

    await deleteSession(id);
    return NextResponse.json({ success: true, message: "Sesi berhasil dihapus." });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal menghapus sesi";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
