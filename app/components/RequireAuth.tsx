"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/app/context/authContext";
import { canManage } from "@/app/lib/roles";
import { isWriteRoute, parentListPath } from "@/app/lib/route-guard";

/**
 * Route guard client-side (Hari 5) — lapisan kedua setelah `proxy.ts`
 * (Hari 15). Halaman yang dibungkus komponen ini hanya bisa dibuka bila
 * sudah login; bila belum, pengguna diarahkan ke /auth-crud/login.
 *
 * Middleware sudah menolak request tanpa token di server, tetapi guard
 * ini tetap dibutuhkan: ia membaca sesi dari `localStorage` (sumber yang
 * sama dengan cookie cermin middleware) dan menampilkan UI yang sesuai —
 * mis. spinner saat sesi dipulihkan — serta menutup celah bila cookie
 * cermin terhapus sementara token `localStorage` masih ada, dan sebaliknya.
 *
 * Peran (Hari 16): halaman create/edit hanya untuk admin. Pengguna biasa
 * yang membuka URL-nya langsung diarahkan ke list induknya. Ini lapisan
 * UI — penegakan yang sesungguhnya ada di route API mock (401/403),
 * sehingga menyembunyikan tombol saja tidak cukup dan sebaliknya.
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, token, isRestoringAuth } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isRestoringAuth && !token) {
      router.replace("/auth-crud/login");
    }
  }, [isRestoringAuth, token, router]);

  useEffect(() => {
    if (
      !isRestoringAuth &&
      token &&
      isWriteRoute(pathname) &&
      !canManage(user?.role)
    ) {
      router.replace(parentListPath(pathname));
    }
  }, [isRestoringAuth, token, user, pathname, router]);

  if (isRestoringAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Memeriksa sesi login...
          </p>
        </div>
      </div>
    );
  }

  if (!token) {
    return null;
  }

  // Jangan render form tulis untuk peran user selama redirect berjalan —
  // tanpa ini form sempat berkedip sebelum router.replace bekerja.
  if (isWriteRoute(pathname) && !canManage(user?.role)) {
    return null;
  }

  return <>{children}</>;
}
