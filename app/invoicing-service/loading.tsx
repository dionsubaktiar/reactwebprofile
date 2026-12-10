import LoadingState from "./_components/LoadingState";

/**
 * Loading boundary segmen invoicing (Hari 23).
 *
 * Ditampilkan App Router saat navigasi ke halaman mana pun di bawah
 * `/invoicing-service` sementara halaman itu memuat — menggantikan
 * "Loading..." polos dari `Suspense` tiap halaman.
 */
export default function InvoicingLoading() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
      <LoadingState text="Memuat invoicing..." />
    </main>
  );
}
