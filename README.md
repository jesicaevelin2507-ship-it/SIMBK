# SIMBK

Prototipe lokal Sistem Informasi Manajemen Bimbingan Konseling untuk pengelolaan data siswa, kasus, jadwal, sesi, tindak lanjut, dan laporan.

## Isi proyek

- `backend/` berisi Express, Apollo Server, GraphQL, Sequelize, migrasi, seeder, dan pengujian integrasi.
- `frontend/` berisi React, Tailwind CSS, Vite, dan skrip screenshot Playwright.
- `docs/erd_simbk.mwb` merupakan rancangan MySQL Workbench dari tautan pada PDF tugas.
- `docs/screenshots/` berisi screenshot aplikasi yang dihasilkan Playwright.
- `docs/verification.txt` mencatat hasil pengujian aktual.
- `LAPORAN_AKHIR_SIMBK.md`, `.docx`, dan `.pdf` merupakan laporan proyek.

## Prasyarat

Gunakan Node.js 22 atau lebih baru dan npm. Untuk mode MySQL diperlukan server MySQL yang tersedia beserta database dan akun koneksi. Mode demonstrasi menggunakan SQLite dan tidak memerlukan server MySQL.

## Instalasi

Jalankan dari direktori proyek.

```powershell
Set-Location backend
npm.cmd ci
Copy-Item .env.example .env
Set-Location ../frontend
npm.cmd ci
Set-Location ..
```

## Menjalankan demonstrasi lokal

```powershell
node scripts/dev.mjs --demo
```

Buka http://127.0.0.1:5173. API tersedia pada http://127.0.0.1:4000/graphql. Perintah demo membuat atau menggunakan database SQLite lokal dan mengisi data simulasi. Hentikan proses dengan Ctrl+C.

## Konfigurasi MySQL

Siapkan database MySQL dengan charset utf8mb4 dan engine InnoDB. Contoh perintah pembuatan database kosong

```sql
CREATE DATABASE IF NOT EXISTS simbk
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Isi `backend/.env` sesuai koneksi yang tersedia.

```dotenv
DB_DIALECT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=simbk
DB_USER=nama_akun_database
DB_PASSWORD=
PORT=4000
```

Isi `DB_PASSWORD` dengan nilai koneksi milik lingkungan Anda. Jangan memasukkan berkas `.env` ke repositori. Migrasi membuat tabel, foreign key, dan timestamp. Seeder menambahkan data demonstrasi.

```powershell
Set-Location backend
npm.cmd run migrate
npm.cmd run seed
Set-Location ..
node scripts/dev.mjs
```

Konfigurasi MySQL disediakan, tetapi verifikasi aktual yang tercatat menggunakan SQLite. Migrasi MySQL perlu dijalankan pada server MySQL yang tersedia.

## Pengujian dan screenshot

Dengan server demo berhenti, jalankan

```powershell
node scripts/verify.mjs
```

Skrip menjalankan migrasi dan seeder SQLite, menyalakan server sementara, menjalankan pengujian API, mengambil enam screenshot 1280 × 800, lalu menghentikan server yang dibuatnya. Untuk browser Playwright, skrip mencoba Microsoft Edge atau Chrome yang terpasang. Jika browser berada di lokasi lain, isi variabel `BROWSER_PATH` dengan jalur executable browser.

Untuk membangun frontend

```powershell
Set-Location frontend
npm.cmd run build
Set-Location ..
```

## Membuat ulang laporan

Skrip laporan memerlukan Python, python-docx, Pillow, dan Microsoft Word untuk ekspor PDF pada Windows.

```powershell
python scripts/build_report.py --pdf
```

Template sumber ada di `docs/template_uib.docx`. Identitas dan pembagian peran tercantum dalam skrip laporan. Peran merupakan usulan dan perlu dikonfirmasi oleh kelompok.

## Cakupan implementasi

Prototipe menggunakan data sintetis. Model mengikuti tabel dan relasi utama pada ERD, termasuk `student_class_histories` sesuai nama pada berkas Workbench. Tabel `counseling_media`, `appointment_statuses`, dan `followup_statuses` ditambahkan untuk kebutuhan referensi. Lampiran disimpan dalam database sebagai data berkas.

Login, akun berpassword, pembatasan akses per peran, dan middleware CORS belum diimplementasikan. Tidak ada screenshot login. Ruang demo ini tidak ditujukan untuk data siswa nyata. Akun Admin, Guru BK, dan Siswa pada seeder merupakan data pengguna demonstrasi tanpa fungsi login.

## Pengelolaan data

Daftar data menyediakan pencarian, penambahan, perubahan, dan pengarsipan. Pengarsipan mengisi `delete_at` melalui perilaku paranoid Sequelize. Pembacaan biasa menyaring data yang telah diarsipkan. Semua tabel memiliki `create_at`, `update_at`, dan `delete_at`. Pilihan dinamis menggunakan tabel referensi.
