"use client";

import { useEffect } from "react";
import ErrorState from "./_components/ErrorState";

/**
 * Error boundary segmen invoicing (Hari 23).
 *
 * Menangkap error render/fetch yang tidak tertangkap state error halaman
 * di bawah `/invoicing-service`. `reset()` mencoba me-render ulang
 * segmen; bila gagal lagi, pengguna tetap bisa kembali ke hub invoicing.
 */
export default function InvoicingError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Invoicing error boundary:", error);
  }, [error]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
      <ErrorState
        message="Terjadi kesalahan saat memuat halaman invoicing."
        onRetry={reset}
        backHref="/invoicing-service"
        backLabel="Kembali ke Hub Invoicing"
      />
    </main>
  );
}
