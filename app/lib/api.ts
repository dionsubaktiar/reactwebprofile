import axios, {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

const API_BASE_URL: string = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
const SANCTUM_URL: string = process.env.NEXT_PUBLIC_SANCTUM_URL || "/api";

const AUTH_TOKEN_KEY = "access_token";
// Key penyimpanan data user di localStorage. Kedua konstanta key ini adalah
// SATU-SATUNYA sumber nama key auth — authContext dan halaman callback
// wajib memakai konstanta ini, bukan string literal sendiri.
const AUTH_USER_KEY = "authUser";
const LOGIN_PATH = "/auth-crud/login";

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

export { AUTH_TOKEN_KEY, AUTH_USER_KEY, API_BASE_URL, SANCTUM_URL };
/**
 * Type guard error Axios — diekspor dari sini supaya halaman tidak perlu
 * `import axios` langsung (Hari 14: semua akses HTTP lewat `apiClient`).
 */
export { isAxiosError } from "axios";
export default apiClient;
