"use client";

import { useEffect, useState, useRef } from "react";
import {
  Users,
  UserPlus,
  FileSpreadsheet,
  Download,
  Search,
  Edit2,
  Trash2,
  Upload,
  AlertCircle,
  CheckCircle,
  X,
  FileText
} from "lucide-react";
import Papa from "papaparse";
import { useDebounce } from "@/hooks/useDebounce";

interface Student {
  id: string;
  nim: string;
  name: string;
  created_at: string;
  email?: string | null;
  prodi?: string | null;
  fakultas?: string | null;
  jenjang?: string | null;
  status_pemeriksaan?: string | null;
  angkatan?: string | null;
}

const PAGE_SIZE = 100;

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // Tunda query 300ms supaya mengetik tidak memicu satu request HTTP per huruf.
  const debouncedSearch = useDebounce(search, 300);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({ id: "", nim: "", name: "" });
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Import state
  const [importPreview, setImportPreview] = useState<{ nim: string; name: string }[]>([]);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchStudents = async (query = "", targetPage = 1, append = false) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String((targetPage - 1) * PAGE_SIZE),
      });
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/students?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setStudents((prev) => (append ? [...prev, ...(data.data || [])] : data.data || []));
        setTotalStudents(data.total || 0);
        setPage(targetPage);
      }
    } catch {
      setStatusMessage({ type: "error", text: "Gagal memuat data mahasiswa" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents(debouncedSearch);
  }, [debouncedSearch]);

  const loadMore = () => fetchStudents(debouncedSearch, page + 1, true);

  // Handle Create Student
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nim: formData.nim, name: formData.name }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Gagal menambah mahasiswa");

      setStatusMessage({ type: "success", text: `Mahasiswa ${data.data.name} berhasil ditambahkan.` });
      setIsAddModalOpen(false);
      setFormData({ id: "", nim: "", name: "" });
      fetchStudents(search);
    } catch (err: unknown) {
      setStatusMessage({ type: "error", text: err instanceof Error ? err.message : "Terjadi kesalahan" });
    } finally {
      setFormSubmitting(false);
    }
  };

  // Handle Edit Student
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch(`/api/students/${formData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nim: formData.nim, name: formData.name }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Gagal mengupdate mahasiswa");

      setStatusMessage({ type: "success", text: `Data mahasiswa ${data.data.name} berhasil diperbarui.` });
      setIsEditModalOpen(false);
      setFormData({ id: "", nim: "", name: "" });
      fetchStudents(search);
    } catch (err: unknown) {
      setStatusMessage({ type: "error", text: err instanceof Error ? err.message : "Terjadi kesalahan" });
    } finally {
      setFormSubmitting(false);
    }
  };

  // Handle Delete Student
  const handleDelete = async (student: Student) => {
    if (!confirm(`Hapus data mahasiswa ${student.name} (${student.nim})? Data presensi terkait mungkin terhapus.`)) return;

    try {
      const res = await fetch(`/api/students/${student.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus mahasiswa");

      setStatusMessage({ type: "success", text: `Mahasiswa ${student.name} berhasil dihapus.` });
      fetchStudents(search);
    } catch (err: unknown) {
      setStatusMessage({ type: "error", text: err instanceof Error ? err.message : "Gagal menghapus" });
    }
  };

  // Export to CSV
  const handleExportCsv = () => {
    const csvData = students.map((s, index) => ({
      No: index + 1,
      NIM: s.nim,
      Nama: s.name,
      Prodi: s.prodi || "",
      Fakultas: s.fakultas || "",
      Angkatan: s.angkatan || "",
      Status: s.status_pemeriksaan || "",
      "Tanggal Terdaftar": s.created_at,
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Data_Mahasiswa_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle CSV file selection for import
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse<{ nim?: string; NIM?: string; name?: string; nama?: string; Nama?: string }>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsed = results.data
          .map((row) => ({
            nim: (row.nim || row.NIM || "").trim(),
            name: (row.name || row.nama || row.Nama || "").trim(),
          }))
          .filter((item) => item.nim && item.name);

        setImportPreview(parsed);
      },
      error: () => {
        alert("Gagal membaca file CSV. Pastikan format file valid.");
      },
    });
  };

  // Submit Import CSV
  const handleConfirmImport = async () => {
    if (importPreview.length === 0) return;
    setImporting(true);

    try {
      const res = await fetch("/api/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: importPreview }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengimpor data");

      setStatusMessage({ type: "success", text: data.message });
      setIsImportModalOpen(false);
      setImportPreview([]);
      fetchStudents(search);
    } catch (err: unknown) {
      setStatusMessage({ type: "error", text: err instanceof Error ? err.message : "Gagal import" });
    } finally {
      setImporting(false);
    }
  };

  // Download template CSV
  const handleDownloadTemplate = () => {
    const template = "nim,nama\n120180054,Rima Aulia\n121180002,AINA RAHMA DINI";
    const blob = new Blob([template], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_mahasiswa.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md shrink-0 flex items-center justify-center">
                <Users className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight font-serif">
                  Data Master Mahasiswa
                </h1>
                <p className="text-sm text-stone-600 font-medium mt-0.5">
                  Kelola basis data NIM dan Nama mahasiswa untuk keperluan presensi
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setFormData({ id: "", nim: "", name: "" });
                setIsAddModalOpen(true);
              }}
              className="bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-4 py-2 transition-all flex items-center gap-2 cursor-pointer text-sm"
            >
              <UserPlus className="w-4 h-4 stroke-[2.5]" />
              <span>Tambah Mahasiswa</span>
            </button>

            <button
              onClick={() => setIsImportModalOpen(true)}
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-4 py-2 transition-all flex items-center gap-2 cursor-pointer text-sm"
            >
              <Upload className="w-4 h-4 stroke-[2.5]" />
              <span>Import CSV</span>
            </button>

            <button
              onClick={handleExportCsv}
              disabled={students.length === 0}
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-4 py-2 transition-all flex items-center gap-2 cursor-pointer text-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        {/* Status Notification */}
        {statusMessage && (
          <div
            className={`mb-6 p-4 rounded-md flex items-center justify-between border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] ${
              statusMessage.type === "success"
                ? "bg-emerald-100 text-slate-900"
                : "bg-rose-100 text-slate-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {statusMessage.type === "success" ? (
                <CheckCircle className="w-5 h-5 text-emerald-800 shrink-0 stroke-[2.5]" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-800 shrink-0 stroke-[2.5]" />
              )}
              <span className="text-sm font-bold">{statusMessage.text}</span>
            </div>
            <button
              onClick={() => setStatusMessage(null)}
              className="text-slate-900 hover:text-slate-700 p-1 cursor-pointer transition-transform hover:scale-110 active:scale-95"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        )}

        {/* Table & Toolbar Wrapper */}
        <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg overflow-hidden mb-8 flex flex-col">
          {/* Toolbar / Search Header */}
          <div className="p-4 border-b-2 border-slate-900 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari berdasarkan NIM, Nama, Prodi, atau Fakultas..."
                className="w-full bg-white border-2 border-slate-900 rounded-md pl-10 pr-4 py-2 text-base md:text-sm font-normal text-slate-900 placeholder:text-stone-400 focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] transition-shadow"
              />
            </div>
            <div className="text-xs font-bold text-slate-900 bg-stone-100 border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] rounded-md px-3 py-1.5">
              Menampilkan <span className="text-red-900 font-mono">{students.length}</span> dari{" "}
              <span className="text-red-900 font-mono">{totalStudents}</span> mahasiswa terdaftar
            </div>
          </div>

          {/* Table Content */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b-2 border-slate-900 text-xs font-bold uppercase text-slate-700 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5 w-16 text-center">No</th>
                  <th className="px-6 py-3.5">NIM Mahasiswa</th>
                  <th className="px-6 py-3.5">Nama Lengkap</th>
                  <th className="px-6 py-3.5">Program Studi</th>
                  <th className="px-6 py-3.5">Fakultas</th>
                  <th className="px-6 py-3.5">Angkatan</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Terdaftar Sejak</th>
                  <th className="px-6 py-3.5 text-right w-28">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-slate-500 font-semibold">
                      <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      Memuat data mahasiswa...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-slate-600">
                      <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                      <p className="font-bold text-slate-900">Tidak ada data mahasiswa</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {search ? "Tidak ditemukan mahasiswa dengan kata kunci tersebut." : "Silakan tambah mahasiswa baru atau import dari file CSV."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  students.map((student, idx) => (
                    <tr key={student.id} className="border-b border-slate-300 hover:bg-stone-50 transition-colors">
                      <td className="px-6 py-4 text-xs font-mono font-medium text-slate-500 text-center">{idx + 1}</td>
                      <td className="px-6 py-4 font-mono tabular-nums text-sm font-bold text-red-900">
                        {student.nim}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900 text-sm">
                        {student.name}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-700">
                        {student.prodi || "-"}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {student.fakultas || "-"}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {student.angkatan || "-"}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {student.status_pemeriksaan || "-"}
                      </td>
                      <td className="px-6 py-4 font-mono tabular-nums text-xs text-slate-600">
                        {student.created_at ? student.created_at.slice(0, 16) : "-"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setFormData({ id: student.id, nim: student.nim, name: student.name });
                              setIsEditModalOpen(true);
                            }}
                            title="Edit Mahasiswa"
                            className="p-1.5 bg-white border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] text-slate-700 hover:bg-amber-100 rounded-md transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(student)}
                            title="Hapus Mahasiswa"
                            className="p-1.5 bg-white border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] text-red-600 hover:bg-red-50 rounded-md transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {students.length < totalStudents && (
          <div className="flex justify-center mb-8">
            <button
              onClick={loadMore}
              disabled={loading}
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[5px_5px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-6 py-2.5 text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none cursor-pointer"
            >
              {loading ? "Memuat..." : `Muat lebih banyak (${totalStudents - students.length} lagi)`}
            </button>
          </div>
        )}
      </main>

      {/* MODAL: Tambah Mahasiswa */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 animate-in fade-in duration-150">
          <div className="bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] rounded-lg w-full max-w-md overflow-hidden p-6">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-900 font-serif">Tambah Mahasiswa Baru</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="flex items-center justify-center w-8 h-8 bg-white border-2 border-slate-900 hover:bg-red-500 hover:text-white rounded-md transition-colors shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer"
                title="Tutup modal"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">
                  Nomor Induk Mahasiswa (NIM)
                </label>
                <input
                  type="text"
                  value={formData.nim}
                  onChange={(e) => setFormData({ ...formData, nim: e.target.value })}
                  placeholder="Contoh: 120180054"
                  required
                  className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow font-mono tabular-nums tracking-wide"
                />
                <p className="text-xs text-slate-500 mt-1">NIM harus unik untuk setiap mahasiswa.</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">
                  Nama Lengkap Mahasiswa
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Fikri Firmansyah"
                  required
                  className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow"
                />
              </div>

              <div className="flex justify-end gap-4 mt-8">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-2 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {formSubmitting ? "Menyimpan..." : "Simpan Mahasiswa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Mahasiswa */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 animate-in fade-in duration-150">
          <div className="bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] rounded-lg w-full max-w-md overflow-hidden p-6">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-900 font-serif">Edit Data Mahasiswa</h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="flex items-center justify-center w-8 h-8 bg-white border-2 border-slate-900 hover:bg-red-500 hover:text-white rounded-md transition-colors shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer"
                title="Tutup modal"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">
                  Nomor Induk Mahasiswa (NIM)
                </label>
                <input
                  type="text"
                  value={formData.nim}
                  onChange={(e) => setFormData({ ...formData, nim: e.target.value })}
                  required
                  className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow font-mono tabular-nums tracking-wide"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">
                  Nama Lengkap Mahasiswa
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow"
                />
              </div>

              <div className="flex justify-end gap-4 mt-8">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-2 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {formSubmitting ? "Menyimpan..." : "Perbarui Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Import CSV */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 animate-in fade-in duration-150">
          <div className="bg-white rounded-lg max-w-xl w-full p-6 border-2 border-slate-900 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 font-serif">Import Mahasiswa dari CSV</h3>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportPreview([]);
                }}
                className="text-slate-500 hover:text-slate-900 p-1 cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 bg-stone-50 border-2 border-slate-900 rounded-md text-xs text-slate-900 flex items-start justify-between gap-3 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
                <div>
                  <p className="font-bold mb-1">Format File CSV yang didukung:</p>
                  <p className="text-slate-700">
                    Header kolom: <code className="bg-stone-200 border border-slate-400 px-1 py-0.5 rounded font-mono">nim,nama</code> (atau <code className="bg-stone-200 border border-slate-400 px-1 py-0.5 rounded font-mono">NIM,Nama</code>).
                  </p>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md text-slate-900 font-bold hover:bg-stone-100 transition-all cursor-pointer text-xs"
                >
                  <FileText className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Download Template</span>
                </button>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-900 hover:border-red-600 rounded-lg p-6 text-center cursor-pointer transition-colors bg-stone-50 hover:bg-stone-100"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".csv"
                  className="hidden"
                />
                <Upload className="w-8 h-8 text-slate-500 mx-auto mb-2 stroke-[2]" />
                <p className="text-sm font-bold text-slate-900">
                  Klik untuk memilih file CSV
                </p>
                <p className="text-xs text-slate-500 mt-1">Mendukung ekstensi .csv (maksimal 5MB)</p>
              </div>

              {/* Preview Rows */}
              {importPreview.length > 0 && (
                <div className="border-2 border-slate-900 rounded-md p-3 bg-stone-50 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 mb-2">
                    <span>Pratinjau Data: {importPreview.length} mahasiswa terdeteksi</span>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 text-xs font-mono">
                    {importPreview.slice(0, 10).map((row, i) => (
                      <div key={i} className="flex justify-between py-1.5 px-2.5 bg-white rounded border border-slate-300">
                        <span className="text-red-900 font-bold">{row.nim}</span>
                        <span className="text-slate-900 font-sans font-medium">{row.name}</span>
                      </div>
                    ))}
                    {importPreview.length > 10 && (
                      <div className="text-center text-[11px] text-slate-500 font-sans py-1">
                        ...dan {importPreview.length - 10} data lainnya
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsImportModalOpen(false);
                    setImportPreview([]);
                  }}
                  className="px-4 py-2 bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={importPreview.length === 0 || importing}
                  className="px-4 py-2 bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  {importing ? "Mengimpor Data..." : `Proses Import (${importPreview.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
