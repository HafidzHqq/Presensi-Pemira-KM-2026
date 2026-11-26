/**
 * Kunci tanda tangan token panitia. Aman dipakai di middleware (edge) maupun
 * route handler: hanya memakai TextEncoder.
 *
 * Kunci = JWT_SECRET + ADMIN_PIN, sehingga MENGGANTI PIN otomatis membatalkan
 * semua token lama (semua perangkat harus memasukkan PIN baru).
 */
export const COOKIE_NAME = "presensi_admin_token";

/** Lama perangkat tetap masuk setelah memasukkan PIN. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 hari

export function getAdminPin(): string | null {
  const pin = process.env.ADMIN_PIN?.trim();
  return pin ? pin : null;
}

export function getJwtKey(): Uint8Array | null {
  const pin = getAdminPin();
  const secret = process.env.JWT_SECRET?.trim();
  if (!pin || !secret) return null;
  return new TextEncoder().encode(`${secret}::${pin}`);
}
