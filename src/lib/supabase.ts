import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client sisi server (API route / Server Component).
 *
 * Aplikasi ini memakai autentikasi admin sendiri (JWT + bcrypt pada
 * `src/lib/auth.ts`), bukan Supabase Auth. Karena itu client di sini tidak
 * menyimpan sesi (`persistSession: false`) dan hanya memakai publishable key.
 *
 * PENTING — publishable key memang publik, jadi RLS tidak boleh `using (true)`.
 * Setiap query server menyertakan header rahasia `X-App-Data-Secret` yang
 * diverifikasi policy RLS. Request langsung dari browser tanpa header ditolak.
 * Jalankan `npm run db:secret` sekali untuk mengisi APP_DATA_SECRET di .env.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const APP_DATA_SECRET = process.env.APP_DATA_SECRET;

/** Lempar error yang jelas bila variabel lingkungan belum diisi. */
export function assertSupabaseConfig(): { url: string; key: string; secret: string } {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      "Konfigurasi Supabase belum lengkap. Isi NEXT_PUBLIC_SUPABASE_URL dan " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di file .env."
    );
  }
  if (!APP_DATA_SECRET) {
    throw new Error(
      "APP_DATA_SECRET belum diisi. Jalankan `npm run db:migrate` lalu `npm run db:secret`."
    );
  }
  return { url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY, secret: APP_DATA_SECRET };
}

/**
 * Route handler Next.js 15 tidak meng-cache fetch secara default, tetapi
 * Supabase-js memakai `fetch` global — kita matikan cache secara eksplisit
 * supaya data presensi tidak pernah basi.
 */
const noStoreFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store" });

let clientInstance: SupabaseClient | null = null;

export function getSupabaseServerClient(): SupabaseClient {
  if (clientInstance) return clientInstance;

  const { url, key, secret } = assertSupabaseConfig();
  clientInstance = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: noStoreFetch,
      headers: {
        "X-Client-Info": "presensi-pemira-itera/server",
        "X-App-Data-Secret": secret,
      },
    },
  });

  return clientInstance;
}
