"use client";

import SubPageHeader from "@/app/components/SubPageHeader";
import apiClient from "@/app/lib/api";
import { parsePaginatedResponse } from "@/app/lib/api-response";
import type { ApiResponse, Invoice, Package } from "@/app/lib/types";
import { LIST_PAGE_SIZE, paginateItems } from "@/app/lib/list-filter";
import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import {
  FiPackage,
  FiPlus,
  FiArrowLeft,
  FiEdit2,
  FiTrash2,
  FiActivity,
  FiFileText,
  FiCheckCircle,
} from "react-icons/fi";
import PageHeader from "../_components/PageHeader";
import KpiCard from "../_components/KpiCard";
import SearchBar from "../_components/SearchBar";
import DataTable from "../_components/DataTable";
import PaginationControls from "../_components/Pagination";
import RowActions from "../_components/RowActions";
import ConfirmDialog from "@/app/components/ConfirmDialog";
import { useAuth } from "@/app/context/authContext";
import { canManage } from "@/app/lib/roles";

// Data contoh yang sama dengan mock `initialPackages` — dipakai hanya bila
// API tidak terjangkau (pola yang sama dengan parts/units).
const FALLBACK_PACKAGES: Package[] = [
  {
    id: 1,
    kode_packages: "PKG-BERKALA-10K",
    nama_paket: "Servis Berkala 10.000 KM (Ganti Oli & Cek Rem)",
  },
  {
    id: 2,
    kode_packages: "PKG-OVERHAUL-CLUTCH",
    nama_paket: "Paket Penggantian Kopling & Drag Bearing",
  },
  {
    id: 3,
    kode_packages: "PKG-TUNEUP-DIESEL",
    nama_paket: "Tune-Up Mesin Common Rail & Kalibrasi Injektor",
  },
];

const PackagesPage = () => {
  // Peran (Hari 16): user biasa tidak melihat tombol tambah/edit/hapus.
  const { user } = useAuth();
  // Seluruh katalog (bukan hanya halaman aktif) — lihat app/lib/list-filter.ts.
  const [packages, setPackages] = useState<Package[]>(FALLBACK_PACKAGES);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [dataSource, setDataSource] = useState<"api" | "demo">("demo");
  const [deleteTarget, setDeleteTarget] = useState<Package | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  // Jumlah invoice per paket — dipakai KPI dan kolom "Dipakai". `null`
  // artinya invoice belum berhasil dimuat (bukan "tidak ada yang memakai").
  const [usageByPackage, setUsageByPackage] = useState<Map<
    number,
    number
  > | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchAllPackages = async () => {
      setIsLoading(true);
      try {
        // GET /packages mengembalikan SEMUA paket dalam satu halaman
        // (seperti /getunit untuk dropdown) — tidak ada loop halaman.
        const response = await apiClient.get<ApiResponse<Package>>(
          "/packages",
          { timeout: 3500 },
        );
        const paginated = parsePaginatedResponse<Package>(response.data);
        if (isMounted) {
          setPackages(paginated.data);
          setDataSource("api");
        }
      } catch (error) {
        if (isMounted) {
          setDataSource("demo");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    // Jumlah pemakaian dihitung dari invoice yang sebenarnya — bukan
    // tebakan — supaya penghapusan paket tidak buta (Hari 11). Gagal
    // memuat invoice tidak menghalangi list paket; kolom "Dipakai" dan
    // KPI terkait menampilkan "—" sampai data berhasil dimuat.
    const fetchInvoiceUsage = async () => {
      try {
        const usage = new Map<number, number>();
        let page = 1;
        let lastPage = 1;
        do {
          const response = await apiClient.get<ApiResponse<Invoice>>(
            `/invoice?page=${page}&per_page=100`,
            { timeout: 3500 },
          );
          const paginated = response.data?.data;
          if (!paginated || !Array.isArray(paginated.data)) {
            throw new Error("Respons invoice tidak berbentuk paginasi");
          }
          for (const invoice of paginated.data) {
            const pkgId = invoice.id_package;
            if (typeof pkgId === "number") {
              usage.set(pkgId, (usage.get(pkgId) ?? 0) + 1);
            }
          }
          lastPage = paginated.last_page ?? 1;
          page += 1;
        } while (page <= lastPage);
        if (isMounted) setUsageByPackage(usage);
      } catch {
        if (isMounted) setUsageByPackage(null);
      }
    };

    fetchAllPackages();
    fetchInvoiceUsage();
    return () => {
      isMounted = false;
    };
  }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await apiClient.delete(`/packages/${deleteTarget.id}`);
      setPackages((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (error) {
      console.error("Error deleting package:", error);
      // Rollback: item tetap di list, tampilkan error yang terlihat.
      setDeleteError(
        `Gagal menghapus paket #${deleteTarget.id}. Data tidak dihapus, coba lagi.`,
      );
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredPackages = useMemo(
    () =>
      packages.filter(
        (pkg) =>
          query === "" ||
          (pkg.kode_packages ?? "").toLowerCase().includes(query) ||
          (pkg.nama_paket ?? "").toLowerCase().includes(query),
      ),
    [packages, query],
  );

  // KPI dihitung dari SELURUH data, bukan halaman aktif (roadmap Hari 10).
  const usedPackageCount = usageByPackage === null ? null : usageByPackage.size;
  const invoicesUsingPackages =
    usageByPackage === null
      ? null
      : [...usageByPackage.values()].reduce((sum, n) => sum + n, 0);

  // Paginasi client-side atas hasil filter — halaman kosong adalah irisan
  // kosong (empty state), bukan data halaman sebelumnya (bug Hari 1–2).
  const page = useMemo(
    () => paginateItems(filteredPackages, currentPage, LIST_PAGE_SIZE),
    [filteredPackages, currentPage],
  );

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-100 transition-colors pb-16">
      <SubPageHeader title="Manajemen Paket Servis" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <PageHeader
          icon={<FiPackage size={22} />}
          title="Paket Servis"
          subtitle="Paket perawatan dan perbaikan yang dipakai sebagai pilihan di form invoice."
          accent="indigo"
          actions={
            <>
              <Link
                href="/invoicing-service"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors shadow-sm"
              >
                <FiArrowLeft /> Hub Invoicing
              </Link>
              {canManage(user?.role) && (
                <Link
                  href="/invoicing-service/packages/create"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                >
                  <FiPlus size={15} /> Tambah Paket
                </Link>
              )}
            </>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard
            label="Total Paket"
            value={<>{packages.length} Paket</>}
            hint="Tersedia untuk form invoice"
            icon={<FiPackage />}
            accent="indigo"
          />
          <KpiCard
            label="Paket Terpakai"
            value={
              <>
                {usedPackageCount === null ? "—" : `${usedPackageCount} Paket`}
              </>
            }
            hint={
              usageByPackage === null
                ? "Data invoice belum dimuat"
                : "Dipakai minimal satu invoice"
            }
            icon={<FiCheckCircle />}
            accent="emerald"
            coloredValue
          />
          <KpiCard
            label="Invoice Memakai Paket"
            value={
              <>
                {invoicesUsingPackages === null ? "—" : invoicesUsingPackages}
              </>
            }
            hint={
              usageByPackage === null
                ? "Data invoice belum dimuat"
                : "Dari seluruh invoice"
            }
            icon={<FiFileText />}
            accent="sky"
            coloredValue
          />
        </div>

        <SearchBar
          value={searchQuery}
          onChange={(value) => {
            setSearchQuery(value);
            setCurrentPage(1);
          }}
          placeholder="Cari berdasarkan kode paket atau nama paket..."
          accent="indigo"
        >
          {dataSource === "demo" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
              <FiActivity /> Demo Fallback
            </span>
          )}
        </SearchBar>

        {deleteError && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400">
            {deleteError}
          </div>
        )}

        <DataTable
          isLoading={isLoading}
          loadingText="Memuat data paket..."
          isEmpty={page.pageItems.length === 0}
          emptyTitle="Tidak ada paket yang cocok."
          emptyHint="Ubah kata kunci pencarian atau tambah paket baru."
          accent="indigo"
          footer={
            <PaginationControls
              currentPage={page.currentPage}
              hasNext={page.currentPage < page.totalPages}
              onPrev={() => setCurrentPage((p) => Math.max(1, p - 1))}
              onNext={() => setCurrentPage((p) => p + 1)}
              summary={
                page.total === 0 ? (
                  <>Menampilkan 0 dari 0 paket</>
                ) : (
                  <>
                    Menampilkan {page.startIndex + 1}–{page.endIndex} dari{" "}
                    {page.total} paket
                    {page.total !== packages.length
                      ? ` (difilter dari ${packages.length} total)`
                      : ""}
                  </>
                )
              }
            />
          }
        >
          <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800 text-left text-sm">
            <thead className="bg-zinc-50 dark:bg-zinc-950/80 text-zinc-600 dark:text-zinc-400 text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Kode Paket</th>
                <th className="px-6 py-4">Nama Paket</th>
                <th className="px-6 py-4">Dipakai Invoice</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {page.pageItems.map((pkg) => {
                const usage =
                  usageByPackage === null
                    ? null
                    : (usageByPackage.get(pkg.id) ?? 0);
                return (
                  <tr
                    key={pkg.id}
                    className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap font-mono font-semibold text-xs text-indigo-600 dark:text-indigo-400">
                      {pkg.kode_packages ?? `PKG-${pkg.id}`}
                    </td>
                    <td className="px-6 py-4 font-semibold text-zinc-900 dark:text-white">
                      {pkg.nama_paket ?? "—"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-zinc-600 dark:text-zinc-400">
                      {usage === null
                        ? "—"
                        : usage === 0
                          ? "Belum dipakai"
                          : `${usage} invoice`}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-xs relative">
                      {/* Semua aksi baris paket adalah tulis (Hari 16):
                          user biasa tidak mendapat menu aksi sama sekali. */}
                      {canManage(user?.role) && (
                        <RowActions
                          label={`Aksi untuk paket ${pkg.kode_packages ?? pkg.id}`}
                          items={[
                            {
                              label: "Edit",
                              icon: <FiEdit2 size={13} />,
                              href: `/invoicing-service/packages/edit?id=${pkg.id}`,
                            },
                            {
                              label: "Hapus",
                              icon: <FiTrash2 size={13} />,
                              danger: true,
                              onClick: () => setDeleteTarget(pkg),
                            },
                          ]}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTable>
      </main>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Paket"
        message={
          deleteTarget
            ? `Yakin ingin menghapus paket #${deleteTarget.id} (${deleteTarget.kode_packages ?? "tanpa kode"})? Tindakan ini tidak bisa dibatalkan.${usageByPackage !== null && (usageByPackage.get(deleteTarget.id) ?? 0) > 0 ? ` Paket ini masih dipakai ${usageByPackage.get(deleteTarget.id)} invoice — invoice tersebut tetap menampilkan salinan paketnya.` : ""}`
            : ""
        }
        confirmLabel="Hapus"
        isBusy={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default PackagesPage;
