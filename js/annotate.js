// Anotasi fungsional Rough Notation (rough-notation@0.5.1); fallback no-op.
// Dipakai hemat 3-4 tempat fungsional, satu gaya, warna token CSS. Bukan hiasan judul.

const TOKEN_COLOR = {
  primary: "--primary",
  error: "--error",
  tertiary: "--tertiary",
  outline: "--outline",
  onSurface: "--on-surface"
};

/** Warna dari CSS custom properties; fallback currentColor. */
export const tokenColor = (name = "primary", fallback = "currentColor") => {
  try {
    const varName = TOKEN_COLOR[name] ?? name;
    const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    return value || fallback;
  } catch {
    return fallback;
  }
};

/** Hormati prefers-reduced-motion. */
export const reducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Library Rough Notation tersedia? */
export const hasRoughNotation = () =>
  typeof window !== "undefined" && typeof window.RoughNotation?.annotate === "function";

/** Simpan annotation per elemen. */
const annotations = new WeakMap();

/**
 * Tandai elemen fungsional. annotateEl(el,{type,color,...}).
 * Jika library gagal/tidak ada -> no-op; fitur utama tetap jalan.
 */
export const annotateEl = (el, { type = "box", color, animate, strokeWidth = 1.5, padding = 3, ...rest } = {}) => {
  if (!el || !hasRoughNotation()) return null;

  // Bersihkan anotasi lama sebelum tandai ulang.
  clearAnnotation(el);

  try {
    const annotation = window.RoughNotation.annotate(el, {
      type,
      color: color ?? tokenColor("error"),
      strokeWidth,
      padding,
      animate: animate ?? !reducedMotion(),
      ...rest
    });
    annotations.set(el, annotation);
    annotation.show();
    return annotation;
  } catch {
    return null; // fallback: tanpa anotasi
  }
};

/** Bersihkan anotasi elemen. */
export const clearAnnotation = (el) => {
  if (!el) return;
  const annotation = annotations.get(el);
  if (annotation) {
    try { annotation.hide(); annotation.remove?.(); } catch { /* abaikan */ }
    annotations.delete(el);
  }
};

/* ---------- Field error anotasi (Rough Notation fungsional) ---------- */

/** Saat validasi gagal: box; saat benar: bersihkan. */
export const annotateFieldError = (el, { color } = {}) =>
  annotateEl(el, { type: "box", color: color ?? tokenColor("error"), animate: !reducedMotion() });

export const clearFieldAnnotation = (el) => clearAnnotation(el);

/* ---------- Penanda fungsional (tidak bergantung library) ---------- */

/** Batas anggota tim + tenggat pendaftaran. */
export const annotateFunctionalTargets = () => {
  const ketentuan = document.querySelector("#judul-ketentuan")?.parentElement?.querySelector("dl.ketentuan");
  const batas = ketentuan?.querySelector("dd") ?? ketentuan?.querySelector("dt") ?? document.querySelector(".ketentuan dd");
  const tenggat = document.querySelector(".tenggat-tanggal time") ?? document.querySelector(".tenggat-tanggal");
  // `batas` anggota tim + tenggat; `field salah` ditangani di setFieldError. satu gaya `box`.
  if (batas) annotateEl(batas, { type: "box", color: tokenColor("primary"), animate: !reducedMotion() });
  if (tenggat) annotateEl(tenggat, { type: "box", color: tokenColor("primary"), animate: !reducedMotion() });
};

document.addEventListener("DOMContentLoaded", () => {
  // Tandai fungsional setelah DOM siap; no-op bila library gagal.
  if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(() => annotateFunctionalTargets());
  else annotateFunctionalTargets();
});
