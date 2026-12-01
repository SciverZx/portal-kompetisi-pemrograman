// Data kegiatan statis ZCode Championship

export const KETENTUAN_ANGGOTA = {
  minAnggota: 1,
  maxAnggota: 3,
  pesan: "Jumlah anggota tim harus 1–3 anggota per tim; ketua dihitung sebagai salah satu anggota."
};

export const KATEGORI_LOMBA = [
  "Competitive Programming (ICPC Style)",
  "Algorithm Speedrun"
];

export const EVENTS = [
  {
    id: "technical-meeting",
    nama: "Technical Meeting & Uji Coba Sistem",
    tanggal: "2026-09-05",
    waktu: "14.00–16.00 WIB",
    lokasi: "Daring melalui Zoom Meeting dan Discord resmi panitia",
    kategori: "Technical Meeting",
    deskripsi: "Pengarahan teknis, simulasi juri online, pengecekan lingkungan pemrograman, dan pengumuman bahasa yang didukung."
  },
  {
    id: "babak-penyisihan",
    nama: "Babak Penyisihan",
    tanggal: "2026-09-12",
    waktu: "09.00–14.00 WIB",
    lokasi: "Laboratorium komputer kampus penyelenggara",
    kategori: "Penyisihan",
    kapasitas: 20,
    deskripsi: "Penyaringan 20 tim terbaik untuk babak final; peserta mengerjakan soal pada sistem juri panitia."
  },
  {
    id: "babak-final-nasional",
    nama: "Babak Final Nasional",
    tanggal: "2026-09-13",
    waktu: "08.30–13.30 WIB",
    lokasi: "Auditorium utama kampus penyelenggara",
    kategori: "Final",
    kapasitas: 20,
    deskripsi: "Pertandingan langsung lima jam penuh untuk menentukan juara dengan papan skor langsung."
  },
  {
    id: "seminar-teknologi-penganugerahan",
    nama: "Seminar Teknologi & Penganugerahan Juara",
    tanggal: "2026-09-13",
    waktu: "15.00–17.30 WIB",
    lokasi: "Auditorium utama kampus penyelenggara",
    kategori: "Seminar",
    deskripsi: "Kuliah umum industri, pengumuman peraih medali, penyerahan trofi, dan penutupan acara."
  }
];
