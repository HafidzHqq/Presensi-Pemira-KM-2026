import { NextResponse } from "next/server";
import { updateStudent, deleteStudent, getStudentById } from "@/lib/db-service";
import { requireAuth } from "@/lib/auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = await request.json();
    const { nim, name } = body;

    if (!nim || !name) {
      return NextResponse.json(
        { error: "NIM dan Nama wajib diisi." },
        { status: 400 }
      );
    }

    const updated = await updateStudent(id, nim, name);
    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memperbarui mahasiswa";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const existing = await getStudentById(id);
    if (!existing) {
      return NextResponse.json({ error: "Mahasiswa tidak ditemukan." }, { status: 404 });
    }

    await deleteStudent(id);
    return NextResponse.json({ success: true, message: "Mahasiswa berhasil dihapus." });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal menghapus mahasiswa";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
