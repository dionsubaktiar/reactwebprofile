import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ErrorState from "@/app/invoicing-service/_components/ErrorState";
import LoadingState from "@/app/invoicing-service/_components/LoadingState";
import InvoicingError from "@/app/invoicing-service/error";
import GlobalError from "@/app/error";
import InvoicingLoading from "@/app/invoicing-service/loading";

/**
 * Hari 23: loading & error boundary yang konsisten.
 *
 * Yang dikunci test ini:
 * - `ErrorState` menampilkan pesan + tombol "Kembali", dan tombol
 *   "Coba lagi" hanya ada bila `onRetry` diberikan, lalu memanggilnya.
 * - `LoadingState` menampilkan teks yang diberikan.
 * - Boundary `error.tsx` (invoicing + global) menampilkan pesan dan
 *   memanggil `reset` saat "Coba lagi" diklik.
 * - Boundary `loading.tsx` invoicing me-render.
 *
 * `cleanup` dipanggil eksplisit: setup Vitest repo ini hanya memuat
 * jest-dom, tanpa auto-cleanup Testing Library — tanpa ini render antar
 * test menumpuk di `document.body` dan `getByRole` menemukan ganda.
 */
afterEach(() => cleanup());

describe("ErrorState", () => {
  it("menampilkan pesan, tombol kembali, dan tombol coba lagi yang memanggil onRetry", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        message="Gagal memuat data unit."
        onRetry={onRetry}
        backHref="/invoicing-service/units"
        backLabel="Kembali ke Daftar Unit"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Gagal memuat data unit.",
    );
    const backLink = screen.getByRole("link", {
      name: "Kembali ke Daftar Unit",
    });
    expect(backLink).toHaveAttribute("href", "/invoicing-service/units");

    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("tidak menampilkan tombol coba lagi bila onRetry tidak diberikan", () => {
    render(
      <ErrorState
        message="ID unit tidak valid."
        backHref="/invoicing-service/units"
        backLabel="Kembali ke Daftar Unit"
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Coba lagi" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Kembali ke Daftar Unit" }),
    ).toBeInTheDocument();
  });
});

describe("LoadingState", () => {
  it("menampilkan teks loading yang diberikan", () => {
    render(<LoadingState text="Memuat detail unit..." />);
    expect(screen.getByText("Memuat detail unit...")).toBeInTheDocument();
  });
});

describe("error boundary invoicing", () => {
  it("menampilkan pesan dan memanggil reset saat coba lagi diklik", () => {
    const reset = vi.fn();
    render(<InvoicingError error={new Error("boom")} reset={reset} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Terjadi kesalahan saat memuat halaman invoicing.",
    );
    expect(
      screen.getByRole("link", { name: "Kembali ke Hub Invoicing" }),
    ).toHaveAttribute("href", "/invoicing-service");

    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});

describe("error boundary global", () => {
  it("menampilkan pesan dan memanggil reset saat coba lagi diklik", () => {
    const reset = vi.fn();
    render(<GlobalError error={new Error("boom")} reset={reset} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Terjadi kesalahan saat memuat halaman ini.",
    );
    expect(
      screen.getByRole("link", { name: "Kembali ke Beranda" }),
    ).toHaveAttribute("href", "/");

    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});

describe("loading boundary invoicing", () => {
  it("me-render teks memuat invoicing", () => {
    render(<InvoicingLoading />);
    expect(screen.getByText("Memuat invoicing...")).toBeInTheDocument();
  });
});
