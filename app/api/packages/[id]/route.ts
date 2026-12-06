import { NextRequest, NextResponse } from "next/server";
import {
  getByIdOr404,
  packagesStore,
  parsePositiveId,
  removeById,
  replaceById,
} from "../../_store";
import { validatePackage } from "../../_validate";

/**
 * Route per-paket (Hari 11) — mengikuti pola `customer/[id]/route.ts`
 * (Hari 2): GET by-id 404 bila tidak ada, PUT memvalidasi hasil gabungan
 * (kode wajib + unik, kecuali terhadap dirinya sendiri), DELETE menghapus
 * dari store. Hapus paket TIDAK menolak bila paket masih dipakai invoice —
 * invoice menyimpan salinan objek paketnya sendiri — tetapi halaman list
 * menampilkan jumlah pemakaian supaya penghapusan tidak buta (lihat
 * `app/invoicing-service/packages/page.tsx`).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numId = parsePositiveId(id);
  const found = numId === null ? null : getByIdOr404(packagesStore, numId);
  if (!found) {
    return NextResponse.json({ message: "Package not found" }, { status: 404 });
  }
  return NextResponse.json({ message: "Success", data: found });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const numId = parsePositiveId(id);
    if (numId === null) {
      return NextResponse.json(
        { message: "Package not found" },
        { status: 404 },
      );
    }
    const existing = getByIdOr404(packagesStore, numId);
    if (!existing) {
      return NextResponse.json(
        { message: "Package not found" },
        { status: 404 },
      );
    }
    const body = await request.json();
    const merged = {
      ...existing,
      kode_packages:
        body.kode_packages !== undefined
          ? String(body.kode_packages)
          : existing.kode_packages,
      nama_paket:
        body.nama_paket !== undefined
          ? String(body.nama_paket).trim() || undefined
          : existing.nama_paket,
      id: numId,
    };
    const error = validatePackage(merged, numId);
    if (error) {
      return NextResponse.json({ message: error }, { status: 400 });
    }
    const updated = replaceById(packagesStore, numId, {
      ...merged,
      kode_packages: String(merged.kode_packages).trim(),
    });
    return NextResponse.json({
      message: "Package updated successfully",
      data: updated,
    });
  } catch {
    return NextResponse.json({ message: "Failed to update" }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numId = parsePositiveId(id);
  if (numId === null || !removeById(packagesStore, numId)) {
    return NextResponse.json({ message: "Package not found" }, { status: 404 });
  }
  return NextResponse.json({ message: "Package deleted successfully" });
}
