"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Monitor,
  ExternalLink,
  LogOut,
  Menu,
  X,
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
      icon: <LayoutDashboard size={18} strokeWidth={2} />,
      active: pathname === "/",
    },
    {
      href: "/students",
      label: "Data Mahasiswa",
      icon: <Users size={18} strokeWidth={2} />,
      active: pathname.startsWith("/students"),
    },
  ];

  return (
    <header className="bg-white/45 backdrop-blur-xl border-b border-white/50 shadow-sm h-16 px-6 sticky top-0 z-50 print:hidden relative">
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white/80 backdrop-blur-sm border border-white/70 shadow-sm group-hover:shadow-md transition-shadow shrink-0 flex items-center justify-center">
              <Image
                src="/ProfilPemira.jpeg"
                alt="Logo Pemira KM ITERA"
                width={40}
                height={40}
                className="w-full h-full object-cover"
                priority
              />
            </div>
            <div>
              <span className="font-serif font-bold text-stone-900 text-sm sm:text-base leading-none block">
                Presensi Pemira KM ITERA
              </span>
              <span className="text-[11px] text-stone-500 font-medium block mt-1">
                Sistem Presensi &amp; Rekapitulasi Suara
              </span>
            </div>
          </Link>
        </div>

        {/* Navigasi Tengah */}
        <nav className="hidden md:flex items-center gap-2 h-full">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                link.active
                  ? "text-red-900 font-semibold flex items-center gap-2 px-3 py-2 text-sm relative"
                  : "text-stone-600 hover:text-stone-900 transition-colors flex items-center gap-2 px-3 py-2 text-sm font-medium"
              }
            >
              {link.icon}
              <span>{link.label}</span>
              {link.active && (
                <span className="bg-amber-500 w-1.5 h-1.5 rounded-full" />
              )}
            </Link>
          ))}
        </nav>

        {/* Profil Kanan & Kontrol Aksi */}
        <div className="flex items-center gap-3">
          {/* Tombol Tayangkan ke Monitor */}
          <Link
            href="/monitor"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:flex items-center gap-2 bg-white/60 backdrop-blur-sm border border-white/70 text-stone-700 hover:text-stone-900 hover:bg-white/85 shadow-sm hover:shadow-md px-3.5 py-2 transition-all rounded-xl text-sm font-medium"
          >
            <Monitor size={18} strokeWidth={2} className="text-amber-500" />
            <span>Tayangkan ke Monitor</span>
            <ExternalLink size={18} strokeWidth={2} className="text-stone-400" />
          </Link>

          {/* Profil Pengguna */}
          <div className="hidden sm:block text-right pr-1">
            <div className="text-xs font-semibold text-stone-900 leading-tight">
              {admin?.name || "Panitia Pemira"}
            </div>
            <div className="text-[10px] text-stone-500">
              {admin?.email || "admin@presensi.ac.id"}
            </div>
          </div>

          {/* Tombol Logout */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Keluar dari sistem"
            className="p-2 text-stone-500 hover:text-red-900 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Keluar dari sistem"
          >
            <LogOut size={18} strokeWidth={2} />
          </button>

          {/* Mobile menu hamburger button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
            title="Buka menu navigasi"
            aria-label="Buka menu navigasi"
          >
            {mobileMenuOpen ? (
              <X size={18} strokeWidth={2} />
            ) : (
              <Menu size={18} strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-16 left-0 right-0 bg-white shadow-md p-4 flex flex-col gap-2">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                link.active
                  ? "text-red-900 font-bold bg-stone-50 px-3 py-2 flex items-center justify-between text-sm rounded-xl"
                  : "text-stone-500 hover:text-stone-900 hover:bg-stone-50 font-medium px-3 py-2 flex items-center gap-2 transition-colors text-sm rounded-xl"
              }
            >
              <div className="flex items-center gap-2">
                {link.icon}
                <span>{link.label}</span>
              </div>
              {link.active && (
                <span className="bg-amber-500 w-1.5 h-1.5 rounded-full" />
              )}
            </Link>
          ))}

          <Link
            href="/monitor"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-stone-700 hover:text-stone-900 shadow-sm hover:shadow-md px-3.5 py-2 flex items-center justify-between transition-all rounded-xl text-sm font-medium mt-1"
          >
            <div className="flex items-center gap-2">
              <Monitor size={18} strokeWidth={2} className="text-amber-500" />
              <span>Tayangkan ke Monitor</span>
            </div>
            <ExternalLink size={18} strokeWidth={2} className="text-stone-400" />
          </Link>

          {admin && (
            <div className="mt-2 pt-2 border-t border-stone-100 px-2 text-xs font-medium text-stone-600 flex justify-between items-center">
              <span>Login: {admin.name}</span>
              <span className="text-[10px] text-stone-400 font-mono">{admin.email}</span>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
