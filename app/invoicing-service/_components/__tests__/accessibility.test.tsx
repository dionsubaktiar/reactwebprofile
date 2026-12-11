import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import RowActions from "@/app/invoicing-service/_components/RowActions";
import SearchBar from "@/app/invoicing-service/_components/SearchBar";
import FormField from "@/app/invoicing-service/_components/FormField";

/**
 * Hari 24: aksesibilitas minimum invoicing.
 *
 * Yang dikunci test ini:
 * - `RowActions` (lewat hook `useClickOutside`): tombol kebab punya
 *   `aria-label` + `aria-expanded`, menu `role="menu"` muncul saat dibuka,
 *   Escape dan klik di luar menutup menu, klik item memanggil aksinya.
 * - `SearchBar`: input pencarian punya nama aksesibel (bukan hanya
 *   placeholder) sehingga screen reader bisa menyebutkannya.
 * - `FormField`: label terhubung ke kontrol lewat `htmlFor`–`id`, dan
 *   pesan error diumumkan lewat `role="alert"`.
 *
 * `cleanup` dipanggil eksplisit: setup Vitest repo ini hanya memuat
 * jest-dom, tanpa auto-cleanup Testing Library.
 */
afterEach(() => cleanup());

describe("RowActions", () => {
  const items = [
    { label: "Lihat Detail", onClick: vi.fn() },
    { label: "Hapus", onClick: vi.fn(), danger: true },
  ];

  function openMenu() {
    render(<RowActions items={items} label="Pilihan aksi part" />);
    const toggle = screen.getByRole("button", { name: "Pilihan aksi part" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    return toggle;
  }

  it("membuka menu dengan aria-expanded dan menutupnya dengan Escape", () => {
    const toggle = openMenu();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("menutup menu saat klik di luar", () => {
    const toggle = openMenu();
    fireEvent.mouseDown(document.body);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("klik item menu memanggil aksinya dan menutup menu", () => {
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "Lihat Detail" }));
    expect(items[0].onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("tidak menutup menu untuk tombol lain (bukan Escape)", () => {
    const toggle = openMenu();
    fireEvent.keyDown(document, { key: "Enter" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });
});

describe("SearchBar", () => {
  it("input pencarian punya nama aksesibel dari placeholder", () => {
    render(
      <SearchBar
        value=""
        onChange={() => undefined}
        placeholder="Cari part berdasarkan nama..."
      />,
    );
    expect(
      screen.getByRole("textbox", {
        name: "Cari part berdasarkan nama...",
      }),
    ).toBeInTheDocument();
  });
});

describe("FormField", () => {
  it("label terhubung ke kontrol lewat htmlFor-id", () => {
    render(
      <FormField label="Nama Part" htmlFor="nama_barang" required>
        <input id="nama_barang" type="text" />
      </FormField>,
    );
    expect(screen.getByLabelText("Nama Part *")).toHaveAttribute(
      "id",
      "nama_barang",
    );
  });

  it("pesan error diumumkan lewat role alert", () => {
    render(
      <FormField label="Harga" htmlFor="harga" error="Harga wajib diisi.">
        <input id="harga" type="number" />
      </FormField>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Harga wajib diisi.");
  });

  it("tidak ada alert bila tidak ada error", () => {
    render(
      <FormField label="Harga" htmlFor="harga">
        <input id="harga" type="number" />
      </FormField>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
