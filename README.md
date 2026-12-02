# Portal Informasi dan Pendaftaran Kegiatan Kampus - ZCode Championship

| Atribut | Keterangan |
| :--- | :--- |
| **Nama** | Putu Ananda Hary Saputra |
| **NIM** | 250040027 |
| **Kelas** | CA254 |

---

## Deskripsi

## Fitur

## Cara Menjalankan

## Kredensial Demo

Login simulasi (TAHAP 8), hanya sisi klien, **bukan autentikasi aman produksi**:

- **Username:** `peserta`
- **Password:** `demo123`
- `login` async memakai `await delay(1000)`, menghasilkan **token dummy** + kedaluwarsa, disimpan di **`sessionStorage`** kunci `portal_sesi`.
- Setelah login, navbar menampilkan **Peserta** + **Logout**; `logout` menghapus sesi; membuka `login.html` saat sudah login mengarahkan ke `peserta.html`.
- Pendaftaran (`localStorage` `portal_pendaftar`) terpisah dari sesi.

## URL GitHub Pages

## Penjelasan Konsep Web

### Browser

### Client

### Server

### HTTP/HTTPS

### DNS

### Hosting

### CORS

## Batasan Keamanan Login Simulasi

- **Kredensial tertanam di JavaScript** dan bisa dilihat siapa saja. Demo `peserta` / `demo123` bukan secret asli.
- **Token tidak diverifikasi server**; ini hanya simulasi sisi klien, tidak ada backend/auth sungguhan.
- **`sessionStorage` bisa dibaca/diubah lewat DevTools** dan berakhir saat tab ditutup; token dummy tidak aman.
- **Bukan autentikasi aman untuk produksi.** Jangan simpan password/token/secret asli.
