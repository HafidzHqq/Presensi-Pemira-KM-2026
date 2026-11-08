"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Tv,
  LogOut,
  Radio,
  ExternalLink,
  Users,
  Menu,
  X,
  Vote
} from "lucide-react";
import { AdminUser } from "@/types";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Self-hide on login and projector monitor pages
  const isLoginPage = pathname === "/login";
  const isMonitorPage = pathname.startsWith("/monitor");

  useEffect(() => {
    // Only fetch auth if on authenticated pages
    if (isLoginPage || isMonitorPage) return;

    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data: { authenticated?: boolean; admin?: AdminUser }) => {
        if (data.authenticated && data.admin) {
          setAdmin(data.admin);
        }
      })
      .catch(() => {});
  }, [isLoginPage, isMonitorPage]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  if (isLoginPage || isMonitorPage) {
    return null;
  }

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

  const navLinks = [
    {
      href: "/",
      label: "Dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
      active: pathname === "/",
    },
    {
      href: "/students",
      label: "Data Mahasiswa",
      icon: <Users className="w-4 h-4" />,
      active: pathname.startsWith("/students"),
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-white border border-slate-200/90 shadow-xs group-hover:scale-105 transition-transform shrink-0 flex items-center justify-center">
                <img
                  src="/ProfilPemira.jpeg"
                  alt="Logo Pemira KM ITERA"
                  className="w-full h-full object-cover"
                />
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

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1.5 ml-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                    link.active
                      ? "bg-red-50 text-red-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                  }`}
                >
                  {link.icon}
                  <span>{link.label}</span>
                </Link>
              ))}

              <Link
                href="/monitor"
                target="_blank"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 transition-all"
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
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick button to open projector monitor */}
            <Link
              href="/monitor"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs transition-colors active:scale-95"
            >
              <Radio className="w-3.5 h-3.5 text-red-700 animate-pulse" />
              <span>Tayangkan ke Monitor</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </Link>

            {/* User profile & logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="hidden sm:block text-right">
                <div className="text-xs font-bold text-slate-900 leading-tight">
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
                className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
              </button>

              {/* Mobile menu hamburger button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                title="Buka menu navigasi"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-slate-100 flex flex-col gap-1.5 animate-in slide-in-from-top-2 duration-150">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  link.active
                    ? "bg-red-50 text-red-700 font-bold"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {link.icon}
                <span>{link.label}</span>
              </Link>
            ))}

            <Link
              href="/monitor"
              target="_blank"
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <Tv className="w-4 h-4 text-emerald-600" />
                <span>Layar Monitor</span>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400" />
            </Link>

            {admin && (
              <div className="mt-2 pt-2 border-t border-slate-100 px-3.5 py-2 text-xs text-slate-500 flex justify-between items-center">
                <span>Login sebagai: <strong>{admin.name}</strong></span>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
