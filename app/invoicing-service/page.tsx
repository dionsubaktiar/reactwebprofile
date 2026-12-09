"use client";

import Link from "next/link";
import Navbar from "../components/Navbar";
import { useCallback, useEffect, useState, useMemo } from "react";
import apiClient from "@/app/lib/api";
import type {
  ActivityAction,
  ActivityEntry,
  Invoice,
  InvoiceStatus,
  SpkStatus,
  Pagination as PaginationType,
  ApiResponse,
} from "@/app/lib/types";
import { ACTIVITY_ENTITY_LABEL } from "@/app/lib/activity";
import { nextInvoiceStatus, nextSpkStatus } from "@/app/lib/invoice-status";
import {
  formatIDR,
  formatDateId,
  formatDateTimeId,
  formatKm,
} from "@/app/lib/format";
import {
  FiFileText,
  FiTruck,
  FiUsers,
  FiTool,
  FiPackage,
  FiBarChart2,
  FiPlus,
  FiActivity,
  FiDollarSign,
  FiCheckCircle,
  FiClock,
  FiEye,
  FiEdit2,
  FiTrash2,
  FiPlay,
  FiDownload,
  FiRotateCcw,
} from "react-icons/fi";
import {
  INVOICE_CSV_HEADERS,
  csvFilename,
  downloadCsv,
  invoiceToCsvRow,
  toCsv,
} from "@/app/lib/csv";
import DataTable from "./_components/DataTable";
import KpiCard from "./_components/KpiCard";
import PageHeader from "./_components/PageHeader";
import PaginationControls from "./_components/Pagination";
import RowActions from "./_components/RowActions";
import SearchBar from "./_components/SearchBar";
import ConfirmDialog from "@/app/components/ConfirmDialog";
import StatusBadge from "./_components/StatusBadge";
import { useAuth } from "@/app/context/authContext";
import { canManage } from "@/app/lib/roles";

// Fallback high-fidelity sample data to guarantee clean rendering if remote API is offline
const FALLBACK_INVOICES: Invoice[] = [
  {
    id: 101,
    kilometer: 45200,
    tanggal: "2026-11-15",
    harga: 3850000,
    id_package: 1,
    status_invoice: "Lunas",
    status_spk: "Selesai",
    units: {
      id: 1,
      nopol: "B 9182 UXZ",
      tipe: "Hino Dutro 130 HD",
      driver: "Bambang Sudiro",
      tahun: "2022",
      id_customer: 10,
      customers: {
        id: 10,
        nama_perusahaan: "PT Nusantara Logistik Prima",
        alamat: "Kawasan Industri MM2100, Cikarang",
        pic: "Hendro Wibowo",
        kontak: "081234567890",
        created_at: "2024-01-10",
        updated_at: "2026-10-01",
      },
    },
    packages: { id: 1, kode_packages: "PKG-HEAVY-01" },
  },
  {
    id: 102,
    kilometer: 88150,
    tanggal: "2026-11-14",
    harga: 2150000,
    id_package: 2,
    status_invoice: "Pending",
    status_spk: "Selesai",
    units: {
      id: 2,
      nopol: "B 9410 TXM",
      tipe: "Isuzu Giga FVR",
      driver: "Dedi Supriyadi",
      tahun: "2021",
      id_customer: 12,
      customers: {
        id: 12,
        nama_perusahaan: "CV Berkah Mandiri Express",
        alamat: "Jl. Margomulyo Indah No. 45, Surabaya",
        pic: "Rudi Hartono",
        kontak: "081987654321",
        created_at: "2024-03-12",
        updated_at: "2026-09-15",
      },
    },
    packages: { id: 2, kode_packages: "PKG-MEDIUM-02" },
  },
  {
    id: 103,
    kilometer: 124300,
    tanggal: "2026-11-12",
    harga: 5400000,
    id_package: 0,
    status_invoice: "Pending",
    status_spk: "Pending",
    units: {
      id: 3,
      nopol: "L 8821 OK",
      tipe: "Mitsubishi Fuso Fighter",
      driver: "Agus Pratama",
      tahun: "2020",
      id_customer: 14,
      customers: {
        id: 14,
        nama_perusahaan: "PT Global Sentosa Trans",
        alamat: "Pelabuhan Tanjung Perak, Surabaya",
        pic: "Siti Rahma",
        kontak: "082133445566",
        created_at: "2023-11-05",
        updated_at: "2026-11-01",
      },
    },
    packages: { id: 0, kode_packages: null },
  },
  {
    id: 104,
    kilometer: 31200,
    tanggal: "2026-11-10",
    harga: 1650000,
    id_package: 3,
    status_invoice: "Lunas",
    status_spk: "Selesai",
    units: {
      id: 4,
      nopol: "B 9011 KLP",
      tipe: "Toyota Dyna 110 ET",
      driver: "Joko Susilo",
      tahun: "2023",
      id_customer: 10,
      customers: {
        id: 10,
        nama_perusahaan: "PT Nusantara Logistik Prima",
        alamat: "Kawasan Industri MM2100, Cikarang",
        pic: "Hendro Wibowo",
        kontak: "081234567890",
        created_at: "2024-01-10",
        updated_at: "2026-10-01",
      },
    },
    packages: { id: 3, kode_packages: "PKG-LIGHT-03" },
  },
];

/**
 * Filter yang sama dipakai tabel dan export CSV (Hari 9): pencarian teks
 * (nopol / perusahaan / driver / kode paket) + filter status. Didefinisikan
 * sekali di tingkat modul supaya tabel dan export tidak bisa berbeda.
 */
function matchesDashboardFilter(
  inv: Invoice,
  searchQuery: string,
  statusFilter: string,
): boolean {
  const q = searchQuery.toLowerCase();
  const matchSearch =
    (inv.units?.nopol || "").toLowerCase().includes(q) ||
    (inv.units?.customers?.nama_perusahaan || "").toLowerCase().includes(q) ||
    (inv.units?.driver || "").toLowerCase().includes(q) ||
    (inv.packages?.kode_packages || "ADHOC").toLowerCase().includes(q);

  let matchStatus = true;
  if (statusFilter === "Lunas") matchStatus = inv.status_invoice === "Lunas";
  else if (statusFilter === "Pending")
    matchStatus = inv.status_invoice === "Pending";
  else if (statusFilter === "SPK Pending")
    matchStatus = inv.status_spk === "Pending";

  return matchSearch && matchStatus;
}

/**
 * Ambil 10 entri aktivitas terbaru dari `GET /api/aktivitas` (Hari 13).
 * Fungsi murni pemanggilan API — tanpa setState — supaya bisa dipakai
 * refresh dari event handler maupun loader di dalam effect.
 */
async function fetchRecentActivities(): Promise<ActivityEntry[]> {
  const response = await apiClient.get<{
    message: string;
    data: ActivityEntry[];
  }>("/aktivitas?limit=10", { timeout: 3500 });
  const entries = response.data?.data;
  if (!Array.isArray(entries)) {
    throw new Error("Respons aktivitas tidak berbentuk array");
  }
  return entries;
}

/** Ikon + warna chip per aksi di seksi "Aktivitas Terakhir" (Hari 13). */
const ACTIVITY_ACTION_META: Record<
  ActivityAction,
  { label: string; icon: React.ReactNode; chipClass: string }
> = {
  buat: {
    label: "Dibuat",
    icon: <FiPlus size={14} />,
    chipClass:
      "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
  },
  ubah: {
    label: "Diubah",
    icon: <FiEdit2 size={14} />,
    chipClass: "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400",
  },
  hapus: {
    label: "Dihapus",
    icon: <FiTrash2 size={14} />,
    chipClass: "bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400",
  },
  ubah_status: {
    label: "Status diubah",
    icon: <FiCheckCircle size={14} />,
    chipClass:
      "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
  },
};

const MainPageInvoice = () => {
  // Peran (Hari 16): user biasa tidak melihat tombol buat/edit/hapus —
  // mereka hanya boleh lihat dan mengubah status invoice.
  const { user } = useAuth();
  const canManageInvoice = canManage(user?.role);
  const [invoice, setInvoice] = useState<Invoice[]>(FALLBACK_INVOICES);
  const [pagination, setPagination] = useState<PaginationType | null>({
    current_page: 1,
    last_page: 1,
    prev_page_url: null,
    next_page_url: null,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dataSource, setDataSource] = useState<"api" | "demo">("demo");
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  // Status workflow (Hari 6): id invoice yang sedang diubah statusnya.
  const [statusBusyId, setStatusBusyId] = useState<number | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  // Export CSV (Hari 9).
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  // Riwayat aktivitas (Hari 13): 10 entri terbaru dari `GET /api/aktivitas`.
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);

  /**
   * Muat ulang seksi aktivitas — dipakai tombol "Muat ulang" dan setelah
   * aksi lokal di halaman ini (hapus invoice, ubah status) yang tercatat
   * di riwayat. Dipanggil dari event handler, bukan dari effect.
   */
  const refreshActivities = useCallback(async () => {
    setActivitiesLoading(true);
    setActivitiesError(null);
    try {
      setActivities(await fetchRecentActivities());
    } catch {
      setActivitiesError(
        "Aktivitas tidak bisa dimuat — server mock tidak terjangkau.",
      );
    } finally {
      setActivitiesLoading(false);
    }
  }, []);

  // Muat aktivitas saat halaman dibuka — mengikuti pola fetchData invoice
  // di bawah (loader didefinisikan di dalam effect, dengan `isMounted`).
  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setActivitiesLoading(true);
      try {
        const entries = await fetchRecentActivities();
        if (isMounted) setActivities(entries);
      } catch {
        if (isMounted) {
          setActivitiesError(
            "Aktivitas tidak bisa dimuat — server mock tidak terjangkau.",
          );
        }
      } finally {
        if (isMounted) setActivitiesLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async (page = 1) => {
      setIsLoading(true);
      try {
        const response = await apiClient.get<ApiResponse<Invoice>>(
          `/invoice?page=${page}`,
          { timeout: 3500 },
        );
        if (
          isMounted &&
          response.data?.data?.data &&
          response.data.data.data.length > 0
        ) {
          setInvoice(response.data.data.data);
          setPagination(response.data.data);
          setDataSource("api");
        }
      } catch (error) {
        // Fallback to rich structured data gracefully without crashing or showing blank page
        if (isMounted) {
          setDataSource("demo");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setCurrentPage(page);
        }
      }
    };

    fetchData(currentPage);
    return () => {
      isMounted = false;
    };
  }, [currentPage]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await apiClient.delete(`/invoice/${deleteTarget.id}`);
      setInvoice((prev) => prev.filter((inv) => inv.id !== deleteTarget.id));
      setDeleteTarget(null);
      // Hapus tercatat di riwayat (Hari 13) — muat ulang seksinya.
      refreshActivities();
    } catch (error) {
      console.error("Error deleting invoice:", error);
      // Rollback: invoice tetap di list, tampilkan error yang terlihat.
      setDeleteError(
        `Gagal menghapus Invoice #${deleteTarget.id}. Data tidak dihapus, coba lagi.`,
      );
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * Ubah status invoice/SPK satu langkah mengikuti alur Hari 6
   * (Pending → Lunas; Pending → Dalam Pengerjaan → Selesai). Hanya
   * mengirim field status — PUT di mock route memvalidasi transisinya
   * dan menolak (400) bila tidak valid. Bila gagal, status di list
   * tidak berubah dan muncul pesan error yang terlihat.
   */
  const changeStatus = async (
    inv: Invoice,
    patch: { status_invoice?: InvoiceStatus; status_spk?: SpkStatus },
  ) => {
    setStatusBusyId(inv.id);
    setStatusError(null);
    try {
      const response = await apiClient.put(`/invoice/${inv.id}`, patch);
      const updated = response.data?.data as Invoice | undefined;
      setInvoice((prev) =>
        prev.map((item) =>
          item.id === inv.id ? { ...item, ...(updated ?? patch) } : item,
        ),
      );
      // Perubahan status tercatat di riwayat (Hari 13) — muat ulang seksinya.
      refreshActivities();
    } catch {
      // Rollback: status di list tidak berubah, tampilkan error.
      setStatusError(
        `Gagal mengubah status Invoice #${inv.id}. Status tidak berubah, coba lagi.`,
      );
    } finally {
      setStatusBusyId(null);
    }
  };

  /**
   * Export CSV (Hari 9): memuat SELURUH invoice dari mock API (loop halaman
   * `per_page=100`, pola yang sama dengan laporan Hari 8), terapkan filter
   * yang sedang aktif (pencarian + status), lalu unduh client-side lewat
   * `Blob`. Sengaja TIDAK mengekspor data demo fallback: CSV berisi angka
   * contoh akan menyesatkan bila dibuka sebagai laporan sungguhan — bila
   * API tidak terjangkau, tampilkan error dan jangan unduh apa pun.
   * Filter kosong → tidak ada file yang diunduh, hanya pesan.
   */
  const exportCsv = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      const all: Invoice[] = [];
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
        all.push(...paginated.data);
        lastPage = paginated.last_page ?? 1;
        page += 1;
      } while (page <= lastPage);

      const filtered = all.filter((inv) =>
        matchesDashboardFilter(inv, searchQuery, statusFilter),
      );
      if (filtered.length === 0) {
        setExportError(
          "Tidak ada invoice yang cocok dengan filter saat ini — tidak ada yang diekspor.",
        );
        return;
      }
      downloadCsv(
        csvFilename("invoice"),
        toCsv([...INVOICE_CSV_HEADERS], filtered.map(invoiceToCsvRow)),
      );
    } catch {
      setExportError(
        "Gagal mengunduh CSV: data invoice tidak bisa dimuat dari server. Coba lagi.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  // Filtered dataset for desktop search and filter
  const filteredInvoices = useMemo(() => {
    return invoice.filter((inv) =>
      matchesDashboardFilter(inv, searchQuery, statusFilter),
    );
  }, [invoice, searchQuery, statusFilter]);

  // Statistics KPIs
  const stats = useMemo(() => {
    const totalCount = invoice.length;
    const totalRevenue = invoice.reduce(
      (acc, curr) => acc + (curr.harga || 0),
      0,
    );
    const pendingCount = invoice.filter(
      (i) => i.status_invoice === "Pending" || i.status_spk === "Pending",
    ).length;
    const lunasCount = invoice.filter(
      (i) => i.status_invoice === "Lunas",
    ).length;
    return { totalCount, totalRevenue, pendingCount, lunasCount };
  }, [invoice]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-100 transition-colors pb-16">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <PageHeader
          icon={<FiFileText size={22} />}
          title="Invoicing & Armada Service Hub"
          subtitle="Manajemen penerbitan invoice perbaikan armada, surat perintah kerja (SPK), dan riwayat servis pelanggan."
          accent="indigo"
          actions={
            <>
              <Link
                href="/invoicing-service/units"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shadow-sm"
              >
                <FiTruck className="text-indigo-500" /> Unit
              </Link>
              <Link
                href="/invoicing-service/customers"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shadow-sm"
              >
                <FiUsers className="text-indigo-500" /> Pelanggan
              </Link>
              <Link
                href="/invoicing-service/parts"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shadow-sm"
              >
                <FiTool className="text-indigo-500" /> Part
              </Link>
              <Link
                href="/invoicing-service/packages"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shadow-sm"
              >
                <FiPackage className="text-indigo-500" /> Paket
              </Link>
              <Link
                href="/invoicing-service/laporan"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shadow-sm"
              >
                <FiBarChart2 className="text-indigo-500" /> Laporan
              </Link>
              <button
                type="button"
                onClick={exportCsv}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shadow-sm disabled:opacity-60"
              >
                <FiDownload className="text-indigo-500" />
                {isExporting ? "Mengekspor..." : "Export CSV"}
              </button>
              {canManageInvoice && (
                <Link
                  href="/invoicing-service/invoice/create"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                >
                  <FiPlus size={15} /> Buat Invoice Baru
                </Link>
              )}
            </>
          }
        />

        {/* 4-Column Responsive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Invoice"
            value={`${stats.totalCount} Faktur`}
            hint="Tercatat dalam sistem"
            icon={<FiFileText />}
            accent="indigo"
          />
          <KpiCard
            label="Estimasi Omzet"
            value={
              <span className="font-mono">{formatIDR(stats.totalRevenue)}</span>
            }
            hint="Akumulasi seluruh SPK"
            icon={<FiDollarSign />}
            accent="emerald"
            coloredValue
          />
          <KpiCard
            label="Status Lunas"
            value={`${stats.lunasCount} Faktur`}
            hint="Pembayaran selesai"
            icon={<FiCheckCircle />}
            accent="sky"
            coloredValue
          />
          <KpiCard
            label="Perlu Tindakan"
            value={`${stats.pendingCount} Pending`}
            hint="SPK atau Invoice tertunda"
            icon={<FiClock />}
            accent="amber"
            coloredValue
          />
        </div>

        {/* Filter and Search Bar (Desktop-First) */}
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Cari berdasarkan nopol kendaraan, nama perusahaan customer, atau kode paket..."
          accent="indigo"
        >
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <span>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="All">Semua Status</option>
              <option value="Lunas">Lunas</option>
              <option value="Pending">Invoice Pending</option>
              <option value="SPK Pending">SPK Pending</option>
            </select>
          </div>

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

        {statusError && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400"
          >
            {statusError}
          </div>
        )}

        {exportError && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400"
          >
            {exportError}
          </div>
        )}

        <DataTable
          isLoading={isLoading}
          loadingText="Memuat data invoice armada..."
          isEmpty={filteredInvoices.length === 0}
          emptyTitle="Tidak ada data invoice yang sesuai kriteria."
          emptyHint="Coba sesuaikan kata kunci pencarian atau ubah filter status."
          accent="indigo"
          footer={
            <PaginationControls
              currentPage={currentPage}
              hasNext={!!pagination?.next_page_url}
              onPrev={() => setCurrentPage((p) => Math.max(1, p - 1))}
              onNext={() => setCurrentPage((p) => p + 1)}
              summary={
                <>
                  Menampilkan {filteredInvoices.length} dari {invoice.length}{" "}
                  entri invoice aktif
                </>
              }
            />
          }
        >
          <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800 text-left text-sm">
            <thead className="bg-zinc-50 dark:bg-zinc-950/80 text-zinc-600 dark:text-zinc-400 text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Nomor Polisi / Armada</th>
                <th className="px-6 py-4">Tanggal SPK</th>
                <th className="px-6 py-4">Pelanggan / Perusahaan</th>
                <th className="px-6 py-4">Paket Servis</th>
                <th className="px-6 py-4">Total Biaya</th>
                <th className="px-6 py-4">Status Invoice</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filteredInvoices.map((inv) => {
                return (
                  <tr
                    key={inv.id}
                    className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 font-semibold text-xs">
                          <FiTruck size={16} />
                        </div>
                        <div>
                          <div className="font-semibold text-zinc-900 dark:text-white font-mono">
                            {inv.units?.nopol || `UNIT-${inv.id}`}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {inv.units?.tipe || "Truk Angkut"} &bull;{" "}
                            {inv.units?.driver || "Driver"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums">
                      {formatDateId(inv.tanggal)}
                      <div className="text-xs text-zinc-400 tabular-nums">
                        {formatKm(inv.kilometer || 0)} Km
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-200 line-clamp-1">
                        {inv.units?.customers?.nama_perusahaan ||
                          "Customer Umum"}
                      </div>
                      <div className="text-xs text-zinc-500 line-clamp-1">
                        PIC: {inv.units?.customers?.pic || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                        {inv.packages?.kode_packages || "ADHOC REPAIR"}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap font-mono font-semibold tabular-nums text-zinc-900 dark:text-white">
                      {formatIDR(inv.harga || 0)}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusBadge status={inv.status_invoice || "Pending"} />
                        <span className="text-xs text-zinc-400">
                          SPK: {inv.status_spk || "Pending"}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right text-xs relative">
                      <RowActions
                        label={`Aksi untuk invoice #${inv.id}`}
                        items={[
                          {
                            label: "Tinjau SPK & Invoice",
                            icon: <FiEye size={13} />,
                            href: `/invoicing-service/invoice/view?id=${inv.id}`,
                          },
                          // Edit hanya admin (Hari 16); user biasa
                          // hanya boleh lihat dan mengubah status.
                          ...(canManageInvoice
                            ? [
                                {
                                  label: "Edit Data",
                                  icon: <FiEdit2 size={13} />,
                                  href: `/invoicing-service/invoice/edit?id=${inv.id}`,
                                },
                              ]
                            : []),
                          // Aksi status (Hari 6): hanya transisi
                          // berikutnya yang diizinkan yang ditampilkan.
                          ...(nextInvoiceStatus(
                            inv.status_invoice || "Pending",
                          ) === "Lunas"
                            ? [
                                {
                                  label:
                                    statusBusyId === inv.id
                                      ? "Memproses..."
                                      : "Tandai Lunas",
                                  icon: <FiCheckCircle size={13} />,
                                  onClick: () =>
                                    changeStatus(inv, {
                                      status_invoice: "Lunas",
                                    }),
                                },
                              ]
                            : []),
                          ...(nextSpkStatus(inv.status_spk || "Pending") ===
                          "Dalam Pengerjaan"
                            ? [
                                {
                                  label:
                                    statusBusyId === inv.id
                                      ? "Memproses..."
                                      : "Mulai Pengerjaan SPK",
                                  icon: <FiPlay size={13} />,
                                  onClick: () =>
                                    changeStatus(inv, {
                                      status_spk: "Dalam Pengerjaan",
                                    }),
                                },
                              ]
                            : []),
                          ...(nextSpkStatus(inv.status_spk || "Pending") ===
                          "Selesai"
                            ? [
                                {
                                  label:
                                    statusBusyId === inv.id
                                      ? "Memproses..."
                                      : "Selesaikan SPK",
                                  icon: <FiCheckCircle size={13} />,
                                  onClick: () =>
                                    changeStatus(inv, {
                                      status_spk: "Selesai",
                                    }),
                                },
                              ]
                            : []),
                          // Hapus hanya admin (Hari 16).
                          ...(canManageInvoice
                            ? [
                                {
                                  label: "Hapus Faktur",
                                  icon: <FiTrash2 size={13} />,
                                  danger: true,
                                  onClick: () => setDeleteTarget(inv),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTable>

        {/* Riwayat aktivitas (Hari 13) — 10 entri terbaru dari `GET /api/aktivitas`. */}
        <section
          aria-label="Aktivitas terakhir"
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                <FiActivity size={17} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                  Aktivitas Terakhir
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Perubahan terbaru di sandbox invoicing. Log ini in-memory dan
                  hilang saat server restart — bukan riwayat permanen.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshActivities}
              disabled={activitiesLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors shrink-0 disabled:opacity-60"
            >
              <FiRotateCcw size={13} />
              {activitiesLoading ? "Memuat..." : "Muat ulang"}
            </button>
          </div>

          <div className="px-5 sm:px-6 py-4">
            {activitiesLoading && activities.length === 0 && (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Memuat aktivitas...
              </p>
            )}

            {activitiesError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400"
              >
                <span>{activitiesError}</span>
                <button
                  type="button"
                  onClick={refreshActivities}
                  className="font-semibold underline underline-offset-2 shrink-0"
                >
                  Coba lagi
                </button>
              </div>
            )}

            {!activitiesLoading &&
              !activitiesError &&
              activities.length === 0 && (
                <div>
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Belum ada aktivitas.
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    Buat, ubah, atau hapus customer, unit, part, paket, atau
                    invoice — perubahannya muncul di sini.
                  </p>
                </div>
              )}

            {activities.length > 0 && (
              <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {activities.map((entry, index) => {
                  const meta = ACTIVITY_ACTION_META[entry.aksi];
                  return (
                    <li
                      key={`${entry.waktu}-${entry.entitas}-${entry.id}-${index}`}
                      className="flex items-center gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.chipClass}`}
                        title={meta.label}
                        aria-label={meta.label}
                      >
                        {meta.icon}
                      </span>
                      <span className="flex-1 min-w-0 text-sm text-zinc-800 dark:text-zinc-200">
                        {entry.ringkasan}
                      </span>
                      <span className="hidden sm:inline-flex px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 shrink-0">
                        {ACTIVITY_ENTITY_LABEL[entry.entitas]}
                      </span>
                      <time
                        dateTime={entry.waktu}
                        className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap shrink-0"
                      >
                        {formatDateTimeId(entry.waktu)}
                      </time>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </main>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Invoice"
        message={
          deleteTarget
            ? `Yakin ingin menghapus Invoice #${deleteTarget.id}? Tindakan ini tidak bisa dibatalkan.`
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

export default MainPageInvoice;
