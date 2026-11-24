import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "presensi-mahasiswa-itera-super-secure-jwt-key-2026"
);

export const COOKIE_NAME = "presensi_admin_token";

export interface AdminPayload {
  id: string;
  email: string;
  name: string;
}

export async function signAdminToken(payload: AdminPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

export async function verifyAdminToken(token: string): Promise<AdminPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      id: payload.id as string,
      email: payload.email as string,
      name: payload.name as string,
    };
  } catch {
    return null;
  }
}

export async function getSessionAdmin(): Promise<AdminPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifyAdminToken(token);
}

/**
 * Helper untuk verifikasi otentikasi di level API Route Handler (Defense in Depth).
 * Mengembalikan objek `NextResponse.json(..., { status: 401 })` jika tidak ada sesi valid,
 * atau `null` jika pengguna terautentikasi.
 */
export async function requireAuth(): Promise<NextResponse | null> {
  const admin = await getSessionAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Akses ditolak. Sesi autentikasi tidak valid atau telah berakhir." },
      { status: 401 }
    );
  }
  return null;
}

export function setAdminCookie(res: NextResponse, token: string): void {
  res.cookies.set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export function removeAdminCookie(res: NextResponse): void {
  res.cookies.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
