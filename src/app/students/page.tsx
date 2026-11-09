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
  QrCode,
  Upload,
  AlertCircle,
  CheckCircle,
  X,
  Printer,
  FileText
} from "lucide-react";
import Papa from "papaparse";
import QRCode from "qrcode";

interface Student {
  id: string;
  nim: string;
  name: string;
  created_at: string;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isPrintAllCardsOpen, setIsPrintAllCardsOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({ id: "", nim: "", name: "" });
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Active QR preview
  const [selectedStudentForQr, setSelectedStudentForQr] = useState<Student | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // Import state
  const [importPreview, setImportPreview] = useState<{ nim: string; name: string }[]>([]);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchStudents = async (query = "") => {
    try {
      setLoading(true);
      const url = query ? `/api/students?q=${encodeURIComponent(query)}` : "/api/students";
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setStudents(data.data);
      }
    } catch {
      setStatusMessage({ type: "error", text: "Gagal memuat data mahasiswa" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents(search);
  }, [search]);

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

  // Open QR modal
  const handleOpenQr = async (student: Student) => {
    setSelectedStudentForQr(student);
    try {
      const url = await QRCode.toDataURL(student.nim, {
        width: 320,
        margin: 2,
        color: { dark: "#0f172a", light: "#ffffff" },
      });
      setQrDataUrl(url);
      setIsQrModalOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  // Export to CSV
  const handleExportCsv = () => {
    const csvData = students.map((s, index) => ({
      No: index + 1,
      NIM: s.nim,
      Nama: s.name,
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
    const template = "nim,nama\n220101016,Fikri Firmansyah\n220101017,Halimah Tusadiah\n220101018,Irfan Bachdim";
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
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-red-100 text-red-700 rounded-xl">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
                  Data Master Mahasiswa
                </h1>
                <p className="text-sm text-stone-500">
                  Kelola basis data NIM dan Nama mahasiswa untuk keperluan presensi
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setFormData({ id: "", nim: "", name: "" });
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-red-700 hover:bg-red-800 active:bg-red-900 text-white text-sm font-medium rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah Mahasiswa</span>
            </button>

            <button
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl shadow-sm transition-colors"
            >
              <Upload className="w-4 h-4 text-emerald-600" />
              <span>Import CSV</span>
            </button>

            <button
              onClick={handleExportCsv}
              disabled={students.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl shadow-sm transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-blue-600" />
              <span>Ekspor CSV</span>
            </button>

            <button
              onClick={() => setIsPrintAllCardsOpen(true)}
              disabled={students.length === 0}
              title="Tampilkan Kartu Barcode/QR untuk simulasi presensi"
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-sm font-medium rounded-xl shadow-sm transition-colors"
            >
              <QrCode className="w-4 h-4 text-amber-600" />
              <span>Simulasi Kartu Mahasiswa</span>
            </button>
          </div>
        </div>

        {/* Status Notification */}
        {statusMessage && (
          <div
            className={`mb-6 p-4 rounded-xl flex items-center justify-between border ${
              statusMessage.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {statusMessage.type === "success" ? (
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span className="text-sm font-medium">{statusMessage.text}</span>
            </div>
            <button
              onClick={() => setStatusMessage(null)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari berdasarkan NIM atau Nama..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base md:text-sm font-normal focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
            />
          </div>
          <div className="text-xs text-slate-500 font-medium">
            Menampilkan <span className="font-semibold text-slate-800">{students.length}</span> mahasiswa terdaftar
          </div>
        </div>

        {/* Table Content */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-stone-500 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5 w-16">No</th>
                  <th className="px-6 py-3.5">NIM Mahasiswa</th>
                  <th className="px-6 py-3.5">Nama Lengkap</th>
                  <th className="px-6 py-3.5">Terdaftar Sejak</th>
                  <th className="px-6 py-3.5 text-center w-36">Kartu / QR</th>
                  <th className="px-6 py-3.5 text-right w-28">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                      <div className="w-6 h-6 border-2 border-red-700 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      Memuat data mahasiswa...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p className="font-medium text-slate-700">Tidak ada data mahasiswa</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {search ? "Tidak ditemukan mahasiswa dengan kata kunci tersebut." : "Silakan tambah mahasiswa baru atau import dari file CSV."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  students.map((student, idx) => (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 text-xs font-medium text-slate-400">{idx + 1}</td>
                      <td className="px-6 py-4 font-mono tabular-nums text-sm font-semibold text-red-900">
                        {student.nim}
                      </td>
                      <td className="px-6 py-4 font-medium text-stone-900 text-sm">
                        {student.name}
                      </td>
                      <td className="px-6 py-4 font-mono tabular-nums text-xs text-stone-500">
                        {student.created_at ? student.created_at.slice(0, 16) : "-"}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleOpenQr(student)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-medium transition-colors cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Lihat QR</span>
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setFormData({ id: student.id, nim: student.nim, name: student.name });
                              setIsEditModalOpen(true);
                            }}
                            title="Edit Mahasiswa"
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(student)}
                            title="Hapus Mahasiswa"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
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
      </main>

      {/* MODAL: Tambah Mahasiswa */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Tambah Mahasiswa Baru</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nomor Induk Mahasiswa (NIM)
                </label>
                <input
                  type="text"
                  value={formData.nim}
                  onChange={(e) => setFormData({ ...formData, nim: e.target.value })}
                  placeholder="Contoh: 220101016"
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums text-base md:text-sm font-normal focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
                />
                <p className="text-xs text-slate-400 mt-1">NIM harus unik untuk setiap mahasiswa.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nama Lengkap Mahasiswa
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Fikri Firmansyah"
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base md:text-sm font-normal focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl font-medium transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-sm font-medium rounded-xl shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Edit Data Mahasiswa</h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nomor Induk Mahasiswa (NIM)
                </label>
                <input
                  type="text"
                  value={formData.nim}
                  onChange={(e) => setFormData({ ...formData, nim: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums text-base md:text-sm font-normal focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nama Lengkap Mahasiswa
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base md:text-sm font-normal focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl font-medium transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-sm font-medium rounded-xl shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Import Mahasiswa dari CSV</h3>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportPreview([]);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 bg-red-50/70 border border-red-100 rounded-xl text-xs text-red-900 flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold mb-1">Format File CSV yang didukung:</p>
                  <p className="text-red-700">
                    Header kolom: <code className="bg-red-100 px-1 py-0.5 rounded font-mono">nim,nama</code> (atau <code className="bg-red-100 px-1 py-0.5 rounded font-mono">NIM,Nama</code>).
                  </p>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-red-200 rounded-lg text-red-700 font-medium hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Download Template</span>
                </button>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-red-500 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-slate-50"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".csv"
                  className="hidden"
                />
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Klik untuk memilih file CSV
                </p>
                <p className="text-xs text-slate-400 mt-1">Mendukung ekstensi .csv (maksimal 5MB)</p>
              </div>

              {/* Preview Rows */}
              {importPreview.length > 0 && (
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                    <span>Pratinjau Data: {importPreview.length} mahasiswa terdeteksi</span>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1 pr-1 text-xs font-mono">
                    {importPreview.slice(0, 10).map((row, i) => (
                      <div key={i} className="flex justify-between py-1 px-2 bg-white rounded border border-slate-100">
                        <span className="text-red-700 font-semibold">{row.nim}</span>
                        <span className="text-slate-800 font-sans">{row.name}</span>
                      </div>
                    ))}
                    {importPreview.length > 10 && (
                      <div className="text-center text-[11px] text-slate-400 py-1">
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
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={importPreview.length === 0 || importing}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-sm font-medium rounded-xl shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {importing ? "Mengimpor Data..." : `Proses Import (${importPreview.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Single QR Preview */}
      {isQrModalOpen && selectedStudentForQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 text-center">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-red-700 bg-red-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Kartu Mahasiswa
              </span>
              <button
                onClick={() => setIsQrModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-gradient-to-br from-red-800 to-slate-900 rounded-2xl p-5 text-white mb-4 shadow-lg">
              <div className="text-left mb-3">
                <div className="text-[10px] tracking-widest text-amber-300 uppercase font-bold">KARTU MAHASISWA</div>
                <div className="text-base font-bold truncate mt-0.5">{selectedStudentForQr.name}</div>
                <div className="text-xs font-mono text-slate-200">NIM: {selectedStudentForQr.nim}</div>
              </div>

              <div className="bg-white p-3 rounded-xl inline-block shadow-inner mx-auto my-1">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code ${selectedStudentForQr.nim}`}
                    className="w-48 h-48 mx-auto"
                  />
                )}
              </div>
              <p className="text-[11px] text-slate-300 mt-2 font-mono">
                Kartu Peserta - Gunakan NIM saat presensi
              </p>
            </div>

            <button
              onClick={() => setIsQrModalOpen(false)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* MODAL: All Student Cards for Easy Testing */}
      {isPrintAllCardsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-red-700" />
                  <span>Simulasi Kartu Peserta (Siap Presensi)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Gunakan kartu di bawah ini untuk menguji input NIM atau barcode scanner di meja registrasi debat.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-xl"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak</span>
                </button>
                <button
                  onClick={() => setIsPrintAllCardsOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto py-4 flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {students.map((student) => (
                <StudentCardItem key={student.id} student={student} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Small subcomponent for rendering QR cards
function StudentCardItem({ student }: { student: Student }) {
  const [qrUrl, setQrUrl] = useState<string>("");

  useEffect(() => {
    QRCode.toDataURL(student.nim, {
      width: 180,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    }).then(setQrUrl);
  }, [student.nim]);

  return (
    <div className="border border-slate-200 rounded-xl p-3.5 bg-white shadow-sm hover:shadow-md transition-shadow text-center">
      <div className="text-left border-b border-slate-100 pb-2 mb-2">
        <span className="text-[10px] font-bold text-red-700 tracking-wider uppercase block">
          KARTU MAHASISWA
        </span>
        <div className="text-xs font-bold text-slate-800 truncate">{student.name}</div>
        <div className="text-[11px] font-mono text-slate-500">NIM: {student.nim}</div>
      </div>
      <div className="p-1 bg-slate-50 rounded-lg inline-block">
        {qrUrl ? (
          <img src={qrUrl} alt={student.nim} className="w-32 h-32 mx-auto" />
        ) : (
          <div className="w-32 h-32 bg-slate-100 animate-pulse rounded" />
        )}
      </div>
      <div className="mt-2 text-[10px] font-mono font-bold text-slate-600 bg-slate-100 py-0.5 rounded">
        {student.nim}
      </div>
    </div>
  );
}
