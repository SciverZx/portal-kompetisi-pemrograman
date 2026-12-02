// Baca/tulis Web Storage - pendaftaran persisten + kuota/duplikat.

// Data pendaftaran memakai localStorage karena harus bertahan setelah browser ditutup.
// Sesi login terpisah di js/auth.js memakai sessionStorage supaya berakhir saat tab ditutup.
import { EVENTS, KATEGORI_LOMBA } from "./data.js";

/* Kunci storage konstan + key API. */
export const PENDAFTAR_KEY = "portal_pendaftar";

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

/** Pemilik pendaftaran: username (pemilik) dulu, fallback email; case-insensitive. */
export const pemilikPendaftar = (row = {}) =>
  String(
    row.pemilik ??
    row.pemilikUsername ??
    row.owner ??
    row.username ??
    row["nama-pemilik"] ??
    row.email ??
    row["email-ketua"] ??
    row.pemilikEmail ??
    ""
  ).trim().toLowerCase();

/** Ambil pendaftar milik pengguna (username/email); data lama tanpa pemilik tidak dianggap milik user. */
export const getPendaftarMilik = (usernameOrEmail, pendaftar = getPendaftar(), extraIdentifiers = []) => {
  const ids = [usernameOrEmail, ...extraIdentifiers]
    .filter((v) => v != null && String(v).trim() !== "")
    .map((v) => String(v).trim().toLowerCase());
  if (ids.length === 0) return [];
  return pendaftar.filter((row) => ids.includes(pemilikPendaftar(row)));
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
  // Cocokkan nilai mentah ("final"/"penyisihan") + label ("Babak Final Nasional"/"Babak Penyisihan").
  const isFinal = b === "final" || b.includes("final");
  const key = isFinal ? "final" : "penyisihan";
  const kategoriNama = isFinal ? "final" : "penyisihan";
  // kategori kegiatan relevan dari js/data.js EVENTS
  const event =
    EVENTS.find((e) => e.id === `babak-${b}` || e.id === `babak-${isFinal ? "final-nasional" : "penyisihan"}`) ??
    EVENTS.find((e) => String(e.kategori).toLowerCase() === kategoriNama);
  if (event && typeof event.kapasitas === "number") return event.kapasitas;
  if (Object.prototype.hasOwnProperty.call(KUOTA_BABAK, key)) return KUOTA_BABAK[key];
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
    const babakNorm = String(babak).trim().toLowerCase();
    const terisiBabak = pendaftar.filter((row) => String(row.babak ?? "").trim().toLowerCase() === babakNorm).length;
    if (terisiBabak >= kuotaBabak) {
      const namaBabak = babakNorm.includes("final") ? "Babak Final Nasional" : "Babak Penyisihan";
      return `Kuota ${namaBabak} sudah penuh (${kuotaBabak} tim).`;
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

/* Kategori dari js/data.js; re-export untuk pemakaian. */
export { KATEGORI_LOMBA };
