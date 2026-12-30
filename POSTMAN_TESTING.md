# Panduan Test Postman — Agenda Kantor

Dokumen ini berisi skenario pengujian endpoint backend Agenda Kantor menggunakan Postman.

> Endpoint aplikasi menggunakan autentikasi session Laravel dan mengembalikan response Inertia/redirect, bukan REST API JSON murni. Jalankan request login terlebih dahulu dan pastikan cookie session tersimpan di Postman.

## 1. Persiapan

### Jalankan aplikasi

```bash
php artisan migrate:fresh --seed
php artisan queue:work
php artisan serve
```

Jika frontend juga ingin dijalankan:

```bash
npm run dev
```

### Environment Postman

Buat environment baru dengan variabel berikut:

| Variabel       | Contoh nilai             | Keterangan                             |
| -------------- | ------------------------ | -------------------------------------- |
| `base_url`     | `http://127.0.0.1:8000`  | URL Laravel                            |
| `email`        | `sekretaris@example.com` | Nilai `AGENDA_USER_EMAIL` di `.env`    |
| `password`     | `password`               | Nilai `AGENDA_USER_PASSWORD` di `.env` |
| `activity_id`  | `1`                      | Isi setelah melihat daftar kegiatan    |
| `employee_id`  | `1`                      | Isi setelah melihat daftar pegawai     |
| `recipient_id` | `1`                      | Isi setelah melihat detail kegiatan    |

Gunakan URL berikut pada request:

```text
{{base_url}}
```

## 2. Autentikasi

### 2.1 Ambil halaman login dan CSRF cookie

**Request**

```http
GET {{base_url}}/
```

**Ekspektasi**

- Status `200`.
- Halaman login tampil.
- Cookie session Laravel tersimpan.

Postman perlu menyimpan cookie dari response ini. Jika aplikasi menggunakan CSRF cookie, gunakan nilai cookie tersebut pada header `X-XSRF-TOKEN` untuk request berikutnya.

### 2.2 Login sebagai Sekretaris

**Request**

```http
POST {{base_url}}/login
```

**Headers**

```http
Accept: text/html, application/xhtml+xml
Content-Type: application/x-www-form-urlencoded
X-Requested-With: XMLHttpRequest
```

**Body — x-www-form-urlencoded**

| Key        | Value          |
| ---------- | -------------- |
| `email`    | `{{email}}`    |
| `password` | `{{password}}` |
| `remember` | `1`            |
|

**Ekspektasi**

- Status `302`.
- Redirect ke `/dashboard`.
- Cookie session tetap tersimpan.
- Request berikutnya tidak lagi diarahkan ke `/login`.

### 2.3 Logout

**Request**

```http
POST {{base_url}}/logout
```

**Ekspektasi**

- Status `302`.
- Session autentikasi dihapus.
- Request ke endpoint terlindungi kembali diarahkan ke `/login`.

## 3. Dashboard

### 3.1 Dashboard bulan berjalan

```http
GET {{base_url}}/dashboard
```

**Ekspektasi**

- Status `200`.
- Props Inertia memuat `dashboard.summary`, `dashboard.weekly`, dan `dashboard.activities`.
- Setelah seeder dijalankan, total kegiatan sekitar `47`.

### 3.2 Filter periode

Periode yang didukung:

- `minggu_ini`
- `bulan_ini`
- `tahun_ini`

```http
GET {{base_url}}/dashboard?periode=bulan_ini
GET {{base_url}}/dashboard?periode=minggu_ini
GET {{base_url}}/dashboard?periode=tahun_ini
```

### 3.3 Filter kategori dan pencarian

Kategori database menggunakan nilai berikut:

- `kunjungan`
- `permintaan_layanan`
- `koordinasi`

```http
GET {{base_url}}/dashboard?kategori=kunjungan
GET {{base_url}}/dashboard?q=Rapat
GET {{base_url}}/dashboard?kategori=koordinasi&q=Ruang
```

Filter tanggal:

```http
GET {{base_url}}/dashboard?dari=2026-12-01&sampai=2026-12-31
```

### 3.4 Pagination dashboard

```http
GET {{base_url}}/dashboard?page=2
GET {{base_url}}/dashboard?kategori=kunjungan&page=2
```

## 4. Pegawai

### 4.1 Daftar pegawai

```http
GET {{base_url}}/employees
```

Pencarian:

```http
GET {{base_url}}/employees?q=Hendra
```

Pagination:

```http
GET {{base_url}}/employees?page=2
```

### 4.2 Tambah pegawai

**Request**

```http
POST {{base_url}}/employees
```

**Headers**

```http
Content-Type: application/x-www-form-urlencoded
X-Requested-With: XMLHttpRequest
```

**Body — x-www-form-urlencoded**

| Key              | Contoh                 |
| ---------------- | ---------------------- |
| `nama`           | `Pegawai Test Postman` |
| `jabatan`        | `Analis Administrasi`  |
| `nomor_whatsapp` | `0812-9999-8888`       |
| `is_active`      | `1`                    |

**Ekspektasi**

- Status `302`.
- Nomor `0812-9999-8888` dinormalisasi menjadi format `6281299998888`.
- Pegawai baru muncul pada `GET /employees`.

### 4.3 Ubah pegawai

```http
PUT {{base_url}}/employees/{{employee_id}}
```

**Body — x-www-form-urlencoded**

| Key              | Contoh                         |
| ---------------- | ------------------------------ |
| `nama`           | `Pegawai Test Postman Updated` |
| `jabatan`        | `Pengelola Data`               |
| `nomor_whatsapp` | `6281299998888`                |
| `is_active`      | `1`                            |

### 4.4 Hapus pegawai

```http
DELETE {{base_url}}/employees/{{employee_id}}
```

**Ekspektasi**

- Status `302`.
- Pegawai tidak lagi muncul pada daftar.
- Sebaiknya hapus pegawai test saja, bukan pegawai yang dipakai seeder kegiatan.

## 5. Kegiatan

### 5.1 Halaman form kegiatan

```http
GET {{base_url}}/activities/create
```

**Ekspektasi**

- Status `200`.
- Props Inertia memuat `formPage.employees`.
- Hanya pegawai aktif yang dikirim ke form.

### 5.2 Daftar kegiatan

```http
GET {{base_url}}/activities
```

Pencarian dan pagination:

```http
GET {{base_url}}/activities?q=koordinasi
GET {{base_url}}/activities?page=2
```

### 5.3 Simpan kegiatan dan penerima

**Request**

```http
POST {{base_url}}/activities
```

**Headers**

```http
Content-Type: application/x-www-form-urlencoded
X-Requested-With: XMLHttpRequest
```

**Body — x-www-form-urlencoded**

| Key              | Contoh                             |
| ---------------- | ---------------------------------- |
| `kategori`       | `kunjungan`                        |
| `nama_kegiatan`  | `Test kegiatan dari Postman`       |
| `tempat`         | `Ruang Rapat Lt. 2`                |
| `waktu_kegiatan` | `2026-12-20 09:00`                 |
| `catatan`        | `Kegiatan dibuat untuk pengujian.` |
| `employee_ids[]` | `1`                                |
| `employee_ids[]` | `2`                                |

Gunakan `employee_ids[]` lebih dari satu kali jika ingin mengirim kepada beberapa pegawai.

**Ekspektasi**

- Status `302`.
- Redirect ke `/activities/{id}/result`.
- Satu record kegiatan tersimpan.
- Record pada `activity_recipients` dibuat untuk setiap `employee_ids[]`.
- Job `SendActivityWhatsApp` masuk ke queue.
- Dengan `WHATSAPP_PROVIDER=log`, tidak ada request ke Fonnte.

### 5.4 Validasi kegiatan tanpa penerima

**Request**

```http
POST {{base_url}}/activities
```

**Body**

| Key              | Value                     |
| ---------------- | ------------------------- |
| `kategori`       | `kunjungan`               |
| `nama_kegiatan`  | `Kegiatan tanpa penerima` |
| `tempat`         | `Ruang Rapat Lt. 2`       |
| `waktu_kegiatan` | `2026-12-20 09:00`        |
| `employee_ids[]` | kosong atau tidak dikirim |

**Ekspektasi**

- Status `302` kembali ke halaman sebelumnya.
- Session errors memuat `employee_ids`.
- Tidak ada kegiatan baru tersimpan.

### 5.5 Validasi kategori tidak valid

Gunakan:

```text
kategori=rapat
```

**Ekspektasi**

- Validasi gagal.
- Error kategori berbunyi `Kategori tidak valid.`.

### 5.6 Lihat detail kegiatan

```http
GET {{base_url}}/activities/{{activity_id}}
```

**Ekspektasi**

- Status `200`.
- Props memuat kegiatan, penerima, nomor WhatsApp, dan status pengiriman.

### 5.7 Ubah kegiatan

```http
PUT {{base_url}}/activities/{{activity_id}}
```

**Body — x-www-form-urlencoded**

| Key              | Contoh                            |
| ---------------- | --------------------------------- |
| `kategori`       | `koordinasi`                      |
| `nama_kegiatan`  | `Kegiatan Test Diperbarui`        |
| `tempat`         | `Aula Dinas Kominfo Prov. Sultra` |
| `waktu_kegiatan` | `2026-12-20 13:30`                |
| `catatan`        | `Catatan diperbarui.`             |
| `employee_ids[]` | `1`                               |
| `employee_ids[]` | `3`                               |

### 5.8 Hapus kegiatan

```http
DELETE {{base_url}}/activities/{{activity_id}}
```

**Ekspektasi**

- Status `302`.
- Kegiatan menggunakan soft delete.
- Kegiatan tidak muncul pada daftar normal.
- Penerima terkait terhapus melalui cascade pivot.

## 6. Pengiriman WhatsApp

### 6.1 Kirim ulang pesan untuk kegiatan

```http
POST {{base_url}}/activities/{{activity_id}}/resend
```

Endpoint ini menjadwalkan ulang penerima dengan status `gagal` atau `menunggu`.

**Ekspektasi**

- Status `302`.
- Session flash memuat `Pesan dijadwalkan untuk dikirim ulang.`.
- Job masuk ke queue.

### 6.2 Kirim ulang untuk satu penerima

```http
POST {{base_url}}/activities/{{activity_id}}/recipients/{{recipient_id}}/resend
```

### 6.3 Proses queue

Jalankan worker berikut di terminal terpisah:

```bash
php artisan queue:work --tries=3
```

Setelah job selesai, periksa:

```http
GET {{base_url}}/activities/{{activity_id}}
GET {{base_url}}/whatsapp-logs
```

Periksa juga log lokal:

```text
storage/logs/laravel.log
```

### 6.4 Mode log tanpa Fonnte

`.env`:

```env
WHATSAPP_PROVIDER=log
```

Setelah mengubah `.env`:

```bash
php artisan optimize:clear
php artisan queue:work --tries=3
```

Status penerima seharusnya berubah menjadi `terkirim`, dan pesan dicatat di `storage/logs/laravel.log` serta `whatsapp_logs`.

### 6.5 Mode Fonnte

`.env`:

```env
WHATSAPP_PROVIDER=fonnte
FONNTE_TOKEN=TOKEN_FONNTE_ANDA
FONNTE_BASE_URL=https://api.fonnte.com
```

Lalu jalankan:

```bash
php artisan optimize:clear
php artisan queue:work --tries=3
```

Jangan gunakan nomor test yang bukan milik Anda atau penerima yang belum memberikan izin menerima pesan.

## 7. Riwayat pesan WhatsApp

### 7.1 Daftar riwayat

```http
GET {{base_url}}/whatsapp-logs
```

### 7.2 Cari riwayat

```http
GET {{base_url}}/whatsapp-logs?q=Postman
```

### 7.3 Pagination riwayat

```http
GET {{base_url}}/whatsapp-logs?page=2
```

## 8. Checklist test cepat

- [ ] GET `/` menampilkan login ketika belum login.
- [ ] Login berhasil dengan akun dari `.env`.
- [ ] GET `/dashboard` berhasil setelah login.
- [ ] Ringkasan dashboard membaca data database.
- [ ] Filter kategori dashboard mengubah hasil server-side.
- [ ] GET `/employees` menampilkan pegawai dari database.
- [ ] POST `/employees` menormalisasi nomor `08xx` menjadi `628xx`.
- [ ] POST `/activities` gagal jika tanpa `employee_ids[]`.
- [ ] POST `/activities` membuat kegiatan dan pivot penerima.
- [ ] Queue mengubah status penerima menjadi `terkirim` atau `gagal`.
- [ ] `whatsapp_logs` terisi setelah job diproses.
- [ ] POST resend membuat job baru.
- [ ] DELETE kegiatan menghapusnya dari daftar normal.
- [ ] Logout mengakhiri session.

## 9. Catatan response

Karena aplikasi menggunakan Inertia, sebagian besar request yang berhasil akan mengembalikan redirect `302`, bukan JSON. Untuk melihat data dari Postman:

1. Gunakan `GET` pada endpoint halaman.
2. Buka **View > Show Postman Console** jika perlu memeriksa header dan cookie.
3. Pastikan cookie session Laravel tidak hilang.
4. Untuk request Inertia, tambahkan header berikut jika diperlukan:

```http
X-Inertia: true
X-Requested-With: XMLHttpRequest
Accept: text/html, application/xhtml+xml
```

Jika membutuhkan endpoint API JSON khusus untuk Postman atau integrasi eksternal, buat route API terpisah agar tidak mencampur response Inertia dengan response JSON.
