import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAME, SESSION_MAX_AGE_SECONDS, getJwtKey } from "./auth-key";

export { COOKIE_NAME };

export interface AdminPayload {
  id: string;
  email: string;
  name: string;
}

/** Identitas tunggal untuk semua perangkat yang masuk dengan PIN panitia. */
export const PANITIA: AdminPayload = {
  id: "panitia",
  email: "",
  name: "Panitia Pemira",
};

export async function signAdminToken(payload: AdminPayload = PANITIA): Promise<string> {
  const key = getJwtKey();
  if (!key) throw new Error("ADMIN_PIN atau JWT_SECRET belum diatur di .env");
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(key);
}

export async function verifyAdminToken(token: string): Promise<AdminPayload | null> {
  const key = getJwtKey();
  if (!key) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    return {
      id: payload.id as string,
      email: (payload.email as string) || "",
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
      { error: "Akses ditolak. Masukkan PIN panitia terlebih dahulu." },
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
    maxAge: SESSION_MAX_AGE_SECONDS,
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
