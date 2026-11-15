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
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-lg overflow-hidden bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] mb-3.5 mx-auto">
            <img
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Presensi Pemira KM ITERA
          </h1>
          <p className="text-sm text-slate-700 mt-1 font-medium">
            Panel Administrasi Presensi &amp; Rekapitulasi Suara
          </p>
        </div>

        {/* Card */}
        <div className="bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] rounded-lg w-full max-w-md p-8 relative z-10">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">Masuk sebagai Admin</h2>
            <p className="text-sm text-slate-600 mt-0.5 font-medium">
              Masukkan kredensial panitia untuk mengelola sesi dan presensi
            </p>
          </div>

          {/* Inline Error Status */}
          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 p-3.5 rounded-md bg-red-50 border-2 border-slate-900 text-red-900 text-xs sm:text-sm flex items-start gap-2.5 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] font-bold"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email-input"
                className="block text-sm font-bold text-slate-900 mb-1.5"
              >
                Email Admin
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                  className="w-full bg-white border-2 border-slate-900 rounded-md pl-10 pr-4 py-3 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password-input"
                className="block text-sm font-bold text-slate-900 mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password-input"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-white border-2 border-slate-900 rounded-md pl-10 pr-11 py-3 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-4 py-3.5 transition-all text-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "Masuk ke Portal"
              )}
            </button>
          </form>

          {/* Quick Demo Fill */}
          <div className="mt-6 pt-5 border-t-2 border-slate-900">
            <button
              type="button"
              onClick={handleUseDemo}
              className="w-full flex items-center justify-center gap-2 bg-stone-100 border-2 border-slate-900 text-slate-700 font-bold px-4 py-2 rounded-md text-sm hover:bg-stone-200 transition-all cursor-pointer shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Gunakan Akun Demo (admin@presensi.ac.id / admin123)</span>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-800 font-bold mt-6">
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
