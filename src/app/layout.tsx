import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Presensi Mahasiswa - Scan KTM",
  description: "Aplikasi Presensi Mahasiswa Berbasis Pindai Kartu Tanda Mahasiswa (KTM)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
