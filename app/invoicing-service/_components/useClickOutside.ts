import { useEffect } from "react";
import type { RefObject } from "react";

/**
 * Hook aksesibilitas (Hari 24): panggil `onClose` saat pengguna menekan
 * Escape atau mengklik di luar elemen yang dirujuk — pola yang dipakai
 * menu kebab `RowActions` (dan dropdown apa pun yang butuh perilaku sama).
 *
 * Listener hanya aktif saat `active` true, supaya halaman tidak membayar
 * listener global untuk menu yang sedang tertutup. `mousedown` (bukan
 * `click`) dipakai agar menu menutup sebelum `click` sempat sampai ke
 * elemen di bawahnya.
 */
export default function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  onClose: () => void,
  active = true,
): void {
  useEffect(() => {
    if (!active) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [ref, onClose, active]);
}
