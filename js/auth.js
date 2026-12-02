// Login async/await, logout, cek sesi - simulasi sisi klien (BUKAN autentikasi aman produksi).

// Sesi memakai sessionStorage karena harus hilang saat tab ditutup,
// tidak bertahan seperti localStorage pendaftaran, dan hanya per-tab.
// Token dummy disimpan di sessionStorage, dapat dibaca/diubah via DevTools; server tidak memverifikasi.
// Kredensial demo tertanam di JS dan bisa dilihat siapa saja; ini hanya demo kuliah, bukan keamanan produksi.
// Data pendaftaran (TAHAP 7) tetap localStorage; kedaluwarsa token diperiksa di sini.
export const SESSION_KEY = "portal_sesi";
export const DEMO_CREDENTIALS = Object.freeze({
  username: "peserta",
  password: "demo123" // token/dummy only; bukan secret asli
});

/* Kedaluwarsa token sesi simulasi (ms). */
export const SESSION_TTL_MS = 60 * 60 * 1000; // 1 jam

/* ---------- Storage aman ---------- */
const getSessionStorage = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null; // storage tidak tersedia
  }
};

const safeJsonParse = (raw, fallback = null) => {
  try {
    return JSON.parse(raw) ?? fallback;
  } catch {
    return fallback; // JSON rusak
  }
};

/* ---------- delay ---------- */
/** Fungsi tunda berbasis Promise. */
export const delay = (ms = 0) =>
  new Promise((resolve) => setTimeout(resolve, Math.max(0, Number(ms) || 0)));

/* ---------- Token dummy ---------- */
const randomPart = () => {
  try {
    const bytes = new Uint8Array(16);
    (globalThis.crypto ?? {}).getRandomValues?.(bytes);
    if (bytes.some(Boolean)) return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  } catch { /* fallback */ }
  try {
    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  } catch { /* fallback */ }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
};

/** Token dummy sederhana base64 + acak + waktu kedaluwarsa; TIDAK diverifikasi server. */
export const createDummyToken = (username, expiresAt) => {
  const payload = `${username}.${Date.now()}.${randomPart()}.${expiresAt}`;
  let base64;
  try {
    base64 = btoa(unescape(encodeURIComponent(payload)));
  } catch {
    base64 = btoa(payload);
  }
  return `dummy.${base64}`;
};

/* ---------- Login / logout / sesi ---------- */

/**
 * async login: simulasi permintaan server ~1000ms.
 * Cocokkan kredensial demo; menghasilkan token dummy + expiresAt; simpan sessionStorage.
 * Gagal -> throw Error berpesan jelas.
 */
export async function login(username, password) {
  const user = String(username ?? "").trim();
  const pass = String(password ?? "");

  if (!user || !pass) {
    throw new Error("Username dan password wajib diisi.");
  }

  await delay(1000); // simulasi permintaan ke server

  if (user !== DEMO_CREDENTIALS.username || pass !== DEMO_CREDENTIALS.password) {
    throw new Error("Username atau password salah. Periksa kredensial demo: username peserta, password demo123.");
  }

  const expiresAt = Date.now() + SESSION_TTL_MS;
  const session = {
    username: user,
    token: createDummyToken(user, expiresAt),
    expiresAt,
    loginAt: new Date().toISOString(),
    role: "peserta"
  };

  const storage = getSessionStorage();
  if (!storage) {
    throw new Error("Penyimpanan sesi tidak tersedia di browser ini.");
  }
  try {
    storage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    throw new Error("Gagal menyimpan sesi. Periksa pengaturan penyimpanan browser.");
  }
  return session;
}

/** Hapus sesi. */
export function logout() {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.removeItem(SESSION_KEY);
  } catch { /* abaikan */ }
}

/** Ambil sesi; aman terhadap kosong/rusak/kedaluwarsa -> null. */
export function getSession() {
  const storage = getSessionStorage();
  if (!storage) return null;
  let raw;
  try {
    raw = storage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  const session = safeJsonParse(raw, null);
  if (!session || typeof session !== "object") return null;
  if (typeof session.token !== "string" || session.token === "") return null;
  const expiresAt = Number(session.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    // kedaluwarsa -> bersihkan + null
    try { storage.removeItem(SESSION_KEY); } catch { /* abaikan */ }
    return null;
  }
  return session;
}

/** Sudah login? token ada + belum kedaluwarsa + storage aman. */
export function isLoggedIn() {
  return getSession() !== null;
}

export default { delay, login, logout, getSession, isLoggedIn, createDummyToken, SESSION_KEY, DEMO_CREDENTIALS };
