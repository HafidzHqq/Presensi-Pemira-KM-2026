import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client untuk Server Component, Server Action, dan Route Handler.
 *
 * `cookies()` di Next.js 15 bersifat async, jadi selalu panggil dengan
 * `await cookies()` lalu serahkan hasilnya ke fungsi ini.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // `setAll` dipanggil dari Server Component. Aman diabaikan bila
            // tidak ada middleware yang menyegarkan sesi pengguna.
          }
        },
      },
    }
  );
}
