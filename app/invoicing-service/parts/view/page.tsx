"use client";

import SubPageHeader from "@/app/components/SubPageHeader";
import apiClient from "@/app/lib/api";
import { useAuth } from "@/app/context/authContext";
import { canManage } from "@/app/lib/roles";
import type { ApiResponse, Invoice, Part } from "@/app/lib/types";
import { formatDateId, formatIDR } from "@/app/lib/format";
import {
  invoicesUsingPart,
  summarizePartUsage,
  type PartInvoiceUsage,
} from "@/app/lib/part-view";
import StatusBadge from "../../_components/StatusBadge";
import KpiCard from "../../_components/KpiCard";
import Link from "next/link";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  FiArrowLeft,
  FiTool,
  FiEdit2,
  FiAlertCircle,
  FiFileText,
  FiDollarSign,
  FiPackage,
} from "react-icons/fi";

function PartDetail() {
  // Peran (Hari 16): tombol edit hanya untuk admin.
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const partId = Number(id);

  const hasValidId = Boolean(id && Number.isFinite(partId));
  const [part, setPart] = useState<Part | null>(null);
  const [usages, setUsages] = useState<PartInvoiceUsage[]>([]);
  const [isLoading, setIsLoading] = useState(hasValidId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hasValidId) return;
    let isMounted = true;
    const fetchDetail = async () => {
      try {
        const res = await apiClient.get(`/part/${partId}`, { timeout: 3500 });
        if (!isMounted) return;
        if (!res.data?.data) {
          setError("Part tidak ditemukan.");
          return;
        }
        setPart(res.data.data);

        // Invoice yang memakai part ini (disaring client-side dari list).
        // `parts` bisa null/undefined di invoice lama — ditangani di
        // `invoicesUsingPart`, bukan di sini.
        try {
          const invRes = await apiClient.get<ApiResponse<Invoice>>(
            "/invoice?per_page=100",
            { timeout: 3500 },
          );
          if (isMounted) {
            setUsages(invoicesUsingPart(invRes.data?.data?.data ?? [], partId));
          }
        } catch {
          if (isMounted) setUsages([]);
        }
      } catch {
        if (isMounted) setError("Part tidak ditemukan.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [partId, hasValidId]);

  const summary = useMemo(() => summarizePartUsage(usages), [usages]);

  const effectiveLoading = hasValidId && isLoading;
  const effectiveError = !hasValidId ? "ID part tidak valid." : error;

  if (effectiveLoading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="p-16 text-center text-sm text-zinc-500 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          Memuat detail part...
        </div>
      </main>
    );
  }

  if (effectiveError || !part) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="p-16 text-center text-sm text-zinc-500 flex flex-col items-center justify-center gap-2">
          <FiAlertCircle size={28} className="text-zinc-400" />
          <p className="font-semibold text-zinc-700 dark:text-zinc-300">
            {effectiveError ?? "Part tidak ditemukan."}
          </p>
          <Link
            href="/invoicing-service/parts"
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <FiArrowLeft /> Kembali ke Daftar Part
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div>
          <Link
            href="/invoicing-service/parts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition-colors mb-2"
          >
            <FiArrowLeft /> Kembali ke Daftar Part
          </Link>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <FiTool size={22} />
            </span>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {part.nama_barang}
            </h1>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Detail suku cadang dan invoice yang memakai part ini.
          </p>
        </div>
        {canManage(user?.role) && (
          <Link
            href={`/invoicing-service/parts/edit?id=${part.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
          >
            <FiEdit2 size={15} /> Edit Part
          </Link>
        )}
      </div>

      {/* Detail part */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Informasi Part</h2>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
          <div>
            <dt className="text-xs font-medium text-zinc-500">
              Part Number / SKU
            </dt>
            <dd className="font-mono font-semibold text-zinc-900 dark:text-white mt-1">
              {part.part_number ?? `SKU-${part.id}`}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">Nama Barang</dt>
            <dd className="font-semibold text-zinc-900 dark:text-white mt-1">
              {part.nama_barang}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">Merk</dt>
            <dd className="font-semibold text-zinc-900 dark:text-white mt-1">
              {part.merk}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">
              Tipe Kendaraan
            </dt>
            <dd className="text-zinc-700 dark:text-zinc-300 mt-1">
              {part.kendaraan}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">
              Harga Komponen
            </dt>
            <dd className="font-mono tabular-nums text-zinc-700 dark:text-zinc-300 mt-1">
              {formatIDR(part.harga || 0)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">Biaya Jasa</dt>
            <dd className="font-mono tabular-nums text-zinc-700 dark:text-zinc-300 mt-1">
              {formatIDR(part.jasa || 0)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">Total Biaya</dt>
            <dd className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {formatIDR((part.harga || 0) + (part.jasa || 0))}
            </dd>
          </div>
        </dl>
      </div>

      {/* Ringkasan pemakaian part */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Invoice Memakai"
          value={`${summary.invoiceCount} Faktur`}
          hint="Invoice yang memakai part ini"
          icon={<FiFileText />}
          accent="indigo"
        />
        <KpiCard
          label="Total Kuantitas Terpakai"
          value={`${summary.totalQuantity} Pcs`}
          hint="Akumulasi di semua invoice"
          icon={<FiPackage />}
          accent="sky"
          coloredValue
        />
        <KpiCard
          label="Total Nilai Part"
          value={
            <span className="font-mono">{formatIDR(summary.totalNilai)}</span>
          }
          hint="Nilai baris part di invoice"
          icon={<FiDollarSign />}
          accent="emerald"
          coloredValue
        />
      </div>
      <p className="-mt-4 text-xs text-zinc-400">
        Ringkasan dihitung dari invoice yang dimuat di halaman ini (maks. 100
        invoice terbaru).
      </p>

      {/* Invoice yang memakai part ini */}
      <div className="bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
          <FiFileText className="text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold">
            Invoice yang Memakai Part Ini ({usages.length})
          </h2>
        </div>
        {usages.length === 0 ? (
          <p className="p-6 text-sm text-zinc-500">
            Belum ada invoice yang memakai part ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800 text-left text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-950/80 text-zinc-600 dark:text-zinc-400 text-xs font-semibold">
                <tr>
                  <th className="px-6 py-3">Invoice</th>
                  <th className="px-6 py-3">Tanggal</th>
                  <th className="px-6 py-3">Unit</th>
                  <th className="px-6 py-3 text-right">Qty</th>
                  <th className="px-6 py-3">Status Invoice</th>
                  <th className="px-6 py-3">Status SPK</th>
                  <th className="px-6 py-3 text-right">Nilai Baris</th>
                  <th className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {usages.map(({ invoice, line }) => (
                  <tr
                    key={invoice.id}
                    className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="px-6 py-3 font-mono font-semibold text-zinc-900 dark:text-white">
                      {invoice.kode_invoice ?? `#${invoice.id}`}
                    </td>
                    <td className="px-6 py-3 text-zinc-700 dark:text-zinc-300">
                      {invoice.tanggal ? formatDateId(invoice.tanggal) : "-"}
                    </td>
                    <td className="px-6 py-3 font-mono text-zinc-700 dark:text-zinc-300">
                      {invoice.units?.nopol ?? "-"}
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums text-zinc-700 dark:text-zinc-300">
                      {line.quantity ?? "-"}
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={invoice.status_invoice} />
                    </td>
                    <td className="px-6 py-3 text-zinc-700 dark:text-zinc-300">
                      {invoice.status_spk}
                    </td>
                    <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-zinc-900 dark:text-white">
                      {formatIDR(line.total_price ?? 0)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Link
                        href={`/invoicing-service/invoice/view?id=${invoice.id}`}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Lihat
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}

export default function PartViewPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-100 transition-colors pb-16">
      <SubPageHeader title="Detail Part" />
      <Suspense
        fallback={
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
            <div className="p-16 text-center text-sm text-zinc-500">
              Memuat detail part...
            </div>
          </main>
        }
      >
        <PartDetail />
      </Suspense>
    </div>
  );
}
