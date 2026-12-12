"use client";

import SubPageHeader from "@/app/components/SubPageHeader";
import apiClient from "@/app/lib/api";
import { extractApiErrorMessage } from "@/app/lib/api-response";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { FiArrowLeft, FiPackage, FiPlus } from "react-icons/fi";
import FormField, { formControlClass } from "../../_components/FormField";

const CreatePackagePage = () => {
  const [formData, setFormData] = useState({
    kode_packages: "",
    nama_paket: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      await apiClient.post("/packages", {
        kode_packages: formData.kode_packages.trim(),
        nama_paket: formData.nama_paket.trim() || undefined,
      });
      setSuccessMessage("Paket servis berhasil didaftarkan!");
      setTimeout(() => router.push("/invoicing-service/packages"), 1000);
    } catch (error) {
      // Jangan klaim tersimpan bila request gagal — tampilkan alasan
      // server (mis. kode duplikat) supaya bisa diperbaiki langsung.
      setErrorMessage(
        extractApiErrorMessage(
          error,
          "Gagal menyimpan paket. Periksa koneksi atau data isian, lalu coba lagi.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-100 transition-colors pb-16">
      <SubPageHeader title="Create Data Paket" />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        <div className="mb-6">
          <Link
            href="/invoicing-service/packages"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition"
          >
            <FiArrowLeft /> Kembali ke Daftar Paket
          </Link>
          <h1 className="text-2xl font-bold tracking-tight mt-2 flex items-center gap-2">
            <FiPackage className="text-indigo-600 dark:text-indigo-500" /> Form
            Tambah Paket
          </h1>
        </div>

        {successMessage && (
          <div
            role="status"
            className="mb-4 p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-sm text-indigo-600 dark:text-indigo-400"
          >
            {successMessage}
          </div>
        )}
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400"
          >
            {errorMessage}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="p-6 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4"
        >
          <FormField label="Kode Paket" htmlFor="kode_packages" required>
            <input
              type="text"
              id="kode_packages"
              name="kode_packages"
              placeholder="mis. PKG-BERKALA-20K"
              value={formData.kode_packages}
              onChange={handleChange}
              required
              className={formControlClass("indigo")}
            />
          </FormField>

          <FormField label="Nama Paket" htmlFor="nama_paket">
            <input
              type="text"
              id="nama_paket"
              name="nama_paket"
              placeholder="mis. Servis Berkala 20.000 KM"
              value={formData.nama_paket}
              onChange={handleChange}
              className={formControlClass("indigo")}
            />
          </FormField>

          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Kode paket wajib diisi dan harus unik — kode yang sudah dipakai
            paket lain akan ditolak server.
          </p>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm disabled:opacity-50"
            >
              <FiPlus size={15} />
              {isSubmitting ? "Menyimpan..." : "Simpan Paket"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};

export default CreatePackagePage;
