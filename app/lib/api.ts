import axios, {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import {
  AUTH_COOKIE_MAX_AGE_SECONDS,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  LOGIN_PATH,
  ORBIZ_TOKEN_KEY,
} from "./route-guard";

// Key penyimpanan data user di localStorage. Konstanta key auth ini
// didefinisikan di `app/lib/route-guard.ts` (satu sumber, dipakai juga
// oleh `proxy.ts`) dan diekspor ulang dari sini supaya import yang
// sudah ada (`authContext`, halaman callback) tidak berubah.
export {
  AUTH_COOKIE_MAX_AGE_SECONDS,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  ORBIZ_TOKEN_KEY,
};

const API_BASE_URL: string = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
const SANCTUM_URL: string = process.env.NEXT_PUBLIC_SANCTUM_URL || "/api";

/**
 * Centralized Axios client untuk seluruh API calls.
 * Semua halaman CRUD WAJIB menggunakan client ini — JANGAN hardcode URL.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

/**
 * Request interceptor — inject Bearer token dari localStorage.
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error: AxiosError): Promise<never> => Promise.reject(error),
);

/**
 * Response interceptor — handle 401 Unauthorized secara global.
 */
apiClient.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => response,
  (error: AxiosError): Promise<never> => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      const requestUrl = error.config?.url ?? "";
      const isLoginRequest = requestUrl.includes("/login");
      const isOnLoginPage =
        window.location.pathname.includes(LOGIN_PATH) ||
        window.location.pathname.endsWith("/login");

      if (!isLoginRequest) {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        // Hapus juga cookie cerminnya, supaya middleware tidak lagi
        // menganggap sesi masih ada setelah token dibersihkan.
        clearAuthCookie();
        if (!isOnLoginPage) {
          window.location.href = LOGIN_PATH;
        }
      }
    }
    return Promise.reject(error);
  },
);

/**
 * Helper: Fetch CSRF cookie dari Laravel Sanctum.
 * Panggil sebelum POST/PUT/DELETE yang memerlukan CSRF protection.
 *
 * @example
 * await fetchCsrfCookie();
 * await apiClient.post('/article', data);
 */
export const fetchCsrfCookie = async (): Promise<void> => {
  await axios.get(`${SANCTUM_URL}/sanctum/csrf-cookie`, {
    withCredentials: true,
  });
};

export { API_BASE_URL, SANCTUM_URL };
/**
 * Cookie cermin token (Hari 15) — middleware tidak bisa membaca
 * `localStorage`, jadi token yang sama ditulis juga sebagai cookie
 * bernama sama (`access_token`) setiap kali sesi ditetapkan/dihapus.
 * Cookie ini sengaja BUKAN httpOnly: nilainya sama dengan yang sudah
 * tersimpan di `localStorage`, dan pemindahan ke httpOnly cookie adalah
 * pekerjaan migrasi Laravel (di luar 30 hari). Jangan dipakai untuk
 * menyimpan apa pun selain token yang sama dengan `localStorage`.
 */
export function setCookieValue(
  key: string,
  value: string,
  maxAgeSeconds: number = AUTH_COOKIE_MAX_AGE_SECONDS,
): void {
  if (typeof document === "undefined") {
    return;
  }
  document.cookie =
    `${encodeURIComponent(key)}=${encodeURIComponent(value)}` +
    `; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
}

export function clearCookieValue(key: string): void {
  if (typeof document === "undefined") {
    return;
  }
  document.cookie = `${encodeURIComponent(key)}=; path=/; max-age=0; SameSite=Lax`;
}

/** Tulis cookie cermin untuk token auth utama (`access_token`). */
export function setAuthCookie(token: string): void {
  setCookieValue(AUTH_TOKEN_KEY, token);
}

/** Hapus cookie cermin token auth utama. */
export function clearAuthCookie(): void {
  clearCookieValue(AUTH_TOKEN_KEY);
}
/**
 * Type guard error Axios — diekspor dari sini supaya halaman tidak perlu
 * `import axios` langsung (Hari 14: semua akses HTTP lewat `apiClient`).
 */
export { isAxiosError } from "axios";
export default apiClient;
