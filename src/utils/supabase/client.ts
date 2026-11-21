import { createBrowserClient } from "@supabase/ssr";

/** Supabase client untuk komponen yang berjalan di browser. */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
