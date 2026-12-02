// Modul utama penghubung event dan alur aplikasi - TAHAP 6 validasi + tampilan data (memori).
import { FIELD_RULES, validateForm, validateField } from "./validation.js";
import {
  setFieldError,
  setFieldValid,
  clearFieldError,
  clearAllErrors,
  setFeedback,
  clearFeedback,
  renderPendaftar,
  findField
} from "./ui.js";

/* Data pendaftar hanya di memori; penyimpanan localStorage TAHAP 7. */
const dataPendaftar = [];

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

/* ---------- Render ulang tabel ---------- */
const rerenderTable = () => {
  const tbody = document.getElementById("tbody-pendaftar");
  const emptyEl = document.getElementById("kosong-data-pendaftar");
  renderPendaftar(tbody, emptyEl, dataPendaftar);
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

  // Valid: tambahkan ke array memori, kosongkan form, feedback sukses ringkas, render tabel.
  const row = toRow(data);
  dataPendaftar.push(row);

  form.reset();
  clearAllErrors(form, FIELD_RULES);

  const ringkas =
    `Tim "${row.namaTim}" berhasil didaftarkan. ` +
    `Kategori: ${row.kategori}. ` +
    `Jumlah anggota: ${row.jumlahAnggota}. ` +
    `Ketua: ${row.ketua}. ` +
    `Babak: ${row.babak}.`;
  setFeedback(feedback, ringkas, "success");

  rerenderTable();
};

/* ---------- Inisialisasi ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form-daftar");
  const feedback = document.getElementById("feedback");
  if (!form) return;

  // Tabel awal: "belum ada data"
  rerenderTable();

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
