import { NextResponse } from "next/server";
import { queryStudents, createStudent } from "@/lib/db-service";
import { requireAuth } from "@/lib/auth";

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

function toBoundedInt(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export async function GET(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || undefined;
    const limit = toBoundedInt(searchParams.get("limit"), DEFAULT_LIMIT, 1, MAX_LIMIT);
    const offset = toBoundedInt(searchParams.get("offset"), 0, 0, 1_000_000);
    const sessionId = searchParams.get("sessionId") || undefined;

    const { rows, total } = await queryStudents(query, limit, offset, sessionId);
    return NextResponse.json({
      success: true,
      data: rows,
      total,
      limit,
      offset,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengambil data mahasiswa";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const body = await request.json();
    const { nim, name } = body;

    if (!nim || !name) {
      return NextResponse.json(
        { error: "NIM dan Nama mahasiswa wajib diisi." },
        { status: 400 }
      );
    }

    const student = await createStudent(nim, name);
    return NextResponse.json({ success: true, data: student }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal menambahkan mahasiswa";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
