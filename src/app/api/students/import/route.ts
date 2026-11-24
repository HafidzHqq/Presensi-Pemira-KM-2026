import { NextResponse } from "next/server";
import { importStudents } from "@/lib/db-service";
import { requireAuth } from "@/lib/auth";

export async function POST(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const body = await request.json();
    const { students } = body;

    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json(
        { error: "Format data tidak valid. Diperlukan array mahasiswa." },
        { status: 400 }
      );
    }

    const result = await importStudents(students);
    return NextResponse.json({
      success: true,
      message: `Import selesai: ${result.inserted} baru ditambahkan, ${result.updated} diperbarui.`,
      result,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengimpor data";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
