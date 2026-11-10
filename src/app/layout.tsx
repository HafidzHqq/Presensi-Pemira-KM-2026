import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4, IBM_Plex_Mono } from "next/font/google";
import Navbar from "@/components/layout/Navbar";
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-source-serif",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Presensi Pemira KM ITERA",
  description: "Sistem Presensi & Rekapitulasi Suara Pemira KM ITERA 2026",
  icons: {
    icon: "/ProfilPemira.jpeg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${sourceSans.variable} ${sourceSerif.variable} ${plexMono.variable}`}
    >
      <body className="bg-stone-50 font-sans antialiased text-slate-900 text-base leading-6 min-h-screen">
        <div className="fixed inset-0 -z-10 bg-[url('/bg-pemira.jpeg')] bg-cover bg-center opacity-20 pointer-events-none"></div>
        <Navbar />
        <div className="pt-16">
          {children}
        </div>
      </body>
    </html>
  );
}
