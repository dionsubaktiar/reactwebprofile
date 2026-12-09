import { NextRequest, NextResponse } from "next/server";
import { denyUnlessManage } from "../_auth";
import { logActivity, nextId, packagesStore, paginate } from "../_store";
import { validatePackage } from "../_validate";
import { activitySummary } from "@/app/lib/activity";
import type { Package } from "@/app/lib/types";

export async function GET() {
  // Bentuk respons disamakan dengan resource lain:
  // `{ message, data: Paginated<Package> }` — sebelumnya `data` berisi
  // array langsung, sehingga halaman invoice/create & invoice/edit yang
  // membaca `response.data` mendapat objek, bukan array.
  //
  // Sengaja mengembalikan SEMUA paket dalam satu halaman (seperti
  // `/getunit` yang dipakai dropdown): katalog paket kecil dan dipakai
  // sebagai dropdown di form invoice. Halaman list paket (Hari 11)
  // memuat semuanya lalu memfilter + memaginasi di client, pola yang sama
  // dengan parts/units (Hari 10).
  return NextResponse.json({
    message: "Success",
    data: paginate(packagesStore, 1, Math.max(packagesStore.items.length, 1)),
  });
}

export async function POST(request: NextRequest) {
  // Hanya admin yang boleh menulis (Hari 16).
  const denied = denyUnlessManage(request);
  if (denied) return denied;
  try {
    const body = await request.json();
    const error = validatePackage(body);
    if (error) {
      return NextResponse.json({ message: error }, { status: 400 });
    }
    const namaPaket =
      typeof body.nama_paket === "string" && body.nama_paket.trim()
        ? body.nama_paket.trim()
        : undefined;
    const newPackage: Package = {
      id: nextId(packagesStore),
      kode_packages: body.kode_packages.trim(),
      nama_paket: namaPaket,
    };
    packagesStore.items.unshift(newPackage);
    // Riwayat aktivitas (Hari 13): hanya setelah create berhasil.
    logActivity({
      aksi: "buat",
      entitas: "paket",
      id: newPackage.id,
      ringkasan: activitySummary("buat", "paket", newPackage),
    });
    return NextResponse.json(
      { message: "Package created successfully", data: newPackage },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { message: "Failed to create package" },
      { status: 400 },
    );
  }
}
