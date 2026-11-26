"use client";

import Image from "next/image";
import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, KeyRound } from "lucide-react";

function PinForm() {
  const searchParams = useSearchParams();
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "PIN salah");

      // Kembali ke halaman yang tadi diminta, bukan selalu ke "/".
      const from = searchParams.get("from");
      const safeTarget = from && from.startsWith("/") && !from.startsWith("//") ? from : "/";
      window.location.href = safeTarget;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memeriksa PIN");
      setPin("");
      inputRef.current?.focus();
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-lg overflow-hidden bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] mb-3.5 mx-auto">
            <Image
              src="/ProfilPemira.jpeg"
              alt="Logo Pemira KM ITERA"
              width={64}
              height={64}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-serif">
            Presensi Pemira KM ITERA
          </h1>
          <p className="text-sm text-slate-700 mt-1 font-medium">Panel Panitia</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] rounded-lg p-7"
        >
          <label htmlFor="pin-input" className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-2">
            <KeyRound className="w-4 h-4 text-red-600" />
            PIN Panitia
          </label>
          <input
            ref={inputRef}
            id="pin-input"
            name="pin"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="••••••"
            maxLength={32}
            className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-3 text-center text-2xl tracking-[0.5em] font-mono text-slate-900 focus:outline-none focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow"
          />

          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="mt-4 p-3 rounded-md bg-red-50 border-2 border-slate-900 text-red-900 text-sm flex items-start gap-2 font-bold"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !pin.trim()}
            className="w-full mt-5 bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-4 py-3 transition-all flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              "Masuk"
            )}
          </button>

          <p className="mt-4 text-xs text-center text-slate-500 font-medium">
            PIN cukup dimasukkan sekali per perangkat (berlaku 30 hari).
          </p>
        </form>
      </div>
    </div>
  );
}

export default function PinPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-slate-200 border-t-red-700 rounded-full animate-spin" />
        </div>
      }
    >
      <PinForm />
    </Suspense>
  );
}
