"use client";

import { useState } from "react";
import apiClient, { fetchCsrfCookie, isAxiosError } from "@/app/lib/api";
import {
  STATUS_PERKAWINAN_OPTIONS,
  validateKonsumenForm,
} from "@/app/lib/pengajuan-form";
import SubPageHeader from "@/app/components/SubPageHeader";
import FormField, {
  formControlClass,
} from "@/app/invoicing-service/_components/FormField";
import { useRouter } from "next/navigation";
import { FiUserPlus } from "react-icons/fi";

const STATUS_LABELS: Record<
  (typeof STATUS_PERKAWINAN_OPTIONS)[number],
  string
> = {
  Single: "Belum Menikah (Single)",
  Married: "Menikah (Married)",
  Divorced: "Cerai (Divorced)",
};

const CreateKonsumenPage = () => {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    nama: "",
    nik: "",
    tanggal_lahir: "",
    status_perkawinan: "Single",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({ ...prevData, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      username: formData.username.trim(),
      email: formData.email.trim(),
      nama: formData.nama.trim(),
      nik: formData.nik.trim(),
      tanggal_lahir: formData.tanggal_lahir.trim(),
      status_perkawinan: formData.status_perkawinan.trim(),
    };
    const validationError = validateKonsumenForm(payload);
    if (validationError) {
      setError(validationError);
      return;
    }
    setIsSubmitting(true);
    setError(null);

    try {
      await fetchCsrfCookie();
      await apiClient.post("/bcaregister", payload);
      router.push("/pengajuan-kredit");
    } catch (err) {
      if (isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message));
      } else {
        setError(
          "Gagal mendaftarkan konsumen. Periksa data isian lalu coba lagi.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans antialiased">
      <SubPageHeader
        title="Registrasi Konsumen"
        subtitle="Pendaftaran data identitas pemohon kredit"
        backUrl="/pengajuan-kredit"
      />

      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-8">
          <div className="flex items-center gap-3 pb-5 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <FiUserPlus className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                Data Identitas Pemohon
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Sesuai dengan Kartu Tanda Penduduk (KTP) resmi
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-rose-50 p-4 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Nama Lengkap (KTP)"
                htmlFor="konsumen-nama"
                required
              >
                <input
                  id="konsumen-nama"
                  type="text"
                  name="nama"
                  required
                  placeholder="Contoh: Dion Subaktiar"
                  value={formData.nama}
                  onChange={handleChange}
                  className={formControlClass()}
                />
              </FormField>

              <FormField
                label="Nomor Induk Kependudukan (NIK)"
                htmlFor="konsumen-nik"
                required
              >
                <input
                  id="konsumen-nik"
                  type="text"
                  name="nik"
                  required
                  inputMode="numeric"
                  maxLength={16}
                  placeholder="16 digit nomor KTP"
                  value={formData.nik}
                  onChange={handleChange}
                  className={formControlClass()}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Username Akun"
                htmlFor="konsumen-username"
                required
              >
                <input
                  id="konsumen-username"
                  type="text"
                  name="username"
                  required
                  placeholder="dionsubaktiar"
                  value={formData.username}
                  onChange={handleChange}
                  className={formControlClass()}
                />
              </FormField>

              <FormField label="Alamat Email" htmlFor="konsumen-email" required>
                <input
                  id="konsumen-email"
                  type="email"
                  name="email"
                  required
                  placeholder="dion@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className={formControlClass()}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Tanggal Lahir" htmlFor="konsumen-dob" required>
                <input
                  id="konsumen-dob"
                  type="date"
                  name="tanggal_lahir"
                  required
                  value={formData.tanggal_lahir}
                  onChange={handleChange}
                  className={formControlClass()}
                />
              </FormField>

              <FormField
                label="Status Perkawinan"
                htmlFor="konsumen-status"
                required
              >
                <select
                  id="konsumen-status"
                  name="status_perkawinan"
                  value={formData.status_perkawinan}
                  onChange={handleChange}
                  className={formControlClass()}
                >
                  {STATUS_PERKAWINAN_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {isSubmitting ? "Menyimpan Data..." : "Registrasi Konsumen"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default CreateKonsumenPage;
