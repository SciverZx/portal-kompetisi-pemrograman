# ZCode Championship: Portal Informasi dan Pendaftaran Kegiatan Kampus

| Atribut | Keterangan |
| :--- | :--- |
| **Nama** | Putu Ananda Hary Saputra |
| **NIM** | 250040027 |
| **Kelas** | CA254 (Pengembangan Web Sisi Klien) |
| **Variasi topik** | Kompetisi pemrograman |

**URL GitHub Pages:** https://SciverZx.github.io/portal-kompetisi-pemrograman/
**Repository:** https://github.com/SciverZx/portal-kompetisi-pemrograman

## Deskripsi proyek

ZCode Championship adalah kompetisi algoritma dan pemrograman antar mahasiswa dengan format kontes ala ICPC. Situs ini menjadi pusat informasi bagi calon peserta: jadwal babak, ketentuan tim, lokasi, dan cara mendaftar. Peserta bisa mendaftarkan tim lewat form, lalu melihat data pendaftarannya di halaman peserta setelah login.

Situs dibuat sebagai proyek front-end statis dengan HTML, CSS, dan JavaScript native (ES6 modul), tanpa framework, backend, atau build tool. Data pendaftaran dan sesi login disimulasikan di browser memakai Web Storage. Tidak ada server atau basis data sungguhan.

Sesuai variasi topik untuk NIM 250040027, form pendaftaran mencatat **nama tim** dan **jumlah anggota**. Validasi membatasi jumlah anggota **1 sampai 3 orang per tim** (ketua dihitung sebagai salah satu anggota). Pesan error selalu menyebut batas ini.

Tampilan memakai gaya Material You (Material Design 3) yang ditulis sendiri dengan CSS native, dengan tema terang dan gelap, serta identitas visual papan skor kontes: tabel peringkat, balon penanda soal selesai, dan angka bergaya monospace.

## Fitur

- **Halaman informasi** (`index.html`): hero dengan papan skor contoh, deskripsi acara, kategori lomba, ketentuan tim, jadwal kegiatan, multimedia (gambar dan video), informasi pendaftaran, dan pengumuman.
- **Form pendaftaran tim** (`daftar.html`): input teks, email, telepon, angka, pilihan, radio, checkbox, dan area catatan. Kolom nama anggota tambahan muncul sesuai jumlah anggota yang dipilih.
- **Validasi sisi klien**: kolom wajib, format email, format nomor telepon Indonesia, batas 1-3 anggota, dan persetujuan syarat. Pesan error muncul di bawah field terkait dan menjelaskan cara memperbaikinya.
- **Pencegahan duplikasi dan kuota**: nama tim yang sama (tanpa membedakan huruf besar/kecil) ditolak, begitu juga pendaftaran ke kategori yang kuotanya sudah penuh.
- **Tabel data pendaftar**: data yang berhasil didaftarkan langsung tampil di tabel, tersimpan di `localStorage`, dan bisa dihapus lewat tombol hapus data demo.
- **Login simulasi**: proses login memakai `async/await` dengan jeda buatan, menghasilkan token dummy yang disimpan di `sessionStorage`, lengkap dengan logout dan penanganan sesi kosong atau kedaluwarsa.
- **Halaman peserta** (`peserta.html`): hanya bisa dibuka setelah login. Menampilkan data pendaftaran milik pengguna, ringkasan, dan filter berdasarkan kategori, babak, serta pencarian.
- **Navigasi responsif**: header tetap di atas, menu berubah jadi tombol buka-tutup di layar kecil, dan tampilan menyesuaikan lebar layar dengan Flexbox dan Grid.
- **Efek visual opsional**: penanda Rough Notation pada informasi penting dan animasi Lottie sekali saat pendaftaran berhasil. Keduanya punya fallback, sehingga fitur utama tetap jalan tanpa library.
- **Aksesibilitas dasar**: HTML semantik, label pada setiap input, atribut `aria`, indikator fokus keyboard, dan dukungan `prefers-reduced-motion`.

## Struktur folder

```
/
├── index.html          informasi kegiatan
├── daftar.html         form pendaftaran dan tabel data
├── login.html          login simulasi
├── peserta.html        halaman peserta (butuh sesi)
├── README.md
├── AGENTS.md           konteks proyek untuk agent coding
├── css/
│   └── style.css       gaya, token warna, tema, dan responsif
├── js/
│   ├── data.js         data kegiatan, kategori, dan batas anggota
│   ├── storage.js      baca/tulis Web Storage, kuota, dan duplikasi
│   ├── validation.js   aturan validasi form
│   ├── auth.js         login async/await, token dummy, logout, cek sesi
│   ├── ui.js           render ke DOM, pesan error, navbar
│   ├── annotate.js     pembungkus Rough Notation dengan fallback
│   └── main.js         penghubung event dan alur halaman
└── assets/
    ├── images/         poster-papan-skor.svg, ilustrasi-editor.svg, ilustrasi-venue.svg
    └── media/          pendaftaran-sukses.json
```

## Cara menjalankan

Tidak ada `npm`, `package.json`, atau proses build. Yang dibutuhkan hanya browser modern dan server statis, karena JavaScript memakai `<script type="module">` yang tidak bisa dimuat dari `file://`.

**Secara lokal:**
1. Buka folder proyek di VS Code, lalu jalankan ekstensi **Live Server** (klik kanan `index.html`, pilih *Open with Live Server*).
2. Atau jalankan `python -m http.server 8000` di folder proyek, lalu buka `http://localhost:8000/index.html`.

**Online:** buka URL GitHub Pages di atas.

**Alur penggunaan:**
1. Buka `index.html` untuk membaca informasi acara.
2. Buka `daftar.html`, isi form, lalu kirim. Data tampil di tabel di halaman yang sama.
3. Buka `login.html` dan masuk dengan akun demo untuk melihat halaman peserta.
4. Gunakan tombol Logout untuk mengakhiri sesi.

Pendaftaran tidak membutuhkan login. Data tersimpan per browser. Untuk mengosongkan data, pakai tombol hapus data di halaman daftar atau bersihkan lewat DevTools (Application, lalu Storage).

## Kredensial demo

| | |
| :--- | :--- |
| **Username** | `peserta` |
| **Password** | `demo123` |

Kredensial ini hanya untuk demo dan memang ditanam di kode. Jangan gunakan password pribadi.

## Penjelasan konsep web

**Browser.** Browser adalah aplikasi yang mengunduh file HTML, CSS, dan JavaScript lalu menyusunnya menjadi halaman yang bisa dilihat dan diklik. Di proyek ini browser mengurai `index.html`, menerapkan `style.css`, menjalankan modul JavaScript, membangun DOM, dan menanggapi aksi pengguna seperti klik dan pengiriman form. Browser juga menyediakan Web Storage yang dipakai untuk menyimpan data pendaftaran dan sesi login.

**Client.** Client adalah pihak yang meminta dan menampilkan sumber daya, dalam hal ini browser di perangkat pengguna. Seluruh logika proyek ini berjalan di sisi client: validasi form, penyimpanan data, simulasi login, dan penyajian tabel. Karena tidak ada backend, data pendaftaran tidak dikirim ke mana pun dan hanya ada di browser yang dipakai mendaftar.

**Server.** Server adalah komputer yang menyimpan dan mengirimkan file atau data ketika diminta client. Di proyek ini server hanya berfungsi sebagai penyaji file statis, yaitu GitHub Pages saat online dan Live Server saat lokal. Tidak ada server yang memproses pendaftaran atau memeriksa login, sehingga tidak ada autentikasi sungguhan.

**HTTP dan HTTPS.** HTTP adalah aturan komunikasi antara client dan server: browser mengirim permintaan seperti GET untuk `index.html`, lalu server membalas dengan isi file dan kode status. HTTPS adalah HTTP yang dienkripsi dengan TLS, sehingga isi komunikasi tidak mudah disadap atau diubah di perjalanan. GitHub Pages melayani situs ini lewat HTTPS, dan CDN untuk library serta font juga diakses lewat HTTPS.

**DNS.** DNS bekerja seperti buku telepon internet: ia mengubah nama domain yang mudah diingat menjadi alamat IP server. Saat URL `SciverZx.github.io` dibuka, browser lebih dulu menanyakan alamat IP-nya lewat DNS, baru kemudian melakukan permintaan HTTPS ke server GitHub Pages. Proyek ini memakai domain bawaan GitHub, jadi pengaturan DNS ditangani GitHub.

**Hosting.** Hosting adalah layanan yang menyimpan file situs di server yang selalu aktif sehingga bisa diakses publik. Situs ini memakai GitHub Pages, yang menyajikan isi repository sebagai situs statis langsung dari branch `main`. Cara ini cocok untuk proyek tanpa backend, tetapi tidak bisa menjalankan kode server atau menyimpan data pengguna.

**CORS.** CORS (Cross-Origin Resource Sharing) adalah aturan keamanan browser yang membatasi halaman untuk mengambil sumber daya dari origin lain, kecuali server tujuan mengizinkannya lewat header seperti `Access-Control-Allow-Origin`. Proyek ini tidak mengambil data dari API lain, dan semua modul JavaScript berasal dari origin yang sama, jadi tidak terkena masalah CORS. Aturan inilah yang membuat modul gagal dimuat bila halaman dibuka lewat `file://`, sehingga diperlukan server statis lokal.

## Batasan keamanan login simulasi

Login di proyek ini hanya untuk pembelajaran dan tidak aman untuk produksi:

- **Kredensial tertanam di JavaScript** sehingga siapa pun bisa membacanya lewat DevTools atau view source.
- **Token hanya string dummy** yang dibuat di browser. Tidak ada server yang menerbitkan atau memverifikasinya.
- **`sessionStorage` bisa dibaca dan diubah** pengguna lewat DevTools, jadi sesi bisa dipalsukan dengan mudah.
- **Pembatasan halaman peserta hanya di sisi client**, sehingga tidak melindungi data dari orang yang paham cara melewatinya.

Autentikasi yang aman membutuhkan backend yang memverifikasi kredensial, menyimpan hash password, dan menerbitkan token yang bisa divalidasi server.

## Penggunaan Web Storage

| Data | Penyimpanan | Alasan |
| :--- | :--- | :--- |
| Data pendaftaran tim (kunci `portal_pendaftar`) | `localStorage` | Harus tetap ada setelah browser ditutup atau halaman dimuat ulang, dan dipakai bersama di semua tab. |
| Sesi login (kunci `portal_sesi`: username, token dummy, waktu kedaluwarsa) | `sessionStorage` | Sesi sebaiknya berakhir ketika tab ditutup dan tidak tercampur dengan data pendaftaran. |

Jika data belum ada, rusak, atau sesi sudah kedaluwarsa, aplikasi mengembalikan nilai kosong dan menampilkan keadaan kosong atau mengarahkan ke halaman login, bukan error.

## Library pihak ketiga

Hanya dua library yang dipakai, keduanya untuk efek visual lewat CDN tanpa npm. Seluruh logika aplikasi (validasi, login, storage, filter, render) adalah JavaScript native. Jika CDN gagal dimuat, halaman tetap berfungsi penuh.

| Library | Versi | Dipakai untuk | Fallback |
| :--- | :--- | :--- | :--- |
| [Rough Notation](https://github.com/rough-stuff/rough-notation) (lisensi MIT) | 0.5.1 | Menandai informasi penting, seperti batas anggota, tenggat pendaftaran, dan field form yang salah. | Tidak ada penanda; konten tetap tampil. |
| [lottie-web](https://github.com/airbnb/lottie-web) (lisensi MIT) | 5.12.2 | Animasi sekali saat pendaftaran berhasil. | Ikon centang SVG statis. |

File animasi `assets/media/pendaftaran-sukses.json` dibuat sendiri untuk tugas ini. Animasi tidak berulang dan menyesuaikan `prefers-reduced-motion`.

## Skenario uji

Semua skenario diuji manual di browser. Tanda ✓ berarti hasil sesuai harapan.

| # | Skenario | Hasil yang diharapkan | Hasil |
| :-- | :--- | :--- | :--- |
| 1 | Buka `index.html` | Semua section tampil dan navigasi berfungsi tanpa scroll horizontal. | ✓ |
| 2 | Navbar di layar kecil | Menu menjadi tombol buka-tutup dan semua tautan bisa diklik. | ✓ |
| 3 | Kirim form kosong | Error muncul di bawah tiap field wajib, fokus pindah ke field pertama yang salah, data tidak tersimpan. | ✓ |
| 4 | Pilih jumlah anggota 1, 2, dan 3 | Kolom nama anggota tambahan muncul sesuai jumlah (ketua dihitung satu). | ✓ |
| 5 | Kosongkan nama anggota tambahan | Error spesifik muncul dan form tidak terkirim. | ✓ |
| 6 | Isi jumlah anggota 0, 4, 1.5, atau teks | Ditolak dengan pesan yang menyebut batas 1-3. | ✓ |
| 7 | Kirim form dengan data valid | Data tampil di tabel, pesan sukses dan animasi muncul, form dikosongkan. | ✓ |
| 8 | Daftar dengan nama tim yang sama | Ditolak karena duplikat, tanpa membedakan huruf besar/kecil. | ✓ |
| 9 | Daftar ke kategori yang kuotanya penuh | Ditolak dengan pesan kuota penuh. | ✓ |
| 10 | Muat ulang halaman setelah mendaftar | Data tetap ada di tabel. | ✓ |
| 11 | Hapus data demo | Muncul konfirmasi, lalu tabel kembali kosong dengan pesan keadaan kosong. | ✓ |
| 12 | Login dengan kolom kosong | Pesan error muncul dan tidak ada proses login. | ✓ |
| 13 | Login dengan password salah | Pesan "Username atau password salah." muncul, tombol aktif kembali, sesi tidak dibuat. | ✓ |
| 14 | Login dengan `peserta` / `demo123` | Ada jeda singkat, sesi tersimpan, lalu diarahkan ke `peserta.html`. | ✓ |
| 15 | Buka `peserta.html` tanpa login | Muncul pesan wajib login lalu diarahkan ke `login.html`. | ✓ |
| 16 | Hapus `portal_sesi` lewat DevTools lalu muat ulang `peserta.html` | Diperlakukan sebagai belum login. | ✓ |
| 17 | Buka `peserta.html` setelah login | Sapaan, info sesi, dan data pendaftaran milik pengguna tampil. | ✓ |
| 18 | Gunakan filter dan pencarian di halaman peserta | Daftar tersaring sesuai pilihan, ada pesan jika tidak ada hasil. | ✓ |
| 19 | Klik Logout | Muncul konfirmasi, sesi dihapus, diarahkan ke `login.html`. | ✓ |
| 20 | Buka `login.html` saat sudah login | Langsung diarahkan ke `peserta.html`. | ✓ |
| 21 | Tampilkan password dengan tombol mata | Isi password tampil dan tersembunyi bergantian. | ✓ |
| 22 | Navigasi dengan keyboard | Fokus terlihat jelas dan semua kontrol bisa dioperasikan. | ✓ |
| 23 | Ganti tema terang/gelap dan aktifkan *reduce motion* | Warna menyesuaikan, animasi tidak berjalan. | ✓ |
| 24 | Blokir CDN di DevTools lalu uji pendaftaran | Fitur tetap jalan, efek memakai fallback. | ✓ |
| 25 | Buka situs dari URL GitHub Pages | Semua halaman, gambar, CSS, dan JS termuat tanpa 404. | ✓ |

## Mengaktifkan GitHub Pages

1. Pastikan repository berstatus **public** dan semua file berada di branch `main`.
2. Buka **Settings**, lalu **Pages**. Pada *Build and deployment*, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
3. Tunggu proses deploy selesai, lalu buka URL situs di atas.

Semua path di proyek ini bersifat relatif, jadi situs tetap berjalan di subpath `/portal-kompetisi-pemrograman/`.

### Checklist sebelum dikumpulkan

- [x] Repository public dan README bisa dibuka
- [x] Minimal 5 commit dengan riwayat yang bertahap
- [x] GitHub Pages aktif dan semua halaman terbuka lewat HTTPS
- [x] Tabel skenario uji sudah diisi dari hasil pengujian nyata
- [x] Tidak ada password, token, atau rahasia asli di repository

## Catatan

- Seluruh data kontak panitia (email dan nomor WhatsApp) dan nama tim pada papan skor adalah **data fiktif** untuk keperluan tugas.
- Proyek ini dibuat untuk tugas mata kuliah Pengembangan Web Sisi Klien dan tidak dimaksudkan untuk penggunaan produksi.