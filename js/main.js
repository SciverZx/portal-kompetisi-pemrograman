// Modul utama penghubung event dan alur aplikasi - TAHAP 8 login simulasi + navbar + TAHAP 7 storage.
import { FIELD_RULES, validateForm, validateField } from "./validation.js";
import { login, logout, isLoggedIn, getSession } from "./auth.js";
import {
  setFieldError,
  setFieldValid,
  clearFieldError,
  clearAllErrors,
  setFeedback,
  clearFeedback,
  renderPendaftar,
  findField,
  updateNavbar
} from "./ui.js";
import {
  getPendaftar,
  simpanPendaftar,
  hapusPendaftar,
  clearPendaftar,
  cekDuplikatDanKuota,
  registerPendaftar
} from "./storage.js";

/* Data pendaftar persisten di localStorage; tidak lagi array memori TAHAP 6. */

/* ---------- Baca nilai form (FormData) ---------- */
const readFormData = (form) => {
  const data = Object.fromEntries(new FormData(form).entries());
  // checkbox: boolean
  const persetujuan = form.querySelector('input[name="persetujuan-syarat"]');
  data["persetujuan-syarat"] = persetujuan ? persetujuan.checked === true : false;
  // radio: nilai terpilih
  const babak = form.querySelector('input[name="babak"]:checked');
  data["babak"] = babak ? babak.value : "";
  return data;
};

/* Cari elemen field untuk name/rule. */
const fieldElement = (form, name, rule = FIELD_RULES[name]) => {
  if (rule?.fieldSelector) return form.querySelector(rule.fieldSelector);
  return (
    form.querySelector(`#${name}`) ??
    form.querySelector(`[name="${name}"]`) ??
    form.querySelector(`input[name="${name}"]`) ??
    findField(form, name)
  );
};

/* Tempatkan error pada field. Untuk radio/checkbox tempel di grup. */
const errorTarget = (form, name, rule = FIELD_RULES[name]) => {
  const el = fieldElement(form, name, rule);
  if (!el) return null;
  return el;
};

/* ---------- Validasi satu field (live) ---------- */
const revalidateField = (form, name) => {
  const rule = FIELD_RULES[name];
  if (!rule) return true;
  const data = readFormData(form);
  const el = errorTarget(form, name, rule);
  const message = validateField(name, data[name], data, FIELD_RULES);
  if (message) {
    setFieldError(el, message, rule.errorId);
    return false;
  }
  // field valid: bersihkan error + (opsional) tandai valid bila terisi
  clearFieldError(el, rule.errorId);
  setFieldValid(el, rule.errorId);
  return true;
};

/* ---------- Fokus field error pertama ---------- */
const focusFirstInvalid = (form) => {
  const first = form.querySelector(".is-invalid") ?? form.querySelector('[aria-invalid="true"]');
  if (!first) return null;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  first.focus({ preventScroll: true });
  first.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
  return first;
};

/* ---------- Susun baris tabel dari data ---------- */
const toRow = (d) => ({
  namaTim: d["nama-tim"] ?? "",
  ketua: d["nama-ketua"] ?? "",
  email: d["email-ketua"] ?? "",
  telepon: d["telepon-ketua"] ?? "",
  kategori: d["kategori"] ?? "",
  jumlahAnggota: d["jumlah-anggota"] ?? "",
  babak: d["babak"] === "final" ? "Babak Final Nasional" : "Babak Penyisihan",
  catatan: d["catatan"] ?? ""
});

/* ---------- Render ulang tabel dari localStorage ---------- */
const rerenderTable = () => {
  const tbody = document.getElementById("tbody-pendaftar");
  const emptyEl = document.getElementById("kosong-data-pendaftar");
  renderPendaftar(tbody, emptyEl, getPendaftar());
};

/* ---------- Submit ---------- */
const handleSubmit = (form, feedback) => (event) => {
  event.preventDefault();
  clearFeedback(feedback);

  const data = readFormData(form);
  const { valid, errors, firstError } = validateForm(data, FIELD_RULES);

  // Tandai semua field
  clearAllErrors(form, FIELD_RULES);
  for (const [name, message] of Object.entries(errors)) {
    const rule = FIELD_RULES[name];
    setFieldError(errorTarget(form, name, rule), message, rule?.errorId);
  }
  for (const name of Object.keys(FIELD_RULES)) {
    if (!errors[name]) {
      const rule = FIELD_RULES[name];
      setFieldValid(errorTarget(form, name, rule), rule?.errorId);
    }
  }

  if (!valid) {
    setFeedback(feedback, `Ada ${Object.keys(errors).length} kolom yang perlu diperbaiki. Periksa pesan error di bawah field.`, "error");
    focusFirstInvalid(form);
    // bersihkan .is-valid yang tidak relevan saat ada error lain
    if (firstError) { /* noop */ }
    return;
  }

  // TAHAP 7: cegah nama tim duplikat (case-insensitive) + kuota penuh berdasarkan data tersimpan.
  const row = toRow(data);
  const existing = getPendaftar();
  const cek = cekDuplikatDanKuota(row, existing);
  if (!cek.ok) {
    setFeedback(feedback, cek.message, "error");
    setFieldError(errorTarget(form, "nama-tim", FIELD_RULES["nama-tim"]), cek.message, FIELD_RULES["nama-tim"].errorId);
    focusFirstInvalid(form);
    return;
  }

  // Valid + lolos duplikat/kuota: simpan ke localStorage + id unik + timestamp.
  const saved = simpanPendaftar(row);
  if (!saved.ok) {
    setFeedback(feedback, "Pendaftaran tidak dapat disimpan di perangkat ini. Periksa pengaturan penyimpanan browser.", "error");
    return;
  }

  form.reset();
  clearAllErrors(form, FIELD_RULES);

  const ringkas =
    `Tim "${saved.record.namaTim}" berhasil didaftarkan. ` +
    `Kategori: ${saved.record.kategori}. ` +
    `Jumlah anggota: ${saved.record.jumlahAnggota}. ` +
    `Ketua: ${saved.record.ketua}. ` +
    `Babak: ${saved.record.babak}.`;
  setFeedback(feedback, ringkas, "success");

  rerenderTable();
};

/* ---------- Inisialisasi ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form-daftar");
  const feedback = document.getElementById("feedback");

  // TAHAP 8: navbar Login/Peserta+Logout di semua halaman + login + peserta.
  navRender = initNav();
  initLogin();
  initPeserta();

  if (!form) return;

  // TAHAP 7: render tabel otomatis dari localStorage saat halaman dimuat.
  rerenderTable();

  // Tombol "Hapus semua data demo" dengan konfirmasi.
  const hapusSemua = document.getElementById("hapus-semua-data");
  hapusSemua?.addEventListener("click", () => {
    if (getPendaftar().length === 0) {
      setFeedback(feedback, "Belum ada pendaftar untuk dihapus.", "error");
      return;
    }
    const yakin = window.confirm("Hapus semua data pendaftaran demo? Data di perangkat ini tidak dapat dikembalikan.");
    if (!yakin) return;
    clearPendaftar();
    setFeedback(feedback, "Semua data pendaftaran demo dihapus.", "success");
    rerenderTable();
  });

  // Submit
  form.addEventListener("submit", handleSubmit(form, feedback));

  // Validasi langsung: input + blur + change
  for (const name of Object.keys(FIELD_RULES)) {
    const rule = FIELD_RULES[name];
    const selector = rule.fieldSelector ?? `[name="${name}"]`;
    form.querySelectorAll(selector).forEach((el) => {
      el.addEventListener("input", () => revalidateField(form, name));
      el.addEventListener("blur", () => revalidateField(form, name));
      el.addEventListener("change", () => revalidateField(form, name));
    });
  }
});

/* ================= TAHAP 8: Login simulasi + navbar ================= */

/* Navbar auth di semua halaman. */
const initNav = () => {
  const navAuth = document.getElementById("nav-auth") ??
    document.querySelector("header nav .nav-aksi:last-child");
  const render = () => updateNavbar(isLoggedIn(), navAuth, { onLogout: handleLogout });
  render();
  return render;
};

let navRender = null;

/* Logout handler. */
const handleLogout = (event) => {
  event?.preventDefault?.();
  logout();
  navRender?.();
  window.location.href = "login.html";
};

/* Login page. */
const initLogin = () => {
  const form = document.getElementById("form-login");
  const loginFeedback = document.getElementById("feedback-login") ?? document.getElementById("login-error");
  const statusEl = document.getElementById("login-status") ?? document.getElementById("login-loading");
  const submitBtn = document.getElementById("login-submit") ?? form?.querySelector("[type=submit]");

  // Sudah login & membuka login.html -> arahkan ke peserta.html.
  if (isLoggedIn() && form) {
    window.location.replace("peserta.html");
    return;
  }
  if (!form) return;

  const usernameEl = form.querySelector("#username") ?? form.querySelector('[name="username"]');
  const passwordEl = form.querySelector("#password") ?? form.querySelector('[name="password"]');

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFeedback(loginFeedback);
    if (statusEl) { statusEl.textContent = ""; statusEl.hidden = false; }

    const username = usernameEl?.value ?? "";
    const password = passwordEl?.value ?? "";

    // Validasi minimal field kosong
    if (!username.trim() || !password) {
      setFeedback(loginFeedback, "Username dan password wajib diisi.", "error");
      (username.trim() ? passwordEl : usernameEl)?.focus();
      return;
    }

    // Loading: nonaktifkan tombol + aria-busy
    if (submitBtn) { submitBtn.disabled = true; submitBtn.setAttribute("aria-disabled", "true"); }
    form.setAttribute("aria-busy", "true");
    if (statusEl) statusEl.textContent = "Memproses... masuk.";
    if (submitBtn) submitBtn.dataset.originalText = submitBtn.textContent;
    if (submitBtn) submitBtn.textContent = "Memproses...";

    try {
      await login(username, password); // async/await; auth.login memakai await delay(~1000ms)
      setFeedback(loginFeedback, "Login berhasil. Mengalihkan ke halaman peserta...", "success");
      if (statusEl) statusEl.textContent = "Login berhasil.";
      navRender?.();
      window.location.href = "peserta.html"; // redirect sukses
    } catch (error) {
      setFeedback(loginFeedback, error?.message ?? "Login gagal. Periksa username dan password.", "error");
      if (statusEl) statusEl.textContent = "";
      // noop
    } finally {
      // Re-enable tombol + clear loading
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.setAttribute("aria-disabled", "false");
        submitBtn.textContent = submitBtn.dataset.originalText ?? "Masuk";
      }
      form.setAttribute("aria-busy", "false");
    }
  });
};

/* Halaman peserta. */
const initPeserta = () => {
  const page = document.getElementById("peserta");
  if (!page) return;
  // Harus login; kalau belum -> login.html.
  if (!isLoggedIn()) {
    window.location.replace("login.html");
    return;
  }
  const session = getSession();
  const info = document.getElementById("peserta-sesi");
  if (info && session) {
    info.textContent = `Sesi aktif untuk ${session.username}. Kedaluwarsa ${new Date(session.expiresAt).toLocaleString("id-ID")}.`;
  }
  const logoutBtn = document.getElementById("logout-peserta");
  logoutBtn?.addEventListener("click", handleLogout);
};

