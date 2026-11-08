import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
      <h2 className="text-2xl font-bold text-slate-800 mb-2">Halaman Tidak Ditemukan</h2>
      <p className="text-sm text-slate-500 mb-6">Halaman yang Anda tuju tidak tersedia atau telah dipindahkan.</p>
      <Link
        href="/"
        className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold transition-colors"
      >
        Kembali ke Dashboard
      </Link>
    </div>
  );
}
