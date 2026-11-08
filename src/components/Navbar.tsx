"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, Tv, LogOut, Radio, ExternalLink } from "lucide-react";

interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.admin) {
          setAdmin(data.admin);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    if (!confirm("Apakah Anda yakin ingin keluar dari sistem?")) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-600/20 group-hover:scale-105 transition-transform">
                <span className="font-black text-sm tracking-tighter">KM</span>
              </div>
              <div>
                <span className="font-bold text-slate-900 text-sm sm:text-base leading-none block">
                  Presensi Pemira KM ITERA
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  Sistem Presensi &amp; Rekapitulasi Suara
                </span>
              </div>
            </Link>

            {/* Navigation 2 Pages */}
            <nav className="hidden sm:flex items-center gap-1.5 ml-2">
              <Link
                href="/"
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  pathname === "/"
                    ? "bg-indigo-50 text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>

              <Link
                href="/monitor"
                target="_blank"
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  pathname === "/monitor"
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                <Tv className="w-4 h-4 text-emerald-600" />
                <span>Layar Monitor</span>
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
              </Link>
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            {/* Quick button to open monitor in new tab */}
            <Link
              href="/monitor"
              target="_blank"
              className="hidden md:inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs hover:shadow transition-all"
            >
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Tayangkan ke Monitor</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </Link>

            {/* User profile & logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="hidden sm:block text-right">
                <div className="text-xs font-bold text-slate-800 leading-tight">
                  {admin?.name || "Panitia Pemira"}
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {admin?.email || "admin@presensi.ac.id"}
                </div>
              </div>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                title="Keluar dari sistem"
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="sm:hidden flex items-center gap-2 pb-3 pt-1 border-t border-slate-100">
          <Link
            href="/"
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold ${
              pathname === "/"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/monitor"
            target="_blank"
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700"
          >
            <Tv className="w-4 h-4" />
            <span>Layar Monitor</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
