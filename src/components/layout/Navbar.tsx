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
import { getSelectedSessionId, subscribeSelectedSession } from "@/lib/selected-session";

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

  // Link monitor membawa sesi yang sedang dipilih di dasbor.
  const [selectedSessionId, setSelectedSessionIdState] = useState("");
  useEffect(() => {
    if (isLoginPage || isMonitorPage) return;
    setSelectedSessionIdState(getSelectedSessionId());
    return subscribeSelectedSession(setSelectedSessionIdState);
  }, [isLoginPage, isMonitorPage]);
  const monitorHref = selectedSessionId
    ? `/monitor?sessionId=${encodeURIComponent(selectedSessionId)}`
    : "/monitor";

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
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b-2 border-slate-900 w-full h-16 px-6 flex items-center justify-between print:hidden">
      {/* Brand / Logo */}
      <div className="flex items-center gap-3">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-lg overflow-hidden bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] shrink-0 flex items-center justify-center">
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
      <div className="hidden md:flex items-center gap-3 h-full">
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={
              link.active
                ? "bg-amber-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] px-4 py-1.5 font-bold flex items-center gap-2 text-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none"
                : "text-slate-700 hover:text-slate-900 hover:bg-stone-100 font-semibold px-4 py-1.5 border-2 border-transparent flex items-center gap-2 text-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:border-slate-900 active:translate-y-1 active:translate-x-1 active:shadow-none"
            }
          >
            {link.icon}
            <span>{link.label}</span>
          </Link>
        ))}
      </div>

      {/* Profil Kanan & Kontrol Aksi */}
      <div className="flex items-center gap-6">
        {/* Tombol Tayangkan ke Monitor */}
        <Link
          href={monitorHref}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden lg:flex items-center gap-2 bg-white border-2 border-slate-900 text-slate-900 hover:bg-stone-100 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] px-3.5 py-1.5 transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none text-sm font-semibold rounded-md"
        >
          <Monitor size={18} strokeWidth={2} className="text-amber-500" />
          <span>Tayangkan ke Monitor</span>
          <ExternalLink size={18} strokeWidth={2} className="text-slate-500" />
        </Link>

        {/* Profil Pengguna */}
        <div className="hidden sm:flex flex-col items-end justify-center">
          <div className="text-sm font-bold text-slate-900 leading-tight">
            {admin?.name || "Panitia Pemira"}
          </div>
          <div className="text-xs font-medium text-slate-500 leading-tight mt-0.5">
            {admin?.email || "admin@presensi.ac.id"}
          </div>
        </div>

        {/* Tombol Logout */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title="Keluar dari sistem"
          className="flex items-center justify-center w-10 h-10 bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md transition-all shrink-0 cursor-pointer disabled:opacity-50"
          aria-label="Keluar dari sistem"
        >
          <LogOut size={18} strokeWidth={2} className="text-slate-700 hover:text-red-600" />
        </button>

        {/* Mobile menu hamburger button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-slate-900 hover:bg-stone-100 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none cursor-pointer"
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

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-16 left-0 right-0 bg-white border-b-2 border-slate-900 shadow-[0_4px_0_0_rgba(15,23,42,1)] p-4 flex flex-col gap-2">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                link.active
                  ? "bg-amber-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] px-4 py-1.5 font-bold flex items-center justify-between text-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none"
                  : "text-slate-700 hover:text-slate-900 hover:bg-stone-100 font-semibold px-4 py-1.5 border-2 border-transparent flex items-center gap-2 text-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:border-slate-900 active:translate-y-1 active:translate-x-1 active:shadow-none"
              }
            >
              <div className="flex items-center gap-2">
                {link.icon}
                <span>{link.label}</span>
              </div>
            </Link>
          ))}

          <Link
            href={monitorHref}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white border-2 border-slate-900 text-slate-900 hover:bg-stone-100 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] px-3.5 py-2 flex items-center justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none text-sm font-semibold mt-1 rounded-md"
          >
            <div className="flex items-center gap-2">
              <Monitor size={18} strokeWidth={2} className="text-amber-500" />
              <span>Tayangkan ke Monitor</span>
            </div>
            <ExternalLink size={18} strokeWidth={2} className="text-slate-500" />
          </Link>

          {admin && (
            <div className="mt-2 pt-2 border-t-2 border-slate-200 px-2 text-xs font-medium text-slate-700 flex justify-between items-center">
              <span>Login: {admin.name}</span>
              <span className="text-[10px] text-slate-500 font-mono">{admin.email}</span>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
