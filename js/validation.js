// Aturan validasi form - fungsi murni, return pesan error string atau "" (kosong = valid).
import { KATEGORI_LOMBA, KETENTUAN_ANGGOTA } from "./data.js";

/* ---------- Batas kegiatan (dari js/data.js) ---------- */
export const ANGGOTA_MIN = KETENTUAN_ANGGOTA.minAnggota ?? 1;
export const ANGGOTA_MAX = KETENTUAN_ANGGOTA.maxAnggota ?? 3;

/* ---------- Pesan error Bahasa Indonesia: spesifik + ramah (tanpa minta maaf) ---------- */
export const PESAN = {
  wajib: "Kolom ini wajib diisi.",
  namaTimKosong: "Nama tim wajib diisi. Isi nama tim kamu.",
  namaTimMin: `Nama tim minimal 3 karakter. Tulis nama tim lengkap, misalnya "Null Pointers".`,
  namaKetuaKosong: "Nama ketua tim wajib diisi.",
  namaKetuaMin: "Nama ketua tim minimal 2 karakter.",
  namaAnggotaKosong: "Nama anggota wajib diisi.",
  namaAnggotaMin: "Nama anggota minimal 2 karakter.",
  emailKosong: "Email ketua wajib diisi.",
  emailFormat: "Format email tidak benar. Contoh yang benar: nama@kampus.ac.id.",
  telponKosong: "Nomor telepon ketua wajib diisi.",
  telponFormat:
    "Format nomor telepon Indonesia tidak benar. Pakai 08xx atau +62 8xx, misalnya 0812-3456-7890 atau +628123456789.",
  kategoriKosong: "Pilih kategori lomba terlebih dahulu.",
  kategoriTidakValid: `Pilih kategori yang tersedia: ${KATEGORI_LOMBA.join(" atau ")}.`,
  babakKosong: "Pilih babak yang dituju.",
  persetujuanWajib: "Centang persetujuan syarat pendaftaran untuk melanjutkan.",
  jumlahKosong:
    `Jumlah anggota wajib diisi. Isi bilangan bulat ${ANGGOTA_MIN}–${ANGGOTA_MAX} anggota per tim.`,
  jumlahBulat:
    `Jumlah anggota harus bilangan bulat ${ANGGOTA_MIN}–${ANGGOTA_MAX} anggota per tim; tolak desimal, nol, negatif, dan teks.`,
  jumlahRentang:
    `Jumlah anggota harus ${ANGGOTA_MIN}–${ANGGOTA_MAX} anggota per tim; ketua dihitung sebagai salah satu anggota.`
};

/* ---------- Utilitas ---------- */
export const isBlank = (value) =>
  value === null ||
  value === undefined ||
  (typeof value === "string" && value.trim() === "");

/* ---------- Aturan umum ---------- */

/** Kolom wajib tidak kosong. */
export const required = (value, message = PESAN.wajib) =>
  isBlank(value) ? message : "";

/* Email: format dasar robust, Bahasa Indonesia. */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;

export const email = (value, message = PESAN.emailFormat) => {
  if (isBlank(value)) return PESAN.emailKosong;
  const s = String(value).trim();
  return EMAIL_REGEX.test(s) ? "" : message;
};

/* ---------- Nomor telepon Indonesia ---------- */

/** Normalisasi: buang spasi/-/(), ubah +62/62 -> 0. */
export const normalisasiTeleponIndonesia = (value = "") => {
  let digits = String(value).trim().replace(/[\s().-]/g, "");
  if (digits.startsWith("+62")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("62")) digits = "0" + digits.slice(2);
  return digits;
};

/* Format Indonesia: 08xxxxxxxxxx (10-13 digit) atau +62 8xx; setelah normalisasi 08 + 8-11 digit. */
export const TELPON_INDONESIA_REGEX = /^08\d{8,11}$/;

export const telponIndonesia = (value, message = PESAN.telponFormat) => {
  if (isBlank(value)) return PESAN.telponKosong;
  const raw = String(value).trim();
  // Tolak karakter selain digit/space/-/().+
  if (!/^[+0-9\s().-]+$/.test(raw)) return message;
  const normalized = normalisasiTeleponIndonesia(raw);
  return TELPON_INDONESIA_REGEX.test(normalized) ? "" : message;
};

/* ---------- Pilihan select / radio / checkbox ---------- */

/** Radio group wajib salah satu dipilih. */
export const radioWajib = (value, message = PESAN.babakKosong) =>
  isBlank(value) ? message : "";

/** Checkbox persetujuan wajib dicentang. */
export const checkboxWajib = (value, message = PESAN.persetujuanWajib) =>
  value === true ? "" : message;

/* ---------- Kategori lomba (dari js/data.js KATEGORI_LOMBA) ---------- */
export const kategoriLomba = (value) => {
  if (isBlank(value)) return PESAN.kategoriKosong;
  return KATEGORI_LOMBA.includes(String(value)) ? "" : PESAN.kategoriTidakValid;
};

/* ---------- Nama ---------- */
export const namaTim = (value) => {
  if (isBlank(value)) return PESAN.namaTimKosong;
  const s = String(value).trim();
  return s.length >= 3 ? "" : PESAN.namaTimMin;
};

export const namaKetua = (value) => {
  if (isBlank(value)) return PESAN.namaKetuaKosong;
  return String(value).trim().length >= 2 ? "" : PESAN.namaKetuaMin;
};

export const namaAnggota = (value) => {
  if (isBlank(value)) return PESAN.namaAnggotaKosong;
  return String(value).trim().length >= 2 ? "" : PESAN.namaAnggotaMin;
};

/* ---------- Jumlah anggota khusus variasi ---------- */
/**
 * Wajib; bilangan bulat; rentang KETENTUAN_ANGGOTA 1-3.
 * Tolak desimal (1.5, 2,5, 1e1), nol, negatif, teks, kosong, Infinity, NaN.
 */
export const jumlahAnggota = (
  value,
  { min = ANGGOTA_MIN, max = ANGGOTA_MAX } = {},
  message
) => {
  const rentang = message ?? `${PESAN.jumlahRentang}`;

  if (isBlank(value)) return PESAN.jumlahKosong;

  // Jangan terima boolean/array/objek.
  if (typeof value === "boolean" || typeof value === "object") return PESAN.jumlahBulat;

  let n;
  if (typeof value === "number") {
    n = value;
  } else {
    const s = String(value).trim();
    // Bilangan bulat teks; tolak "1.5", "2,5", "1e1", "+", "-", kata, dll.
    if (!/^[+-]?\d+$/.test(s)) return PESAN.jumlahBulat;
    n = Number(s);
  }

  if (!Number.isFinite(n)) return PESAN.jumlahBulat;
  if (!Number.isInteger(n)) return PESAN.jumlahBulat; // tolak desimal
  if (n < min || n > max) return rentang;
  return "";
};

/** Jumlah anggota dari data form, di-clamp 1–3 (ketua dihitung salah satu). */
export const jumlahAnggotaDariData = (data) => {
  const n = Number.parseInt(String(data?.["jumlah-anggota"] ?? ANGGOTA_MIN), 10);
  if (!Number.isFinite(n)) return ANGGOTA_MIN;
  return Math.min(ANGGOTA_MAX, Math.max(ANGGOTA_MIN, n));
};

/* ---------- Objek aturan per field + validasi semua ---------- */

/** `get` ambil nilai field dari data object (name). */
const fieldValue = (data, name) => data?.[name];

/**
 * FIELD_RULES: objek aturan per field.
 * field -> { name, label, errorId, required, validate(value, data), fieldSelector }
 */
export const FIELD_RULES = {
  "nama-tim": {
    name: "nama-tim",
    label: "Nama tim",
    errorId: "error-nama-tim",
    required: true,
    validate: (value) => namaTim(value)
  },
  "jumlah-anggota": {
    name: "jumlah-anggota",
    label: "Jumlah anggota",
    errorId: "error-jumlah-anggota",
    required: true,
    validate: (value) => jumlahAnggota(value)
  },
  kategori: {
    name: "kategori",
    label: "Kategori lomba",
    errorId: "error-kategori",
    required: true,
    validate: (value) => kategoriLomba(value)
  },
  "nama-ketua": {
    name: "nama-ketua",
    label: "Nama ketua tim",
    errorId: "error-nama-ketua",
    required: true,
    validate: (value) => namaKetua(value)
  },
  "email-ketua": {
    name: "email-ketua",
    label: "Email ketua",
    errorId: "error-email-ketua",
    required: true,
    validate: (value) => email(value)
  },
  "telepon-ketua": {
    name: "telepon-ketua",
    label: "Telepon ketua",
    errorId: "error-telepon-ketua",
    required: true,
    validate: (value) => telponIndonesia(value)
  },
  /*
   * Nama anggota tambahan mengikuti jumlah-anggota; ketua dihitung sebagai salah satu anggota.
   * jumlah-anggota=1: tidak ada nama anggota tambahan (nama ketua saja cukup).
   * jumlah-anggota=2: 1 nama anggota tambahan (nama-anggota). jumlah-anggota=3: 2 (nama-anggota + nama-anggota-2).
   */
  "nama-anggota": {
    name: "nama-anggota",
    label: "Nama anggota ke-2",
    errorId: "error-nama-anggota",
    required: false,
    validate: (value, data) => (jumlahAnggotaDariData(data) >= 2 ? namaAnggota(value) : "")
  },
  "nama-anggota-2": {
    name: "nama-anggota-2",
    label: "Nama anggota ke-3",
    errorId: "error-nama-anggota-2",
    required: false,
    validate: (value, data) => (jumlahAnggotaDariData(data) >= ANGGOTA_MAX ? namaAnggota(value) : "")
  },
  babak: {
    name: "babak",
    label: "Babak yang dituju",
    errorId: "error-babak",
    required: true,
    fieldSelector: 'input[name="babak"]',
    validate: (value) => radioWajib(value)
  },
  "persetujuan-syarat": {
    name: "persetujuan-syarat",
    label: "Persetujuan syarat",
    errorId: "error-persetujuan-syarat",
    required: true,
    fieldSelector: 'input[name="persetujuan-syarat"]',
    validate: (value) => checkboxWajib(value)
  }
  // catatan: opsional, tanpa aturan error.
};

/** Validasi satu field; return pesan error atau "". */
export const validateField = (name, value, data = {}, rules = FIELD_RULES) => {
  const rule = rules[name];
  if (!rule) return ""; // field tak dikenal / opsional
  if (rule.required) {
    const missing = required(value);
    if (missing) return rule.message ?? missing;
  }
  return rule.validate(value, data) ?? "";
};

/** Validasi semua; return { valid, errors, firstError }. `errors` map name -> pesan. */
export const validateForm = (data = {}, rules = FIELD_RULES) => {
  const errors = {};
  for (const name of Object.keys(rules)) {
    const message = validateField(name, fieldValue(data, name), data, rules);
    if (message) errors[name] = message;
  }
  const names = Object.keys(errors);
  return {
    valid: names.length === 0,
    errors,
    firstError: names.length ? names[0] : null
  };
};
