// Modul utama penghubung event dan alur aplikasi - TAHAP 10 fitur khusus + login + storage.
import { FIELD_RULES, validateForm, validateField } from "./validation.js";
import { KATEGORI_LOMBA, KETENTUAN_ANGGOTA } from "./data.js";
import { login, logout, isLoggedIn, getSession } from "./auth.js";
import {
  setFieldError,
  setFieldValid,
  clearFieldError,
  clearAllErrors,
  setFeedback,
  clearFeedback,
  renderPendaftar,
  renderPendaftarPeserta,
  findField,
  updateNavbar,
  escapeHtml
} from "./ui.js";
import {
  getPendaftar,
  simpanPendaftar,
  clearPendaftar,
  cekDuplikatDanKuota,
  getPendaftarMilik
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
  const { valid, errors } = validateForm(data, FIELD_RULES);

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
    return;
  }

  // TAHAP 7: cegah nama tim duplikat (case-insensitive) + kuota penuh berdasarkan data tersimpan.
  // Hubungkan pendaftaran dengan pengguna; simpan pemilik (username sesi, fallback email ketua).
  const session = getSession();
  const row = {
    ...toRow(data),
    pemilik: session?.username ?? data["email-ketua"] ?? "",
    pemilikUsername: session?.username ?? "",
    pemilikEmail: session?.email ?? data["email-ketua"] ?? ""
  };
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
  playSuccessAnimation(feedback); // Lottie sekali; fallback centang SVG; teks sukses tetap

  rerenderTable();
};

/* ================= TAHAP 10b: Lottie sukses sekali + fallback ================= */

const SUCCESS_ANIMATION = "assets/media/pendaftaran-sukses.json";

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const STATIC_CHECK_SVG =
  '<svg class="lottie-fallback-check" viewBox="0 0 24 24" width="28" height="28" role="img" aria-hidden="true" focusable="false">' +
  '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"></circle>' +
  '<path d="M7 12.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>' +
  "</svg>";

/** Animasi sukses Lottie sekali di #feedback; fallback centang SVG statis; teks sukses tetap. */
const playSuccessAnimation = (feedbackEl) => {
  if (!feedbackEl) return;

  // holder + fallback statis selalu ada
  let holder = feedbackEl.querySelector(".lottie-sukses");
  if (!holder) {
    holder = document.createElement("span");
    holder.className = "lottie-sukses lottie-holder";
    holder.setAttribute("aria-hidden", "true");
    feedbackEl.appendChild(holder);
  }
  holder.hidden = false;
  holder.innerHTML = STATIC_CHECK_SVG; // fallback awal; diganti Lottie bila berhasil

  // Lottie tidak tersedia -> centang statis (fitur tetap jalan)
  if (typeof window.lottie === "undefined" || typeof window.lottie.loadAnimation !== "function") {
    return;
  }

  try {
    const reduced = prefersReducedMotion();
    holder.innerHTML = ""; // kosongkan fallback; Lottie akan render

    const animation = window.lottie.loadAnimation({
      container: holder,
      renderer: "svg",
      loop: false, // sekali; tidak berulang
      autoplay: !reduced, // reduced-motion: jangan mainkan, langsung frame akhir
      name: "pendaftaran-sukses",
      path: SUCCESS_ANIMATION
    });

    if (reduced) {
      // frame akhir saja
      animation.addEventListener("DOMLoaded", () => {
        try { animation.goToAndStop(Math.max(0, animation.totalFrames - 1), true); } catch { /* abaikan */ }
      });
    }

    animation.addEventListener("data_failed", () => { holder.innerHTML = STATIC_CHECK_SVG; }); // fallback bila JSON gagal
    animation.addEventListener("error", () => { holder.innerHTML = STATIC_CHECK_SVG; });
  } catch {
    holder.innerHTML = STATIC_CHECK_SVG; // fallback jika lottie gagal
  }
};

/* ================= Nama anggota dinamis mengikuti #jumlah-anggota (1–3; ketua salah satu) ================= */

/* Jumlah anggota dari field, di-clamp 1–3. */
const jumlahAnggotaTerpilih = () => {
  const raw = Number.parseInt(document.getElementById("jumlah-anggota")?.value ?? "1", 10);
  if (!Number.isFinite(raw)) return 1;
  return Math.min(3, Math.max(1, raw));
};

/*
 * Sesuaikan kolom nama anggota tambahan:
 * jumlah-anggota=1 -> hanya nama ketua (#nama-ketua); tidak ada nama-anggota.
 * jumlah-anggota=2 -> 1 field nama-anggota; jumlah-anggota=3 -> 2 field (nama-anggota + nama-anggota-2).
 */
const syncNamaAnggota = () => {
  const jumlah = jumlahAnggotaTerpilih();

  const aturField = (fieldId, inputId, errorId, show) => {
    const field = document.getElementById(fieldId);
    const input = document.getElementById(inputId);
    if (field) field.hidden = !show;
    if (!input) return;
    input.disabled = !show;
    input.required = show;
    // bersihkan error/valid saat field disembunyikan
    if (!show) {
      input.value = "";
      clearFieldError(input, errorId);
      input.classList.remove("is-valid");
      input.removeAttribute("aria-invalid");
    }
  };

  aturField("field-nama-anggota", "nama-anggota", "error-nama-anggota", jumlah >= 2);
  aturField("field-nama-anggota-2", "nama-anggota-2", "error-nama-anggota-2", jumlah >= 3);
};

/* ---------- Inisialisasi ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form-daftar");
  const feedback = document.getElementById("feedback");

  // TAHAP 8: navbar Login/Peserta+Logout di semua halaman + login + peserta.
  navRender = initNav();
  initLogin();
  initPeserta();
  renderKategoriOptions(); // TAHAP 10: pilihan kategori dari js/data.js KATEGORI_LOMBA

  if (!form) return;

  // TAHAP 7: render tabel otomatis dari localStorage saat halaman dimuat.
  rerenderTable();

  // Tombol "Hapus semua data" dengan konfirmasi.
  const hapusSemua = document.getElementById("hapus-semua-data");
  hapusSemua?.addEventListener("click", () => {
    if (getPendaftar().length === 0) {
      setFeedback(feedback, "Belum ada pendaftar untuk dihapus.", "error");
      return;
    }
    const yakin = window.confirm("Hapus semua data pendaftaran? Data di perangkat ini tidak dapat dikembalikan.");
    if (!yakin) return;
    clearPendaftar();
    setFeedback(feedback, "Semua data pendaftaran dihapus.", "success");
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

  // Nama anggota dinamis: sesuaikan jumlah kolom saat #jumlah-anggota berubah.
  const jumlahAnggotaEl = document.getElementById("jumlah-anggota");
  jumlahAnggotaEl?.addEventListener("change", syncNamaAnggota);
  jumlahAnggotaEl?.addEventListener("input", syncNamaAnggota);
  syncNamaAnggota(); // keadaan awal (default jumlah-anggota=1 -> hanya nama ketua)
});

/* ================= TAHAP 10: render pilihan kategori dari js/data.js + filter + ringkasan ================= */

/* Render <option> kategori dari KATEGORI_LOMBA; fallback manual tetap ada. */
const renderKategoriOptions = () => {
  const selects = [
    document.getElementById("kategori"),
    document.getElementById("filter-kategori")
  ].filter(Boolean);
  if (!KATEGORI_LOMBA.length) return;

  const kategoriSelect = document.getElementById("kategori");
  if (kategoriSelect) {
    const current = kategoriSelect.value;
    kategoriSelect.innerHTML = `<option value="">Pilih kategori lomba</option>${KATEGORI_LOMBA
      .map((k) => `<option value="${k.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")}">${k.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</option>`)
      .join("")}`;
    kategoriSelect.value = KATEGORI_LOMBA.includes(current) ? current : "";
  }

  const filterSelect = document.getElementById("filter-kategori");
  if (filterSelect) {
    const current = filterSelect.value;
    filterSelect.innerHTML = `<option value="">Semua kategori</option>${KATEGORI_LOMBA
      .map((k) => `<option value="${k.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")}">${k.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</option>`)
      .join("")}`;
    filterSelect.value = current;
  }
};

/* ================= TAHAP 8: Login simulasi + navbar ================= */

/* ---------- Validasi inline login (tambahan; tidak mengubah alur auth) ---------- */
/* Username: wajib; minimal 3 karakter; maksimal 60 (mengikuti atribut field). */
const cekUsernameLogin = (value) => {
  const s = String(value ?? "").trim();
  if (!s) return "Username wajib diisi.";
  if (s.length < 3) return "Username minimal 3 karakter.";
  if (s.length > 60) return "Username maksimal 60 karakter.";
  return "";
};

/* Password: wajib; minimal 4 karakter (mengikuti atribut field). */
const cekPasswordLogin = (value) => {
  const s = String(value ?? "");
  if (!s) return "Password wajib diisi.";
  if (s.length < 4) return "Password minimal 4 karakter.";
  return "";
};

/* Tandai field inline: error -> setFieldError; valid -> clearFieldError. */
const tandaiFieldLogin = (field, pesan, errorId) => {
  if (!field) return;
  if (pesan) setFieldError(field, pesan, errorId);
  else clearFieldError(field, errorId);
};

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
  // Konfirmasi logout; hapus sesi (sessionStorage) -> login.html.
  const yakin = window.confirm("Keluar dari halaman peserta? Sesi kamu akan dihapus.");
  if (!yakin) return;
  logout(); // auth.logout menghapus sessionStorage portal_sesi
  navRender?.();
  window.location.href = "login.html?msg=logged-out";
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
  const passwordToggle = document.getElementById("password-toggle");

  /* Validasi inline di bawah input; muncul setelah blur atau submit. Nama field tidak berubah. */
  const revalidasiUsername = () =>
    tandaiFieldLogin(usernameEl, cekUsernameLogin(usernameEl?.value), "error-username");
  const revalidasiPassword = () =>
    tandaiFieldLogin(passwordEl, cekPasswordLogin(passwordEl?.value), "error-password");

  usernameEl?.addEventListener("blur", revalidasiUsername);
  passwordEl?.addEventListener("blur", revalidasiPassword);

  /* Tombol show/hide password di dalam input; toggle type + aria; tidak mengubah nama field. */
  passwordToggle?.addEventListener("click", () => {
    if (!passwordEl) return;
    const tampilkan = passwordEl.type === "password";
    passwordEl.type = tampilkan ? "text" : "password";
    passwordToggle.setAttribute("aria-pressed", tampilkan ? "true" : "false");
    passwordToggle.setAttribute("aria-label", tampilkan ? "Sembunyikan password" : "Tampilkan password");
    const ikonMata = passwordToggle.querySelector(".ikon-mata");
    const ikonMataTertutup = passwordToggle.querySelector(".ikon-mata-tertutup");
    if (ikonMata) ikonMata.hidden = tampilkan;
    if (ikonMataTertutup) ikonMataTertutup.hidden = !tampilkan;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFeedback(loginFeedback);
    if (statusEl) { statusEl.textContent = ""; statusEl.hidden = false; }

    const username = usernameEl?.value ?? "";
    const password = passwordEl?.value ?? "";

    // Validasi inline pada submit; blokir bila kosong/format salah.
    const uErr = cekUsernameLogin(username);
    const pErr = cekPasswordLogin(password);
    tandaiFieldLogin(usernameEl, uErr, "error-username");
    tandaiFieldLogin(passwordEl, pErr, "error-password");

    if (uErr || pErr) {
      setFeedback(loginFeedback, uErr || pErr, "error");
      (uErr ? usernameEl : passwordEl)?.focus();
      return;
    }

    // Loading: nonaktifkan tombol + aria-busy (spinner CSS memakai aria-busy; tidak mengubah teks logic)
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
      // status dibersihkan; tombol aktif kembali di finally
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

/* ================= TAHAP 9: Halaman peserta + guard sesi + data milik pengguna ================= */

const formatWaktu = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString("id-ID");
};

const setText = (id, value) => {
  const el = document.getElementById(id);
  if (el) el.textContent = value ?? "-";
};

/* State peserta TAHAP 9/10. */
let pendaftarSaya = [];

/* Filter state. */
let filterState = { kategori: "", babak: "", cari: "" };

/* TAHAP 10: filter dinamis + ringkasan + render. Array method filter/map/reduce. */
const pendaftarTersaring = () => {
  const { kategori, babak, cari } = filterState;
  const q = cari.trim().toLowerCase();
  return pendaftarSaya.filter((row) => {
    const katOk = !kategori || (row.kategori ?? "") === kategori;
    const babakOk = !babak || (row.babak ?? "") === babak;
    const cariOk = !q || String(row.namaTim ?? row["nama-tim"] ?? "").toLowerCase().includes(q);
    return katOk && babakOk && cariOk;
  });
};

/* Ringkasan kompetisi pemrograman. */
const ringkasan = (rows) => {
  const totalTim = rows.length;
  const totalAnggota = rows.reduce((sum, row) => sum + (Number.parseInt(row.jumlahAnggota ?? row["jumlah-anggota"] ?? 0, 10) || 0), 0);
  const perKategori = KATEGORI_LOMBA.map((kategori) => ({
    kategori,
    jumlah: rows.filter((row) => row.kategori === kategori).length
  })).filter((item) => item.jumlah > 0);
  const rataAnggota = totalTim ? (totalAnggota / totalTim) : 0;
  return { totalTim, totalAnggota, perKategori, rataAnggota };
};

const renderRingkasan = (rows) => {
  const r = ringkasan(rows);
  setText("ringkasan-total-tim", r.totalTim);
  setText("ringkasan-total-anggota", r.totalAnggota);
  setText("ringkasan-rata-anggota", Number.isInteger(r.rataAnggota) ? r.rataAnggota : r.rataAnggota.toFixed(2));
  const list = document.getElementById("ringkasan-kategori");
  if (list) {
    list.innerHTML = r.perKategori.map((item) => `<li class="chip">${escapeHtml(item.kategori)}: ${item.jumlah}</li>`).join("");
  }
};

const renderPeserta = () => {
  const tersaring = pendaftarTersaring();
  renderPendaftarPeserta(
    document.getElementById("tbody-peserta"),
    document.getElementById("kosong-peserta"),
    tersaring,
    document.getElementById("peserta-daftar-cta"),
    document.querySelector("#peserta-data .table-wrap")
  );
  renderRingkasan(pendaftarSaya); // ringkasan dari data milik user, bukan hasil filter
  const status = document.getElementById("filter-status");
  const total = pendaftarSaya.length;
  if (status) {
    status.textContent = tersaring.length === 0
      ? (total === 0 ? "Belum ada data pendaftaran." : "Tidak ada hasil. Ubah atau reset filter.")
      : `${tersaring.length} dari ${total} tim ditampilkan.`;
  }
  // empty state filter khusus
  const emptyEl = document.getElementById("kosong-peserta");
  if (emptyEl && total > 0 && tersaring.length === 0) {
    emptyEl.hidden = false;
    emptyEl.textContent = "Tidak ada hasil. Ubah atau reset filter.";
    document.querySelector("#peserta-data .table-wrap")?.setAttribute("hidden", "");
  }
};

const attachFilterListeners = () => {
  const kategoriEl = document.getElementById("filter-kategori");
  const babakEl = document.getElementById("filter-babak");
  const cariEl = document.getElementById("cari-tim");
  const resetBtn = document.getElementById("reset-filter");
  const update = () => {
    filterState = {
      kategori: kategoriEl?.value ?? "",
      babak: babakEl?.value ?? "",
      cari: cariEl?.value ?? ""
    };
    renderPeserta();
  };
  kategoriEl?.addEventListener("change", update);
  babakEl?.addEventListener("change", update);
  cariEl?.addEventListener("input", update);
  resetBtn?.addEventListener("click", () => {
    if (kategoriEl) kategoriEl.value = "";
    if (babakEl) babakEl.value = "";
    if (cariEl) cariEl.value = "";
    update();
  });
};

/* Halaman peserta; async; konten hidden sampai sesi dicek. */
const initPeserta = async () => {
  const page = document.getElementById("peserta");
  if (!page) return;

  const loading = document.getElementById("peserta-loading");
  const guard = document.getElementById("peserta-guard");
  const content = document.getElementById("peserta-content");
  const guardMsg = document.getElementById("peserta-guard-msg");
  const guardNote = document.getElementById("peserta-guard-note");
  const loginNow = document.getElementById("peserta-login-now");

  // Konten peserta tidak boleh sempat tampil sebelum pengecekan.
  content?.setAttribute("hidden", "");
  guard?.setAttribute("hidden", "");
  page.setAttribute("aria-busy", "true");
  if (loading) { loading.hidden = false; loading.textContent = "Memeriksa sesi..."; }

  await Promise.resolve(); // tunggu satu tick agar DOM siap + async guard

  // isLoggedIn/getSession aman terhadap kosong/rusak/kedaluwarsa.
  const session = isLoggedIn() ? getSession() : null;

  if (!session) {
    // Guard sesi: tidak ada sesi / kedaluwarsa / rusak.
    if (loading) loading.hidden = true;
    if (guard) guard.hidden = false;
    if (guardMsg) guardMsg.textContent = "Silakan login terlebih dahulu. Sesi tidak ditemukan atau sudah kedaluwarsa.";
    content?.setAttribute("hidden", "");
    page.setAttribute("aria-busy", "false");

    // Jeda singkat + tombol; redirect ke login.html.
    const redirect = () => window.location.replace("login.html?reason=login-required&next=peserta.html");
    loginNow?.addEventListener("click", (e) => { e.preventDefault(); redirect(); }, { once: true });
    if (guardNote) guardNote.textContent = "Mengalihkan ke halaman login...";
    window.setTimeout(redirect, 1500); // jeda singkat; ada tombol Masuk
    return;
  }

  // Sesi valid: sapaan + info sesi + data pendaftaran milik user.
  if (loading) loading.hidden = true;
  guard?.setAttribute("hidden", "");
  content?.removeAttribute("hidden");
  page.setAttribute("aria-busy", "false");

  const username = session.username ?? "peserta";
  const sapaan = document.getElementById("peserta-sapaan");
  if (sapaan) sapaan.innerHTML = `<strong>Halo, ${escapeHtml(username)}</strong>`;
  setText("sesi-username", username);
  setText("sesi-login-at", formatWaktu(session.loginAt));
  setText("sesi-expires-at", formatWaktu(session.expiresAt));

  // Pendaftaran peserta dari localStorage milik username sesi (fallback email).
  pendaftarSaya = getPendaftarMilik(
    username,
    undefined,
    [session.email, session.username].filter(Boolean)
  );

  renderKategoriOptions();
  renderPeserta();
  attachFilterListeners();

  // Logout: konfirmasi + hapus sesi + redirect.
  document.getElementById("logout-peserta")?.addEventListener("click", handleLogout);
};

/* Escape teks memakai escapeHtml dari ui.js (hindari duplikasi). */

