import { NextResponse } from "next/server";
import { listStudents, createStudent } from "@/lib/db-service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || undefined;
    const students = await listStudents(query);
    return NextResponse.json({ success: true, data: students });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengambil data mahasiswa";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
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
