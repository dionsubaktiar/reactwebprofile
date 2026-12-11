"use client";

import SubPageHeader from "@/app/components/SubPageHeader";
import apiClient from "@/app/lib/api";
import { extractApiErrorMessage } from "@/app/lib/api-response";
import type { Package } from "@/app/lib/types";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { FiArrowLeft, FiPackage, FiAlertCircle } from "react-icons/fi";
import FormField, { formControlClass } from "../../_components/FormField";

const EditPackagePage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const hasValidId = Boolean(id);
  const [isLoading, setIsLoading] = useState(hasValidId);
  const [pkg, setPkg] = useState<Package | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!hasValidId || !id) return;

    let isMounted = true;
    const fetchPackage = async () => {
      try {
        const response = await apiClient.get(`/packages/${id}`);
        if (!isMounted) return;
        if (response.data?.data) {
          setPkg(response.data.data);
        } else {
          setErrorMessage("Data paket tidak ditemukan.");
        }
      } catch {
        if (isMounted) {
          setErrorMessage(
            "Gagal memuat data paket. Periksa ID atau muat ulang halaman.",
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchPackage();
    return () => {
      isMounted = false;
    };
  }, [hasValidId, id]);

  const effectiveError = !hasValidId
    ? "ID paket tidak ditemukan di URL."
    : errorMessage;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setPkg((prev) => (prev ? { ...prev, [name]: value } : null));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      if (id) {
        await apiClient.put(`/packages/${id}`, {
          kode_packages: pkg?.kode_packages?.trim(),
          nama_paket: pkg?.nama_paket?.trim() || undefined,
        });
      } else {
        await apiClient.post("/packages", pkg);
      }
      setSuccessMessage("Data paket berhasil diperbarui!");
      setTimeout(() => router.push("/invoicing-service/packages"), 1000);
    } catch (error) {
      // Jangan klaim tersimpan bila request gagal — tampilkan alasan
      // server (mis. kode duplikat) supaya bisa diperbaiki langsung.
      setErrorMessage(
        extractApiErrorMessage(
          error,
          "Gagal menyimpan perubahan. Periksa koneksi atau data isian, lalu coba lagi.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-100 transition-colors pb-16">
      <SubPageHeader title="Edit Data Paket" />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        <div className="mb-6">
          <Link
            href="/invoicing-service/packages"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition"
          >
            <FiArrowLeft /> Kembali ke Daftar Paket
          </Link>
          <h1 className="text-2xl font-bold tracking-tight mt-2 flex items-center gap-2">
            <FiPackage className="text-indigo-600 dark:text-indigo-500" /> Edit
            Paket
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
        {effectiveError && (
          <div
            role="alert"
            className="mb-4 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400 flex items-center gap-2"
          >
            <FiAlertCircle /> {effectiveError}
          </div>
        )}

        {isLoading ? (
          <div className="p-16 text-center text-sm text-zinc-500 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            Loading package data...
          </div>
        ) : !pkg ? (
          <div className="p-16 text-center text-sm text-zinc-500">
            Data paket tidak ditemukan.
          </div>
        ) : (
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
                value={pkg?.kode_packages ?? ""}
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
                value={pkg?.nama_paket ?? ""}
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
                className="px-4 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm disabled:opacity-50"
              >
                {isSubmitting
                  ? "Menyimpan Perubahan..."
                  : "Simpan Perubahan Paket"}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};

const SuspenseEditPackagePage = () => (
  <Suspense
    fallback={
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
      </div>
    }
  >
    <EditPackagePage />
  </Suspense>
);

export default SuspenseEditPackagePage;
