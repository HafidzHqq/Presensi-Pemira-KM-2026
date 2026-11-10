"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock, Mail, Eye, EyeOff, Vote, CheckCircle2, AlertCircle } from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Email atau kata sandi tidak valid");
      }

      // Kembali ke halaman yang tadi meminta login, bukan selalu ke "/".
      const from = searchParams.get("from");
      const safeTarget = from && from.startsWith("/") && !from.startsWith("//") ? from : "/";
      window.location.href = safeTarget;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat masuk");
    } finally {
      setLoading(false);
    }
  };

  const handleUseDemo = () => {
    setEmail("admin@presensi.ac.id");
    setPassword("admin123");
    setError(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl overflow-hidden bg-white/75 backdrop-blur-sm border border-white/70 shadow-lg shadow-stone-900/10 mb-3.5 mx-auto">
            <img
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]">
            Presensi Pemira KM ITERA
          </h1>
          <p className="text-sm text-stone-700 mt-1 font-medium drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]">
            Panel Administrasi Presensi &amp; Rekapitulasi Suara
          </p>
        </div>

        {/* Card */}
        <div className="bg-[rgba(255,250,244,0.72)] backdrop-blur-xl border border-white/70 rounded-3xl p-8 shadow-[0_24px_60px_-24px_rgba(60,10,10,0.5)]">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-stone-900">Masuk sebagai Admin</h2>
            <p className="text-sm text-stone-500 mt-0.5">
              Masukkan kredensial panitia untuk mengelola sesi dan presensi
            </p>
          </div>

          {/* Inline Error Status */}
          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email-input"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Email Admin
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  id="email-input"
                  name="email"
                  type="email"
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@presensi.ac.id"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-white/60 border border-white/70 rounded-xl text-slate-900 text-base md:text-sm font-normal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-red-600/40 focus:border-red-600 focus:bg-white/90 transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password-input"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  id="password-input"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-11 py-2.5 bg-white/60 border border-white/70 rounded-xl text-slate-900 text-base md:text-sm font-normal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-red-600/40 focus:border-red-600 focus:bg-white/90 transition-all"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-red-700 hover:bg-red-800 active:bg-red-900 text-white font-semibold rounded-xl text-sm transition-all shadow-md shadow-red-700/20 disabled:opacity-50 disabled:cursor-not-allowed mt-2 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "Masuk ke Portal"
              )}
            </button>
          </form>

          {/* Quick Demo Fill */}
          <div className="mt-6 pt-5 border-t border-white/60">
            <button
              type="button"
              onClick={handleUseDemo}
              className="w-full py-2 px-3 bg-white/55 hover:bg-white/80 border border-white/70 rounded-xl text-xs font-medium text-stone-700 transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Gunakan Akun Demo (admin@presensi.ac.id / admin123)</span>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-stone-700 font-medium mt-6 drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]">
          Pemira KM ITERA 2026 &bull; Panel Panitia
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-slate-200 border-t-red-700 rounded-full animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
