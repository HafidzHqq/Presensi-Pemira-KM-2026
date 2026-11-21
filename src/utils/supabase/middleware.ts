import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Menyegarkan sesi Supabase Auth (bila dipakai) dan mengembalikan response
 * yang membawa cookie hasil refresh.
 *
 * Aplikasi ini memakai autentikasi admin sendiri (JWT + bcrypt), jadi fungsi
 * ini hanya melakukan kerja saat cookie Supabase Auth benar-benar ada —
 * permintaan biasa langsung dikembalikan tanpa menyentuh jaringan.
 */
export async function updateSupabaseSession(request: NextRequest) {
  let cookiesToSet: { name: string; value: string; options?: CookieOptions }[] = [];

  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some((cookie) => /^sb-.*-auth-token(\.\d+)?$/.test(cookie.name));

  if (!hasSupabaseAuthCookie) {
    return { cookiesToSet, user: null as null };
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(updatedCookies) {
          cookiesToSet = updatedCookies;
          updatedCookies.forEach(({ name, value }) => request.cookies.set(name, value));
        },
      },
    }
  );

  // Jangan menulis kode apa pun di antara createServerClient dan getUser()
  // bila memakai Supabase Auth — token dapat ter-refresh dan hilang.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { cookiesToSet, user };
}
