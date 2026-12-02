// Baca/tulis Web Storage - pendaftaran persisten + kuota/duplikat.

// Data pendaftaran memakai localStorage karena harus bertahan setelah browser ditutup.
// (sesi login pada TAHAP 8 akan memakai sessionStorage supaya berakhir saat tab ditutup.)
import { EVENTS, KATEGORI_LOMBA } from "./data.js";

/* Kunci storage konstan + key API. */
export const PENDAFTAR_KEY = "portal_pendaftar";
export const STORAGE_KEY = PENDAFTAR_KEY;

/* Kuota tim per kategori lomba; kosong = tidak dibatasi. (EVENTS.kapasitas = kuota per babak.) */
export const KUOTA_KATEGORI = {};
/* Kuota tim per babak; diambil dari js/data.js EVENTS.kapasitas bila ada. */
export const KUOTA_BABAK = {
  penyisihan: 20,
  final: 20
};

/* ---------- Storage aman ---------- */
const getStorage = () => {
  try {
    return window.localStorage;
  } catch {
    return null; // storage tidak tersedia (mode privat, diblokir, dsb.)
  }
};

const safeJsonParse = (raw, fallback = []) => {
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback; // JSON rusak
  }
};

const writePendaftar = (rows) => {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(PENDAFTAR_KEY, JSON.stringify(rows));
    return true;
  } catch {
    return false; // quota storage penuh / tidak tersedia
  }
};

/* ---------- ID + timestamp ---------- */
export const buatId = () => {
  try {
    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  } catch { /* fallback */ }
  return `pendaftar-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const normalisasiNamaTim = (value) =>
  String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/* ---------- API wajib ---------- */

/** Ambil semua pendaftar. Kondisi kosong/rusak -> array kosong. */
export const getPendaftar = () => {
  const storage = getStorage();
  if (!storage) return [];
  let raw;
  try {
    raw = storage.getItem(PENDAFTAR_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  const parsed = safeJsonParse(raw, []);
  return Array.isArray(parsed) ? parsed : [];
};

/** Simpan satu pendaftar + append; tambahkan id unik + timestamp. return { ok, record, pendaftar }. */
export const simpanPendaftar = (data = {}) => {
  const rows = getPendaftar();
  const record = {
    ...data,
    id: data.id ?? buatId(),
    timestamp: data.timestamp ?? new Date().toISOString(),
    createdAt: data.createdAt ?? data.timestamp ?? new Date().toISOString()
  };
  const pendaftar = [...rows, record];
  const ok = writePendaftar(pendaftar);
  return { ok, record, pendaftar: ok ? pendaftar : rows };
};

/** Hapus satu pendaftar berdasarkan id (opsional). return sisa array. */
export const hapusPendaftar = (id) => {
  const pendaftar = getPendaftar().filter((row) => row.id !== id);
  writePendaftar(pendaftar);
  return pendaftar;
};

/** Hapus semua pendaftar. */
export const clearPendaftar = () => {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.removeItem(PENDAFTAR_KEY);
    return true;
  } catch {
    return false;
  }
};

/* ---------- Kebutuhan khusus yang bergantung data tersimpan ---------- */

/** Cek nama tim duplikat tanpa membedakan huruf besar/kecil. */
export const isNamaTimDuplikat = (namaTim, pendaftar = getPendaftar()) => {
  const target = normalisasiNamaTim(namaTim);
  if (!target) return false;
  return pendaftar.some((row) => normalisasiNamaTim(row.namaTim ?? row["nama-tim"]) === target);
};

/** Kuota tim per kategori lomba (KUOTA_KATEGORI; default null = tidak dibatasi). */
export const getKuotaKategori = (kategori) => {
  if (!kategori) return null;
  if (Object.prototype.hasOwnProperty.call(KUOTA_KATEGORI, kategori)) return KUOTA_KATEGORI[kategori];
  const lower = String(kategori).trim().toLowerCase();
  const key = Object.keys(KUOTA_KATEGORI).find((k) => k.trim().toLowerCase() === lower);
  return key ? KUOTA_KATEGORI[key] : null;
};

/** Kuota tim per babak (EVENTS.kapasitas; default KUOTA_BABAK; null = tidak dibatasi). */
export const getKuotaBabak = (babak) => {
  if (!babak) return null;
  const b = String(babak).trim().toLowerCase();
  // kategori kegiatan relevan dari js/data.js EVENTS
  const event =
    EVENTS.find((e) => e.id === `babak-${b}` || e.id === `babak-${b === "final" ? "final-nasional" : b}`) ??
    EVENTS.find((e) => String(e.kategori).toLowerCase() === (b === "final" ? "final" : "penyisihan"));
  if (event && typeof event.kapasitas === "number") return event.kapasitas;
  if (Object.prototype.hasOwnProperty.call(KUOTA_BABAK, b)) return KUOTA_BABAK[b];
  return null;
};

/** Hitung pendaftar untuk kategori (+babak opsional). */
export const hitungKategori = (kategori, pendaftar = getPendaftar(), babak = null) => {
  const kat = normalisasiNamaTim(kategori);
  return pendaftar.filter((row) => {
    const rk = normalisasiNamaTim(row.kategori ?? row["kategori"]);
    if (rk !== kat) return false;
    if (babak == null) return true;
    return String(row.babak ?? "") === String(babak);
  }).length;
};

/**
 * Cek kapasitas. return "" (masih ada tempat) atau pesan error.
 * Kuota per kategori lomba diprioritaskan; fallback kuota per babak EVENTS.
 */
export const checkKuotaKategori = (kategori, pendaftar = getPendaftar(), babak = null) => {
  const kuotaKategori = getKuotaKategori(kategori);
  if (kuotaKategori != null) {
    const terisi = hitungKategori(kategori, pendaftar);
    if (terisi >= kuotaKategori) {
      return `Kuota kategori ${kategori} sudah penuh (${kuotaKategori} tim). Pilih kategori lain atau hubungi panitia.`;
    }
    return "";
  }
  const kuotaBabak = getKuotaBabak(babak);
  if (kuotaBabak != null && babak != null) {
    const terisiBabak = pendaftar.filter((row) => String(row.babak ?? "") === String(babak)).length;
    if (terisiBabak >= kuotaBabak) {
      return `Kuota ${babak === "final" ? "Babak Final Nasional" : "Babak Penyisihan"} sudah penuh (${kuotaBabak} tim).`;
    }
  }
  return "";
};

/**
 * Validasi khusus TAHAP 7: duplikat nama tim + kuota. return { ok, message }.
 */
export const cekDuplikatDanKuota = (row = {}, pendaftar = getPendaftar()) => {
  const namaTim = row.namaTim ?? row["nama-tim"] ?? "";
  if (isNamaTimDuplikat(namaTim, pendaftar)) {
    return { ok: false, message: `Nama tim "${namaTim}" sudah dipakai. Pilih nama tim lain; pemeriksaan tidak membedakan huruf besar/kecil.` };
  }
  const kategori = row.kategori ?? row["kategori"] ?? "";
  const babak = row.babak ?? null;
  const kuota = checkKuotaKategori(kategori, pendaftar, babak);
  if (kuota) return { ok: false, message: kuota };
  return { ok: true, message: "" };
};

/**
 * Simpan bila lolos duplikat + kuota (tidak mengubah data jika ditolak).
 */
export const registerPendaftar = (row = {}) => {
  const pendaftar = getPendaftar();
  const cek = cekDuplikatDanKuota(row, pendaftar);
  if (!cek.ok) return { ok: false, message: cek.message, pendaftar, record: null };
  return { ...simpanPendaftar(row), message: "" };
};

/* Kategori dari js/data.js; re-export untuk pemakaian. */
export { KATEGORI_LOMBA };
