// Render ke DOM: pesan error per field, feedback, tabel pendaftar (XSS-safe).

/* ---------- Pesan error per field ---------- */

/** Cari elemen field berdasarkan id atau name. */
export const findField = (root, name) => {
  const scope = root ?? document;
  return (
    scope.querySelector(`#${CSS.escape(name)}`) ??
    scope.querySelector(`[name="${name}"]`) ??
    scope.querySelector(`input[name="${name}"]`) ??
    null
  );
};

/** Cari elemen error (small.error) untuk field. */
export const findErrorEl = (field, errorId) => {
  if (errorId) return document.getElementById(errorId);
  const describedBy = field?.getAttribute?.("aria-describedby");
  if (describedBy) {
    const id = describedBy.split(/\s+/).find((token) => token.startsWith("error-"));
    if (id) return document.getElementById(id);
  }
  return null;
};

/** Tandai invalid: class is-invalid, aria-invalid=true, isi pesan error. */
export const setFieldError = (field, message, errorId) => {
  if (!field) return;
  field.classList.add("is-invalid");
  field.classList.remove("is-valid");
  field.setAttribute("aria-invalid", "true");
  const err = findErrorEl(field, errorId);
  if (err) {
    err.textContent = message; // textContent: anti-XSS
    err.classList.add("is-error");
  }
};

/** Tandai valid: class is-valid, aria-invalid=false, kosongkan pesan. */
export const setFieldValid = (field, errorId) => {
  if (!field) return;
  field.classList.remove("is-invalid");
  field.classList.add("is-valid");
  field.setAttribute("aria-invalid", "false");
  const err = findErrorEl(field, errorId);
  if (err) {
    err.textContent = "";
    err.classList.remove("is-error");
  }
};

/** Hapus pesan error + state. */
export const clearFieldError = (field, errorId) => {
  if (!field) return;
  field.classList.remove("is-invalid");
  field.removeAttribute("aria-invalid");
  const err = findErrorEl(field, errorId);
  if (err) {
    err.textContent = "";
    err.classList.remove("is-error");
  }
};

/** Bersihkan semua error di form. */
export const clearAllErrors = (form, rules = {}) => {
  if (!form) return;
  form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
  form.querySelectorAll(".is-valid").forEach((el) => el.classList.remove("is-valid"));
  form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  form.querySelectorAll(".error").forEach((el) => { el.textContent = ""; });
  for (const rule of Object.values(rules)) {
    const err = rule?.errorId ? document.getElementById(rule.errorId) : null;
    if (err) { err.textContent = ""; err.classList.remove("is-error"); }
  }
};

/* ---------- Feedback #feedback ---------- */

export const clearFeedback = (feedbackEl) => {
  if (!feedbackEl) return;
  feedbackEl.textContent = "";
  feedbackEl.classList.remove("is-success", "is-error");
  feedbackEl.removeAttribute("role");
};

/** type: "success" | "error". */
export const setFeedback = (feedbackEl, message, type = "success") => {
  if (!feedbackEl) return;
  feedbackEl.textContent = message;
  feedbackEl.classList.toggle("is-success", type === "success");
  feedbackEl.classList.toggle("is-error", type === "error");
  feedbackEl.setAttribute("role", type === "error" ? "alert" : "status");
};

/* ---------- Navbar auth (TAHAP 8) ---------- */

/**
 * Update navbar: "Login" bila belum login; "Peserta" + "Logout" bila sudah.
 * `navAuthEl` biasanya <li id="nav-auth">. Aman XSS.
 */
export const updateNavbar = (isLoggedIn, navAuthEl, { onLogout } = {}) => {
  if (!navAuthEl) return;
  navAuthEl.textContent = ""; // clear

  if (isLoggedIn) {
    const peserta = document.createElement("a");
    peserta.className = "nav-login";
    peserta.href = "peserta.html";
    peserta.textContent = "Peserta";

    const logoutBtn = document.createElement("button");
    logoutBtn.type = "button";
    logoutBtn.className = "btn-outlined nav-logout";
    logoutBtn.id = "nav-logout";
    logoutBtn.textContent = "Logout";

    navAuthEl.append(peserta, document.createTextNode(" "), logoutBtn);
    if (onLogout) logoutBtn.addEventListener("click", onLogout);
  } else {
    const loginLink = document.createElement("a");
    loginLink.className = "nav-login";
    loginLink.href = "login.html";
    loginLink.textContent = "Login";
    navAuthEl.append(loginLink);
  }
};

/* ---------- XSS-safe ---------- */

/** Escape HTML untuk template literal innerHTML. */
export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/* ---------- Render tabel pendaftar ---------- */

const cell = (value, { num = false } = {}) =>
  `<td${num ? ' class="num"' : ""}>${escapeHtml(value)}</td>`;

/** baris pendaftar -> <tr> string; semua data di-escape. */
export const renderPendaftarRow = (row = {}) => {
  const {
    namaTim = "", ketua = "", email = "", telepon = "",
    kategori = "", jumlahAnggota = "", babak = ""
  } = row;
  return `<tr>${cell(namaTim)}${cell(ketua)}${cell(email)}${cell(telepon)}${cell(kategori)}${cell(jumlahAnggota, { num: true })}${cell(babak)}</tr>`;
};

/**
 * Render tabel pendaftar.
 * tbody: <tbody>; emptyEl: pesan "belum ada data"; rows: array.
 */
export const renderPendaftar = (tbody, emptyEl, rows = []) => {
  if (!tbody) return;
  const list = Array.isArray(rows) ? rows : [];
  // Cara aman: bangun DOM, bukan injeksi teks mentah. Tetap escape untuk template.
  tbody.innerHTML = list.map(renderPendaftarRow).join("");
  if (emptyEl) {
    emptyEl.hidden = list.length > 0;
    if (list.length === 0) emptyEl.textContent = "Belum ada pendaftar. Daftarkan tim untuk menampilkan data di sini.";
  }
};
