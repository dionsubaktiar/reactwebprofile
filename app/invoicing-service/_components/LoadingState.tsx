/**
 * State loading bersama untuk halaman invoicing (Hari 23).
 *
 * Satu bentuk spinner + teks, dipakai halaman edit/view dan boundary
 * `loading.tsx` segmen invoicing — sebelumnya tiap halaman menduplikasi
 * markup yang sama dengan teks berbeda.
 */
export default function LoadingState({ text }: { text: string }) {
  return (
    <div className="p-16 text-center text-sm text-zinc-500 flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      {text}
    </div>
  );
}
