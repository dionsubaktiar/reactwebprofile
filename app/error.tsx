"use client";

import { useEffect } from "react";
import ErrorState from "./invoicing-service/_components/ErrorState";

/**
 * Error boundary global (Hari 23).
 *
 * Menangkap error di luar segmen invoicing. `reset()` mencoba me-render
 * ulang; bila gagal lagi, pengguna tetap bisa kembali ke beranda.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-100 transition-colors pb-16">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <ErrorState
          message="Terjadi kesalahan saat memuat halaman ini."
          onRetry={reset}
          backHref="/"
          backLabel="Kembali ke Beranda"
        />
      </main>
    </div>
  );
}
