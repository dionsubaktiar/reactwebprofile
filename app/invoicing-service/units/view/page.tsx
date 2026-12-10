"use client";

import SubPageHeader from "@/app/components/SubPageHeader";
import apiClient, { isAxiosError } from "@/app/lib/api";
import { useAuth } from "@/app/context/authContext";
import { canManage } from "@/app/lib/roles";
import type { Unit } from "@/app/lib/types";
import { formatDateId } from "@/app/lib/format";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  FiArrowLeft,
  FiTruck,
  FiEdit2,
  FiBriefcase,
  FiMapPin,
  FiUser,
  FiPhone,
} from "react-icons/fi";
import ErrorState from "../../_components/ErrorState";
import LoadingState from "../../_components/LoadingState";

const UnitDetailPage = () => {
  // Peran (Hari 16): tombol edit hanya untuk admin.
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const hasValidId = Boolean(id);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [isLoading, setIsLoading] = useState(hasValidId);
  const [error, setError] = useState<string | null>(null);
  const [unitNonce, setUnitNonce] = useState(0);

  /**
   * Muat detail unit (Hari 23): 404 dibedakan dari gagal jaringan —
   * sebelumnya `catch` apa pun menampilkan "Unit tidak ditemukan."
   * sehingga pengguna tidak tahu apakah id-nya salah atau koneksinya
   * yang putus. Keduanya kini bisa dicoba lagi lewat tombol "Coba lagi".
   */
  useEffect(() => {
    if (!hasValidId || !id) return;
    let isMounted = true;
    const loadUnit = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await apiClient.get(`/unit/${id}`, { timeout: 3500 });
        if (!isMounted) return;
        if (!response.data?.data) {
          setError("Unit tidak ditemukan.");
          return;
        }
        setUnit(response.data.data);
      } catch (err) {
        if (!isMounted) return;
        if (isAxiosError(err) && err.response?.status === 404) {
          setError("Unit tidak ditemukan.");
        } else {
          setError("Gagal memuat detail unit. Periksa koneksi lalu coba lagi.");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    loadUnit();
    return () => {
      isMounted = false;
    };
  }, [hasValidId, id, unitNonce]);

  const effectiveLoading = hasValidId && isLoading;
  const effectiveError = !hasValidId ? "ID unit tidak valid." : error;

  if (effectiveLoading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <LoadingState text="Memuat detail unit..." />
      </main>
    );
  }

  if (effectiveError || !unit) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <ErrorState
          message={effectiveError ?? "Unit tidak ditemukan."}
          onRetry={hasValidId ? () => setUnitNonce((n) => n + 1) : undefined}
          backHref="/invoicing-service/units"
          backLabel="Kembali ke Daftar Unit"
        />
      </main>
    );
  }

  const jatuhTempo: { label: string; value?: string | null }[] = [
    { label: "KIR", value: unit.japo_kir },
    { label: "Pajak", value: unit.japo_pajak },
    { label: "STNK", value: unit.japo_stnk },
    { label: "Kontrak", value: unit.japo_kontrak },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div>
          <Link
            href="/invoicing-service/units"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition-colors mb-2"
          >
            <FiArrowLeft /> Kembali ke Daftar Unit
          </Link>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <FiTruck size={22} />
            </span>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-mono">
              {unit.nopol}
            </h1>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Detail unit armada, jatuh tempo surat-surat, dan data pemilik.
          </p>
        </div>
        {canManage(user?.role) && (
          <Link
            href={`/invoicing-service/units/edit?id=${unit.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
          >
            <FiEdit2 size={15} /> Edit Unit
          </Link>
        )}
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Informasi Unit</h2>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
          <div>
            <dt className="text-xs font-medium text-zinc-500">No Polisi</dt>
            <dd className="font-mono font-semibold text-zinc-900 dark:text-white mt-1">
              {unit.nopol}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">Tipe</dt>
            <dd className="font-semibold text-zinc-900 dark:text-white mt-1">
              {unit.tipe}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">No Rangka</dt>
            <dd className="text-zinc-700 dark:text-zinc-300 mt-1">
              {unit.no_rangka ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">No Mesin</dt>
            <dd className="text-zinc-700 dark:text-zinc-300 mt-1">
              {unit.no_mesin ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">Driver</dt>
            <dd className="font-semibold text-zinc-900 dark:text-white mt-1">
              {unit.driver || "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">Tahun</dt>
            <dd className="font-mono tabular-nums text-zinc-700 dark:text-zinc-300 mt-1">
              {unit.tahun}
            </dd>
          </div>
          {jatuhTempo.map((item) => (
            <div key={item.label}>
              <dt className="text-xs font-medium text-zinc-500">
                Jatuh Tempo {item.label}
              </dt>
              <dd className="text-zinc-700 dark:text-zinc-300 mt-1">
                {item.value ? formatDateId(item.value) : "-"}
              </dd>
            </div>
          ))}
          <div>
            <dt className="text-xs font-medium text-zinc-500">Status</dt>
            <dd className="mt-1">
              <span
                className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                  Boolean(unit.status)
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {Boolean(unit.status) ? "Terdaftar" : "Tidak Terdaftar"}
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Informasi Customer</h2>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
          <div>
            <dt className="text-xs font-medium text-zinc-500 flex items-center gap-1.5">
              <FiBriefcase /> Nama Perusahaan
            </dt>
            <dd className="font-semibold text-zinc-900 dark:text-white mt-1">
              {unit.customers?.nama_perusahaan ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500 flex items-center gap-1.5">
              <FiMapPin /> Alamat
            </dt>
            <dd className="text-zinc-700 dark:text-zinc-300 mt-1">
              {unit.customers?.alamat ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500 flex items-center gap-1.5">
              <FiUser /> PIC
            </dt>
            <dd className="font-semibold text-zinc-900 dark:text-white mt-1">
              {unit.customers?.pic ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500 flex items-center gap-1.5">
              <FiPhone /> Kontak
            </dt>
            <dd className="font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              {unit.customers?.kontak ?? "-"}
            </dd>
          </div>
        </dl>
      </div>
    </main>
  );
};

const SuspenseUnitViewPage = () => (
  <Suspense
    fallback={
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="p-16 text-center text-sm text-zinc-500">
          Memuat detail unit...
        </div>
      </main>
    }
  >
    <UnitDetailPage />
  </Suspense>
);

export default function UnitViewPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-100 transition-colors pb-16">
      <SubPageHeader title="Unit Detail" />
      <SuspenseUnitViewPage />
    </div>
  );
}
