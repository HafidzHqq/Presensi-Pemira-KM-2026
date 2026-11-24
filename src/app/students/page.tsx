"use client";

import { useEffect, useState, useCallback } from "react";
import { CheckCircle, AlertCircle, X } from "lucide-react";
import Papa from "papaparse";
import { useDebounce } from "@/hooks/useDebounce";
import { Student } from "@/types";
import {
  StudentsHeader,
  StudentsToolbar,
  StudentsTable,
  AddStudentModal,
  EditStudentModal,
  ImportCsvModal,
  DeleteStudentModal,
  ExportExcelModal,
  ImportPreviewItem,
} from "@/components/students";

const PAGE_SIZE = 100;

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form states
  const [formData, setFormData] = useState({ id: "", nim: "", name: "" });
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Import state
  const [importPreview, setImportPreview] = useState<ImportPreviewItem[]>([]);
  const [importing, setImporting] = useState(false);

  const fetchStudents = useCallback(async (query = "", targetPage = 1, append = false) => {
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
  }, []);

  useEffect(() => {
    fetchStudents(debouncedSearch);
  }, [debouncedSearch, fetchStudents]);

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
  const handleConfirmDelete = async () => {
    if (!studentToDelete) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/students/${studentToDelete.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus mahasiswa");

      setStatusMessage({ type: "success", text: `Mahasiswa ${studentToDelete.name} berhasil dihapus.` });
      setStudentToDelete(null);
      fetchStudents(search);
    } catch (err: unknown) {
      setStatusMessage({ type: "error", text: err instanceof Error ? err.message : "Gagal menghapus" });
    } finally {
      setIsDeleting(false);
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
        {/* Page Header with Action Buttons */}
        <StudentsHeader
          onOpenAddModal={() => {
            setFormData({ id: "", nim: "", name: "" });
            setIsAddModalOpen(true);
          }}
          onOpenImportModal={() => setIsImportModalOpen(true)}
          onExportData={() => setIsExportModalOpen(true)}
          exportDisabled={students.length === 0}
        />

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
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-slate-900 hover:text-slate-700 p-1 cursor-pointer transition-transform hover:scale-110 active:scale-95"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        )}

        {/* Table & Toolbar Wrapper Card */}
        <div className="bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] rounded-lg overflow-hidden mb-8 flex flex-col">
          <StudentsToolbar
            search={search}
            onSearchChange={setSearch}
            showingCount={students.length}
            totalCount={totalStudents}
          />
          <StudentsTable
            students={students}
            loading={loading}
            search={search}
            totalStudents={totalStudents}
            onEdit={(student) => {
              setFormData({ id: student.id, nim: student.nim, name: student.name });
              setIsEditModalOpen(true);
            }}
            onDelete={(student) => setStudentToDelete(student)}
            onLoadMore={loadMore}
          />
        </div>
      </main>

      {/* Modals */}
      <AddStudentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleCreateSubmit}
        formData={formData}
        onFormChange={(data) => setFormData((prev) => ({ ...prev, ...data }))}
        isSubmitting={formSubmitting}
      />

      <EditStudentModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        formData={formData}
        onFormChange={setFormData}
        isSubmitting={formSubmitting}
      />

      <ImportCsvModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          setImportPreview([]);
        }}
        onConfirmImport={handleConfirmImport}
        importPreview={importPreview}
        isImporting={importing}
        onFileChange={handleFileChange}
        onDownloadTemplate={handleDownloadTemplate}
      />

      <DeleteStudentModal
        isOpen={!!studentToDelete}
        student={studentToDelete}
        onClose={() => setStudentToDelete(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />

      <ExportExcelModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        activeSearchQuery={search}
      />
    </div>
  );
}
