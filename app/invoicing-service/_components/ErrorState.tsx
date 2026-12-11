import Link from "next/link";
import { FiAlertCircle, FiArrowLeft, FiRefreshCw } from "react-icons/fi";

/**
 * State error bersama untuk halaman invoicing (Hari 23).
 *
 * Pola yang diseragamkan: pesan yang terlihat (`role="alert"`) + tombol
 * "Coba lagi" (bila `onRetry` diberikan — memuat ulang data yang gagal,
 * bukan sekadar kembali) + tombol "Kembali". Sebelum hari ini tiap halaman
 * edit/view hanya punya tombol kembali dan tidak ada cara mencoba lagi
 * tanpa mengetik ulang URL.
 */
type ErrorStateProps = {
  message: string;
  onRetry?: () => void;
  backHref: string;
  backLabel: string;
};

export default function ErrorState({
  message,
  onRetry,
  backHref,
  backLabel,
}: ErrorStateProps) {
  return (
    <div className="p-16 text-center text-sm text-zinc-500 flex flex-col items-center justify-center gap-2">
      <FiAlertCircle size={28} className="text-zinc-400" />
      <p
        role="alert"
        className="font-semibold text-zinc-700 dark:text-zinc-300"
      >
        {message}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition"
          >
            <FiRefreshCw /> Coba lagi
          </button>
        )}
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
        >
          <FiArrowLeft /> {backLabel}
        </Link>
      </div>
    </div>
  );
}
