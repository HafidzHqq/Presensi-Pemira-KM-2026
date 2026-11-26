import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminPin } from "@/lib/auth-key";
import { signAdminToken, setAdminCookie, PANITIA } from "@/lib/auth";

/**
 * Batas tebakan PIN: per alamat IP dan secara global, dalam jendela 5 menit.
 * Disimpan di memori proses (cukup untuk satu server panitia).
 */
const WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_GLOBAL = 30;

const failsByIp = new Map<string, number[]>();
let globalFails: number[] = [];

function recent(times: number[], now: number): number[] {
  return times.filter((t) => now - t < WINDOW_MS);
}

function pruneStaleIps(now: number): void {
  if (failsByIp.size < 256) return;
  for (const [key, times] of failsByIp.entries()) {
    const active = recent(times, now);
    if (active.length === 0) {
      failsByIp.delete(key);
    } else {
      failsByIp.set(key, active);
    }
  }
}

function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || request.headers.get("x-real-ip") || "local").trim();
}

function sameSecret(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export async function POST(request: Request) {
  const expected = getAdminPin();
  if (!expected || !process.env.JWT_SECRET) {
    return NextResponse.json(
      { error: "PIN panitia belum diatur di server (ADMIN_PIN / JWT_SECRET di .env)." },
      { status: 500 }
    );
  }

  const now = Date.now();
  pruneStaleIps(now);
  const ip = clientIp(request);
  const ipFails = recent(failsByIp.get(ip) ?? [], now);
  if (ipFails.length === 0) failsByIp.delete(ip);
  globalFails = recent(globalFails, now);

  if (ipFails.length >= MAX_FAILS_PER_IP || globalFails.length >= MAX_FAILS_GLOBAL) {
    const oldest = Math.min(...(ipFails.length >= MAX_FAILS_PER_IP ? ipFails : globalFails));
    const waitMin = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 60000));
    return NextResponse.json(
      { error: `Terlalu banyak percobaan PIN salah. Coba lagi dalam ${waitMin} menit.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const pin = typeof body?.pin === "string" ? body.pin.trim() : "";

  if (!pin || !sameSecret(pin, expected)) {
    ipFails.push(now);
    failsByIp.set(ip, ipFails);
    globalFails.push(now);
    const left = MAX_FAILS_PER_IP - ipFails.length;
    return NextResponse.json(
      {
        error:
          left > 0
            ? `PIN salah. Sisa ${left} percobaan.`
            : "PIN salah. Terlalu banyak percobaan, coba lagi dalam 5 menit.",
      },
      { status: 401 }
    );
  }

  failsByIp.delete(ip);
  const token = await signAdminToken(PANITIA);
  const response = NextResponse.json({ success: true, admin: PANITIA });
  setAdminCookie(response, token);
  return response;
}
