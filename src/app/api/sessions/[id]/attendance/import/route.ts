import { NextResponse } from "next/server";
import { importAttendance } from "@/lib/db-service";
import { requireAuth } from "@/lib/auth";

const MAX_ROWS = 50_000;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const nims: unknown = body?.nims;

    if (!Array.isArray(nims) || nims.length === 0) {
      return NextResponse.json(
        { error: "Daftar NIM kosong. Pastikan file berisi kolom NIM." },
        { status: 400 }
      );
    }
    if (nims.length > MAX_ROWS) {
      return NextResponse.json(
        { error: `Maksimal ${MAX_ROWS.toLocaleString("id-ID")} baris per import.` },
        { status: 400 }
      );
    }

    const result = await importAttendance(id, nims.map((n) => String(n ?? "")));
    return NextResponse.json({ success: true, result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengimpor kehadiran";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
