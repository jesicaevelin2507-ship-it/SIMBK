# LAPORAN PROYEK SEMESTER GANJIL

## SISTEM INFORMASI MANAJEMEN BIMBINGAN KONSELING (SIMBK)

Disusun untuk memenuhi tugas proyek mata kuliah Pemrograman Mobile

Disusun oleh:

1. Budi — 2533065
2. Siti — 2532044
3. Ani — 2532021
4. Rico — 2532045

Dosen Pengampu / Pembimbing: Budi, S.Kom.

PROGRAM SARJANA TEKNOLOGI INFORMASI  
FAKULTAS ILMU KOMPUTER  
UNIVERSITAS INTERNASIONAL BATAM  
SEMESTER GANJIL TAHUN AKADEMIK 2026/2027

# BAB I PENDAHULUAN

## 1.1. Latar Belakang

Layanan bimbingan dan konseling di sekolah memerlukan catatan siswa, jadwal pertemuan, hasil sesi, dan tindak lanjut yang saling terhubung. Apabila catatan disimpan dalam buku atau berkas terpisah, guru BK perlu menelusuri beberapa sumber untuk melihat riwayat kasus. Perubahan jadwal juga berisiko tidak tercatat pada rekap yang sama.

Permasalahan tersebut menjadi dasar rancangan SIMBK, sebuah aplikasi web untuk mencatat layanan dan menyajikan ringkasan dalam satu ruang kerja. Kebutuhan disusun dari deskripsi proyek pada dokumen Perbaikan Nilai dan instruksi proyek. Tidak dilakukan wawancara atau observasi langsung di sekolah pada pengerjaan ini.

## 1.2. Rumusan Masalah

1. Bagaimana merancang pengelolaan data siswa dan kasus BK yang terhubung dalam aplikasi web?
2. Bagaimana menyediakan pencatatan jadwal, sesi, tindak lanjut, dan rekap yang dapat digunakan dalam pelaporan?

## 1.3. Tujuan dan Manfaat

Proyek menghasilkan prototipe web SIMBK dengan pengelolaan data master, kasus, agenda, dokumentasi, dan laporan. Guru BK dapat menelusuri catatan yang berkaitan, siswa dapat dicatat dalam riwayat kelas, dan sekolah memperoleh rekap layanan. Manfaat ini merupakan tujuan rancangan yang masih memerlukan evaluasi bersama pengguna sekolah.

## 1.4. Batasan Masalah

Sasaran konseptual meliputi admin, guru BK, dan siswa. Implementasi saat ini merupakan ruang demo lokal dengan data sintetis. Login, pembatasan akses berdasarkan peran, akun berpassword, dan CORS belum diimplementasikan. Prototipe tidak ditujukan untuk data siswa nyata.

Teknologi yang digunakan meliputi Node.js, Express.js, GraphQL, Apollo Server, Sequelize, React.js, dan Tailwind CSS. Konfigurasi MySQL disediakan untuk InnoDB dan utf8mb4. Pengujian aktual dalam laporan menggunakan SQLite karena server MySQL tidak tersedia. Rancangan MySQL Workbench dari Cloudbank digunakan sebagai acuan tabel dan relasi, dengan tambahan tabel referensi sesuai instruksi proyek.

# BAB II LANDASAN TEORI

## 2.1. Solusi Sejenis

Perbandingan berikut menggunakan deskripsi publik penyedia. Kekurangan dinyatakan sebagai batas kesesuaian terhadap kebutuhan proyek dan belum didasarkan pada pengujian produk komersial.

*Tabel 2.1 Perbandingan solusi sejenis*

| Nama Solusi | Fitur Utama | Kelebihan | Kekurangan |
| --- | --- | --- | --- |
| FocusCS | Profil siswa, catatan kasus, jadwal | Riwayat catatan terpusat | Kesesuaian dengan skema lokal belum dievaluasi |
| Xello | Perencanaan studi dan karier, laporan | Mendukung eksplorasi jalur siswa | Fokus publik lebih luas pada kesiapan studi dan karier |
| SIMBK | Kasus, jadwal, sesi, tindak lanjut, rekap | Alur disesuaikan dengan kebutuhan proyek | Prototipe lokal, akses per peran belum tersedia |

FocusCS mendeskripsikan catatan kasus dan riwayat siswa, sedangkan Xello menekankan perencanaan jalur studi serta pelaporan pendidik (FocusCS, n.d. dan Xello, n.d.). SIMBK mengutamakan alur pencatatan BK sekolah dalam lingkup tugas ini.

## 2.2. Teori dan Teknologi yang Digunakan

Sistem informasi menghubungkan data, proses, dan pengguna untuk mendukung kegiatan organisasi serta pengambilan keputusan (Laudon dan Laudon, 2022). Dalam SIMBK, pencatatan kasus menjadi sumber untuk menyusun rekap dan menampilkan agenda.

Model relasional mengorganisasi data dalam relasi dan mendukung pengelolaan konsistensi melalui hubungan antardata (Codd, 1970). Soft delete mempertahankan baris dengan menandai waktu penghapusan. Sequelize menyediakan perilaku paranoid yang menyaring baris bertanda hapus pada pembacaan biasa (Sequelize, n.d.). MySQL menyediakan mesin InnoDB dan dukungan karakter utf8mb4 (Oracle, n.d.-a, n.d.-b).

GraphQL mendefinisikan tipe dan operasi API yang dijalankan oleh resolver (GraphQL Foundation, n.d.). Apollo Server menjalankan skema tersebut dan dapat dipadukan dengan Express (Apollo GraphQL, n.d.). Node.js menjalankan JavaScript di luar browser dengan model I/O asinkron, sedangkan Express menyediakan mekanisme penanganan rute HTTP (Node.js, n.d. dan Express.js, n.d.).

Sequelize memetakan model JavaScript ke tabel dan menyediakan operasi kueri. React menyusun antarmuka dari komponen yang dapat menerima data dan merespons interaksi (React, n.d.). Tailwind CSS menyediakan kelas utilitas untuk menyusun gaya antarmuka secara konsisten (Tailwind CSS, n.d.).

# BAB III PERANCANGAN DAN IMPLEMENTASI

## 3.1. Analisis Kebutuhan

Kebutuhan diturunkan dari dokumen proyek dan daftar fitur yang diberikan. Data demonstrasi menggunakan nama dan catatan sintetis. Kebutuhan fungsional meliputi pengelolaan siswa, guru, kelas, tahun ajaran, referensi, kasus, jadwal, sesi, tindak lanjut, lampiran, notifikasi, dan laporan.

Kebutuhan nonfungsional mencakup tampilan responsif, validasi formulir, konsistensi relasi, dan penyimpanan waktu perubahan. Pembatasan akses berbasis peran merupakan kebutuhan yang belum tercakup dalam prototipe ini.

## 3.2. Rancangan Solusi

Frontend mengirim operasi GraphQL ke backend Express dan Apollo Server. Resolver memeriksa bentuk data serta keberadaan referensi sebelum menggunakan model Sequelize. Model dikonfigurasi untuk MySQL, dengan pilihan SQLite untuk demonstrasi lokal.

![Gambar 3.1 Alur pengelolaan data](docs/figures/alur_simbk.png)

*Gambar 3.1 Alur pengelolaan data*

Alur pada Gambar 3.1 menggambarkan proses pemilihan modul, pengisian formulir, pemeriksaan data, penyimpanan, dan pembaruan daftar. Jika input belum valid, formulir menampilkan pesan agar data dapat diperbaiki.

Skema mengacu pada berkas erd_simbk.mwb. Users mengacu pada roles, teachers dan students dapat mengacu pada users dan genders. Student_class_histories menghubungkan students dan classrooms, sedangkan classrooms mengacu pada academic_years dan wali kelas.

Counseling_cases mengacu pada siswa, guru, kategori, prioritas, status, dan sumber rujukan. Counseling_appointments mengacu pada siswa, guru, serta kasus opsional. Counseling_sessions mengacu pada kasus, guru, metode, dan hasil sesi. Catatan, tindak lanjut, serta lampiran mengacu pada kasus dan dapat mengacu pada sesi. Notifications mengacu pada pengguna.

Tabel counseling_media, appointment_statuses, dan followup_statuses ditambahkan untuk pilihan dinamis sesuai kebutuhan tugas. Kolom password pada ERD belum diterapkan. Penyimpanan berkas demonstrasi menggunakan kolom tambahan di basis data.

## 3.3. Implementasi

Implementasi memisahkan folder backend dan frontend. Dashboard menampilkan jumlah siswa, kasus, jadwal, dan sesi dari data yang tersedia. Setiap modul menyediakan daftar dan formulir pengelolaan data. Semua screenshot berikut berasal dari aplikasi yang dijalankan pada 29 Desember 2026 dengan SQLite.

![Gambar 3.2 Dashboard layanan BK](docs/screenshots/02_dashboard.png)

*Gambar 3.2 Dashboard layanan BK*

Dashboard menampilkan ringkasan kategori dan agenda mendatang. Halaman masuk belum tersedia sehingga screenshot login tidak disertakan.

![Gambar 3.3 Pengelolaan data master](docs/screenshots/03_data_master.png)

*Gambar 3.3 Pengelolaan data master*

Tab data master menampilkan siswa, guru, kelas, tahun ajaran, riwayat kelas, dan pengguna. Daftar dapat dicari, diubah, atau diarsipkan.

![Gambar 3.4 Daftar kasus siswa](docs/screenshots/04_kasus_siswa.png)

*Gambar 3.4 Daftar kasus siswa*

Formulir kasus menghubungkan siswa dan guru dengan kategori, prioritas, status, serta tanggal pencatatan. Pilihan referensi diambil dari tabel terkait.

![Gambar 3.5 Jadwal dan dokumentasi sesi](docs/screenshots/05_jadwal_sesi.png)

*Gambar 3.5 Jadwal dan dokumentasi sesi*

Modul jadwal dan sesi menyediakan tab untuk jadwal, sesi, tindak lanjut, serta lampiran. Ringkasan sesi ditampilkan di bawah jadwal.

![Gambar 3.6 Laporan hasil BK](docs/screenshots/06_laporan.png)

*Gambar 3.6 Laporan hasil BK*

Laporan kasus dapat difilter menurut tanggal, kategori, dan status. Rekap dapat dicetak melalui browser atau diekspor sebagai CSV.

![Gambar 3.7 Validasi formulir kasus](docs/screenshots/07_validasi_error.png)

*Gambar 3.7 Validasi formulir kasus*

Formulir menampilkan pesan ketika kolom wajib kosong. Di backend, resolver memvalidasi input menggunakan skema Zod dan memeriksa referensi sebelum penyimpanan.

Model Sequelize menggunakan timestamps dan paranoid dengan nama create_at, update_at, dan delete_at. Operasi archive memanggil destroy pada model paranoid sehingga waktu hapus terisi dan pembacaan biasa menyaring baris tersebut. Pilihan dinamis memakai tabel referensi dengan foreign key dan tidak menggunakan tipe ENUM.

```js
createdAt: 'create_at', updatedAt: 'update_at',
deletedAt: 'delete_at', paranoid: true
```

Pada migrasi, kolom referensi diberi tujuan tabel dan kunci utama melalui konfigurasi berikut.

```js
if (f.type === 'ref') columns[key].references = {
  model: f.entity, key: 'id'
};
```

Skema GraphQL menyediakan operasi workspace, records, save, dan archive. Resolver save memilih definisi entitas yang tersedia dan memvalidasi data sebelum menjalankan create atau update. Lampiran demonstrasi disimpan sebagai data berkas dengan batas ukuran pada formulir.

```js
save: (_, {entity, id, input}) => saveRecord(entity, input, id)
```

## 3.4. Pengujian

Pengujian dijalankan terhadap API lokal dengan SQLite. Dua skenario integrasi memeriksa operasi kasus serta rangkaian data siswa, jadwal, sesi, tindak lanjut, catatan, dan lampiran. Playwright mengambil enam screenshot pada viewport 1280 × 800, menguji perubahan data siswa melalui antarmuka, dan mencatat tidak ada page error. MySQL serta login belum diuji.

*Tabel 3.1 Hasil pengujian fitur*

| Fitur yang Diuji | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- |
| Baca data | Data master tersedia | Workspace mengembalikan data | Berhasil |
| Create | Kasus baru tersimpan | ID kasus diterima | Berhasil |
| Read | Kasus muncul pada daftar | ID ditemukan | Berhasil |
| Update | Judul kasus berubah | Judul baru diterima | Berhasil |
| Validasi | Judul kosong ditolak | GraphQL mengembalikan error | Berhasil |
| Soft delete | Kasus tidak muncul pada daftar aktif | ID tidak ditemukan setelah archive | Berhasil |
| Screenshot | Enam halaman pada 1280 × 800 | Enam PNG, tanpa page error | Berhasil |
| CRUD antarmuka | Siswa dibuat, diubah, dan diarsipkan | Playwright menyelesaikan alur | Berhasil |
| Rangkaian layanan | Data terkait dapat dibuat dan diarsipkan | Siswa, kasus, jadwal, sesi, tindak lanjut, catatan, dan lampiran diproses | Berhasil |
| MySQL | Migrasi dan seeding MySQL | Server tidak tersedia | Belum diuji |

## 3.5. Pembagian Tugas

Pembagian berikut merupakan usulan peran untuk anggota kelompok. Kontribusi aktual masing-masing anggota perlu dikonfirmasi oleh kelompok sebelum pengumpulan.

*Tabel 3.2 Pembagian tugas anggota kelompok*

| Nama Anggota | Peran | Kontribusi |
| --- | --- | --- |
| Budi | Backend dan Database | Mengelola skema, migrasi, dan resolver |
| Siti | Frontend Developer | Mengelola komponen dan tampilan responsif |
| Ani | System Analyst dan QA | Menyusun kebutuhan dan skenario pengujian |
| Rico | Technical Writer dan UI/UX | Menyusun dokumentasi dan meninjau antarmuka |

# BAB IV PENUTUP

## 4.1. Kesimpulan

Prototipe SIMBK memperlihatkan pengelolaan data yang saling terhubung untuk kasus, jadwal, sesi, dan rekap. Pengujian lokal pada SQLite menunjukkan operasi CRUD dan pengarsipan kasus berjalan sesuai skenario. Hasil tersebut belum membuktikan kompatibilitas runtime MySQL atau penerapan akses berbasis peran.

## 4.2. Saran

Tahap berikutnya perlu memverifikasi kesesuaian seluruh kolom dengan ERD resmi, menjalankan migrasi dan pengujian pada MySQL, melengkapi kebutuhan akses pengguna, serta mengevaluasi alur bersama guru BK. Pengujian lebih lanjut perlu mencakup seluruh modul dan variasi data yang lebih luas.

# DAFTAR PUSTAKA

Apollo GraphQL. (n.d.). Introduction to Apollo Server. https://www.apollographql.com/docs/apollo-server

Codd, E. F. (1970). A relational model of data for large shared data banks. Communications of the ACM, 13(6), 377–387. https://doi.org/10.1145/362384.362685

Express.js. (n.d.). Routing. https://expressjs.com/en/guide/routing/

FocusCS. (n.d.). Features. https://www.focuscs.asia/features

GraphQL Foundation. (n.d.). Introduction to GraphQL. https://graphql.org/learn/introduction/

Laudon, K. C., & Laudon, J. P. (2022). Management information systems: Managing the digital firm (17th ed.). Pearson.

Node.js. (n.d.). About Node.js. https://nodejs.org/en/about

Oracle. (n.d.-a). Introduction to InnoDB. MySQL 8.4 Reference Manual. https://dev.mysql.com/doc/refman/8.4/en/innodb-introduction.html

Oracle. (n.d.-b). Character sets, collations, Unicode. MySQL 8.4 Reference Manual. https://dev.mysql.com/doc/refman/8.4/en/charset.html

React. (n.d.). Your first component. https://react.dev/learn/your-first-component

Sequelize. (n.d.). Paranoid. https://sequelize.org/docs/v6/core-concepts/paranoid/

Tailwind CSS. (n.d.). Styling with utility classes. https://tailwindcss.com/docs/styling-with-utility-classes

Xello. (n.d.). Educator tools. https://xello.world/en/educator/
