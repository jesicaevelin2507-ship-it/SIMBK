from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from PIL import Image, ImageDraw, ImageFont
import hashlib
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
FIG = DOCS / "figures"
FIG.mkdir(parents=True, exist_ok=True)
FONT = Path("C:/Windows/Fonts/arial.ttf")
BOLD = Path("C:/Windows/Fonts/arialbd.ttf")
def font(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), size)

# Diagram dibuat dari alur yang benar-benar diterapkan pada aplikasi.
im = Image.new("RGB", (1200, 790), "#ffffff")
d = ImageDraw.Draw(im)
def box(rect, text, fill="#e5f3ef", outline="#168477"):
    d.rounded_rectangle(rect, radius=18, fill=fill, outline=outline, width=3)
    x1,y1,x2,y2 = rect
    d.text(((x1+x2)//2,(y1+y2)//2), text, font=font(25,True), fill="#20374d", anchor="mm")
def arrow(points):
    d.line(points, fill="#587489", width=4, joint="curve")
    x,y=points[-1]
    px,py=points[-2]
    if y>py: tri=[(x,y),(x-8,y-15),(x+8,y-15)]
    elif y<py: tri=[(x,y),(x-8,y+15),(x+8,y+15)]
    elif x>px: tri=[(x,y),(x-15,y-8),(x-15,y+8)]
    else: tri=[(x,y),(x+15,y-8),(x+15,y+8)]
    d.polygon(tri,fill="#587489")
for rect, text in [
    ((310,20,800,85),"Buka ruang layanan"),
    ((310,120,800,185),"Pilih modul dan data"),
    ((310,220,800,285),"Isi atau ubah formulir"),
    ((310,425,800,490),"Simpan melalui GraphQL"),
    ((310,535,800,600),"Sequelize menyimpan data"),
    ((310,645,800,710),"Tampilkan daftar terbaru")
]: box(rect,text)
for y1,y2 in [(85,120),(185,220),(490,535),(600,645)]: arrow([(555,y1),(555,y2)])
arrow([(555,285),(555,309)])
d.polygon([(555,309),(758,360),(555,411),(352,360)],fill="#fff1d7",outline="#bd8529",width=3)
d.text((555,360),"Input valid?",font=font(25,True),fill="#60461b",anchor="mm")
arrow([(555,411),(555,425)])
d.text((568,410),"Ya",font=font(18),fill="#40576c",anchor="lm")
box((865,320,1175,400),"Tampilkan error","#fff1d7","#bd8529")
arrow([(758,360),(865,360)])
d.text((802,345),"Tidak",font=font(18),fill="#40576c",anchor="mm")
arrow([(1020,320),(1020,253),(800,253)])
im.save(FIG / "alur_simbk.png")

template = DOCS / "template_uib.docx"
doc = Document(template)
cover = {
    0:"LAPORAN PROYEK SEMESTER GANJIL",
    1:"SISTEM INFORMASI MANAJEMEN BIMBINGAN KONSELING (SIMBK)",
    2:"Disusun untuk memenuhi tugas proyek mata kuliah Pemrograman Mobile",
    4:"1. Budi — 2533065", 5:"2. Siti — 2532044",
    6:"3. Ani — 2532021", 7:"4. Rico — 2532045",
    9:"Budi, S.Kom."
}
for i, value in cover.items():
    p = doc.paragraphs[i]
    p.runs[0].text = value
    for run in p.runs[1:]: run.text = ""
# Pertahankan halaman sampul dan section break bawaan template.
first_body = doc.paragraphs[14]._p
body = doc._element.body
remove = False
for element in list(body):
    if element is first_body: remove = True
    if remove and not element.tag.endswith("}sectPr"): body.remove(element)

md = ["# LAPORAN PROYEK SEMESTER GANJIL",
      "## SISTEM INFORMASI MANAJEMEN BIMBINGAN KONSELING (SIMBK)",
      "Disusun untuk memenuhi tugas proyek mata kuliah Pemrograman Mobile",
      "Disusun oleh:\n\n1. Budi — 2533065\n2. Siti — 2532044\n3. Ani — 2532021\n4. Rico — 2532045",
      "Dosen Pengampu / Pembimbing: Budi, S.Kom.",
      "PROGRAM SARJANA TEKNOLOGI INFORMASI  \nFAKULTAS ILMU KOMPUTER  \nUNIVERSITAS INTERNASIONAL BATAM  \nSEMESTER GANJIL TAHUN AKADEMIK 2026/2027"]
def heading(text, level=2):
    p=doc.add_paragraph(text, style="Heading "+str(level))
    if level==1 and not text.startswith("BAB I\n"): p.paragraph_format.page_break_before=True
    md.append("#"*level+" "+text.replace("\n"," "))
def para(text):
    p=doc.add_paragraph(text)
    p.paragraph_format.space_after=Pt(6)
    md.append(text)
def code(text):
    p=doc.add_paragraph()
    p.alignment=WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent=Inches(.15)
    p.paragraph_format.space_after=Pt(6)
    r=p.add_run(text)
    r.font.name="Consolas"
    r.font.size=Pt(9)
    md.append("```js\n"+text+"\n```")
def caption(text):
    p=doc.add_paragraph(text,style="Caption")
    p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    md.append("*"+text+"*")
def figure(relative, title):
    p=doc.add_paragraph()
    p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.keep_with_next=True
    p.add_run().add_picture(str(ROOT/relative),width=Inches(5.35))
    md.append("!["+title+"]("+relative.replace("\\","/")+")")
    caption(title)
def table(headers, rows):
    t=doc.add_table(rows=1,cols=len(headers)); t.style="Table Grid"
    for cell,value in zip(t.rows[0].cells,headers):
        cell.text=value
        for run in cell.paragraphs[0].runs: run.bold=True
    for row in rows:
        cells=t.add_row().cells
        for cell,value in zip(cells,row): cell.text=str(value)
    for row in t.rows:
        for cell in row.cells:
            for p in cell.paragraphs:
                p.paragraph_format.space_after=Pt(3)
                p.alignment=WD_ALIGN_PARAGRAPH.LEFT
                for run in p.runs: run.font.size=Pt(10)
    from docx.oxml import OxmlElement
    t.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))
    md.append("| "+" | ".join(headers)+" |\n| "+" | ".join(["---"]*len(headers))+" |\n"+
              "\n".join("| "+" | ".join(map(str,r))+" |" for r in rows))

heading("BAB I\nPENDAHULUAN",1)
heading("1.1. Latar Belakang")
para("Layanan bimbingan dan konseling di sekolah memerlukan catatan siswa, jadwal pertemuan, hasil sesi, dan tindak lanjut yang saling terhubung. Apabila catatan disimpan dalam buku atau berkas terpisah, guru BK perlu menelusuri beberapa sumber untuk melihat riwayat kasus. Perubahan jadwal juga berisiko tidak tercatat pada rekap yang sama.")
para("Permasalahan tersebut menjadi dasar rancangan SIMBK, sebuah aplikasi web untuk mencatat layanan dan menyajikan ringkasan dalam satu ruang kerja. Kebutuhan disusun dari deskripsi proyek pada dokumen Perbaikan Nilai dan instruksi proyek. Tidak dilakukan wawancara atau observasi langsung di sekolah pada pengerjaan ini.")
heading("1.2. Rumusan Masalah")
para("1. Bagaimana merancang pengelolaan data siswa dan kasus BK yang terhubung dalam aplikasi web?\n2. Bagaimana menyediakan pencatatan jadwal, sesi, tindak lanjut, dan rekap yang dapat digunakan dalam pelaporan?")
heading("1.3. Tujuan dan Manfaat")
para("Proyek menghasilkan prototipe web SIMBK dengan pengelolaan data master, kasus, agenda, dokumentasi, dan laporan. Guru BK dapat menelusuri catatan yang berkaitan, siswa dapat dicatat dalam riwayat kelas, dan sekolah memperoleh rekap layanan. Manfaat ini merupakan tujuan rancangan yang masih memerlukan evaluasi bersama pengguna sekolah.")
heading("1.4. Batasan Masalah")
para("Sasaran konseptual meliputi admin, guru BK, dan siswa. Implementasi saat ini merupakan ruang demo lokal dengan data sintetis. Login, pembatasan akses berdasarkan peran, akun berpassword, dan CORS belum diimplementasikan. Prototipe tidak ditujukan untuk data siswa nyata.")
para("Teknologi yang digunakan meliputi Node.js, Express.js, GraphQL, Apollo Server, Sequelize, React.js, dan Tailwind CSS. Konfigurasi MySQL disediakan untuk InnoDB dan utf8mb4. Pengujian aktual dalam laporan menggunakan SQLite karena server MySQL tidak tersedia. Rancangan MySQL Workbench dari Cloudbank digunakan sebagai acuan tabel dan relasi, dengan tambahan tabel referensi sesuai instruksi proyek.")

heading("BAB II\nLANDASAN TEORI",1)
heading("2.1. Solusi Sejenis")
para("Perbandingan berikut menggunakan deskripsi publik penyedia. Kekurangan dinyatakan sebagai batas kesesuaian terhadap kebutuhan proyek dan belum didasarkan pada pengujian produk komersial.")
caption("Tabel 2.1 Perbandingan solusi sejenis")
table(["Nama Solusi","Fitur Utama","Kelebihan","Kekurangan"],[
    ["FocusCS","Profil siswa, catatan kasus, jadwal","Riwayat catatan terpusat","Kesesuaian dengan skema lokal belum dievaluasi"],
    ["Xello","Perencanaan studi dan karier, laporan","Mendukung eksplorasi jalur siswa","Fokus publik lebih luas pada kesiapan studi dan karier"],
    ["SIMBK","Kasus, jadwal, sesi, tindak lanjut, rekap","Alur disesuaikan dengan kebutuhan proyek","Prototipe lokal, akses per peran belum tersedia"]
])
para("FocusCS mendeskripsikan catatan kasus dan riwayat siswa, sedangkan Xello menekankan perencanaan jalur studi serta pelaporan pendidik (FocusCS, n.d. dan Xello, n.d.). SIMBK mengutamakan alur pencatatan BK sekolah dalam lingkup tugas ini.")
heading("2.2. Teori dan Teknologi yang Digunakan")
para("Sistem informasi menghubungkan data, proses, dan pengguna untuk mendukung kegiatan organisasi serta pengambilan keputusan (Laudon dan Laudon, 2022). Dalam SIMBK, pencatatan kasus menjadi sumber untuk menyusun rekap dan menampilkan agenda.")
para("Model relasional mengorganisasi data dalam relasi dan mendukung pengelolaan konsistensi melalui hubungan antardata (Codd, 1970). Soft delete mempertahankan baris dengan menandai waktu penghapusan. Sequelize menyediakan perilaku paranoid yang menyaring baris bertanda hapus pada pembacaan biasa (Sequelize, n.d.). MySQL menyediakan mesin InnoDB dan dukungan karakter utf8mb4 (Oracle, n.d.-a, n.d.-b).")
para("GraphQL mendefinisikan tipe dan operasi API yang dijalankan oleh resolver (GraphQL Foundation, n.d.). Apollo Server menjalankan skema tersebut dan dapat dipadukan dengan Express (Apollo GraphQL, n.d.). Node.js menjalankan JavaScript di luar browser dengan model I/O asinkron, sedangkan Express menyediakan mekanisme penanganan rute HTTP (Node.js, n.d. dan Express.js, n.d.).")
para("Sequelize memetakan model JavaScript ke tabel dan menyediakan operasi kueri. React menyusun antarmuka dari komponen yang dapat menerima data dan merespons interaksi (React, n.d.). Tailwind CSS menyediakan kelas utilitas untuk menyusun gaya antarmuka secara konsisten (Tailwind CSS, n.d.).")

heading("BAB III\nPERANCANGAN DAN IMPLEMENTASI",1)
heading("3.1. Analisis Kebutuhan")
para("Kebutuhan diturunkan dari dokumen proyek dan daftar fitur yang diberikan. Data demonstrasi menggunakan nama dan catatan sintetis. Kebutuhan fungsional meliputi pengelolaan siswa, guru, kelas, tahun ajaran, referensi, kasus, jadwal, sesi, tindak lanjut, lampiran, notifikasi, dan laporan.")
para("Kebutuhan nonfungsional mencakup tampilan responsif, validasi formulir, konsistensi relasi, dan penyimpanan waktu perubahan. Pembatasan akses berbasis peran merupakan kebutuhan yang belum tercakup dalam prototipe ini.")
heading("3.2. Rancangan Solusi")
para("Frontend mengirim operasi GraphQL ke backend Express dan Apollo Server. Resolver memeriksa bentuk data serta keberadaan referensi sebelum menggunakan model Sequelize. Model dikonfigurasi untuk MySQL, dengan pilihan SQLite untuk demonstrasi lokal.")
figure("docs/figures/alur_simbk.png","Gambar 3.1 Alur pengelolaan data")
para("Alur pada Gambar 3.1 menggambarkan proses pemilihan modul, pengisian formulir, pemeriksaan data, penyimpanan, dan pembaruan daftar. Jika input belum valid, formulir menampilkan pesan agar data dapat diperbaiki.")
para("Skema mengacu pada berkas erd_simbk.mwb. Users mengacu pada roles, teachers dan students dapat mengacu pada users dan genders. Student_class_histories menghubungkan students dan classrooms, sedangkan classrooms mengacu pada academic_years dan wali kelas.")
para("Counseling_cases mengacu pada siswa, guru, kategori, prioritas, status, dan sumber rujukan. Counseling_appointments mengacu pada siswa, guru, serta kasus opsional. Counseling_sessions mengacu pada kasus, guru, metode, dan hasil sesi. Catatan, tindak lanjut, serta lampiran mengacu pada kasus dan dapat mengacu pada sesi. Notifications mengacu pada pengguna.")
para("Tabel counseling_media, appointment_statuses, dan followup_statuses ditambahkan untuk pilihan dinamis sesuai kebutuhan tugas. Kolom password pada ERD belum diterapkan. Penyimpanan berkas demonstrasi menggunakan kolom tambahan di basis data.")

heading("3.3. Implementasi")
para("Implementasi memisahkan folder backend dan frontend. Dashboard menampilkan jumlah siswa, kasus, jadwal, dan sesi dari data yang tersedia. Setiap modul menyediakan daftar dan formulir pengelolaan data. Semua screenshot berikut berasal dari aplikasi yang dijalankan pada 29 Desember 2026 dengan SQLite.")
figure("docs/screenshots/02_dashboard.png","Gambar 3.2 Dashboard layanan BK")
para("Dashboard menampilkan ringkasan kategori dan agenda mendatang. Halaman masuk belum tersedia sehingga screenshot login tidak disertakan.")
figure("docs/screenshots/03_data_master.png","Gambar 3.3 Pengelolaan data master")
para("Tab data master menampilkan siswa, guru, kelas, tahun ajaran, riwayat kelas, dan pengguna. Daftar dapat dicari, diubah, atau diarsipkan.")
figure("docs/screenshots/04_kasus_siswa.png","Gambar 3.4 Daftar kasus siswa")
para("Formulir kasus menghubungkan siswa dan guru dengan kategori, prioritas, status, serta tanggal pencatatan. Pilihan referensi diambil dari tabel terkait.")
figure("docs/screenshots/05_jadwal_sesi.png","Gambar 3.5 Jadwal dan dokumentasi sesi")
para("Modul jadwal dan sesi menyediakan tab untuk jadwal, sesi, tindak lanjut, serta lampiran. Ringkasan sesi ditampilkan di bawah jadwal.")
figure("docs/screenshots/06_laporan.png","Gambar 3.6 Laporan hasil BK")
para("Laporan kasus dapat difilter menurut tanggal, kategori, dan status. Rekap dapat dicetak melalui browser atau diekspor sebagai CSV.")
figure("docs/screenshots/07_validasi_error.png","Gambar 3.7 Validasi formulir kasus")
para("Formulir menampilkan pesan ketika kolom wajib kosong. Di backend, resolver memvalidasi input menggunakan skema Zod dan memeriksa referensi sebelum penyimpanan.")
para("Model Sequelize menggunakan timestamps dan paranoid dengan nama create_at, update_at, dan delete_at. Operasi archive memanggil destroy pada model paranoid sehingga waktu hapus terisi dan pembacaan biasa menyaring baris tersebut. Pilihan dinamis memakai tabel referensi dengan foreign key dan tidak menggunakan tipe ENUM.")
code("createdAt: 'create_at', updatedAt: 'update_at',\ndeletedAt: 'delete_at', paranoid: true")
para("Pada migrasi, kolom referensi diberi tujuan tabel dan kunci utama melalui konfigurasi berikut.")
code("if (f.type === 'ref') columns[key].references = {\n  model: f.entity, key: 'id'\n};")
para("Skema GraphQL menyediakan operasi workspace, records, save, dan archive. Resolver save memilih definisi entitas yang tersedia dan memvalidasi data sebelum menjalankan create atau update. Lampiran demonstrasi disimpan sebagai data berkas dengan batas ukuran pada formulir.")
code("save: (_, {entity, id, input}) => saveRecord(entity, input, id)")

heading("3.4. Pengujian")
para("Pengujian dijalankan terhadap API lokal dengan SQLite. Dua skenario integrasi memeriksa operasi kasus serta rangkaian data siswa, jadwal, sesi, tindak lanjut, catatan, dan lampiran. Playwright mengambil enam screenshot pada viewport 1280 × 800, menguji perubahan data siswa melalui antarmuka, dan mencatat tidak ada page error. MySQL serta login belum diuji.")
caption("Tabel 3.1 Hasil pengujian fitur")
table(["Fitur yang Diuji","Hasil yang Diharapkan","Hasil Aktual","Status"],[
    ["Baca data","Data master tersedia","Workspace mengembalikan data","Berhasil"],
    ["Create","Kasus baru tersimpan","ID kasus diterima","Berhasil"],
    ["Read","Kasus muncul pada daftar","ID ditemukan","Berhasil"],
    ["Update","Judul kasus berubah","Judul baru diterima","Berhasil"],
    ["Validasi","Judul kosong ditolak","GraphQL mengembalikan error","Berhasil"],
    ["Soft delete","Kasus tidak muncul pada daftar aktif","ID tidak ditemukan setelah archive","Berhasil"],
    ["Screenshot","Enam halaman pada 1280 × 800","Enam PNG, tanpa page error","Berhasil"],
    ["CRUD antarmuka","Siswa dibuat, diubah, dan diarsipkan","Playwright menyelesaikan alur","Berhasil"],
    ["Rangkaian layanan","Data terkait dapat dibuat dan diarsipkan","Siswa, kasus, jadwal, sesi, tindak lanjut, catatan, dan lampiran diproses","Berhasil"],
    ["MySQL","Migrasi dan seeding MySQL","Server tidak tersedia","Belum diuji"]
])
heading("3.5. Pembagian Tugas")
para("Pembagian berikut merupakan usulan peran untuk anggota kelompok. Kontribusi aktual masing-masing anggota perlu dikonfirmasi oleh kelompok sebelum pengumpulan.")
caption("Tabel 3.2 Pembagian tugas anggota kelompok")
table(["Nama Anggota","Peran","Kontribusi"],[
    ["Budi","Backend dan Database","Mengelola skema, migrasi, dan resolver"],
    ["Siti","Frontend Developer","Mengelola komponen dan tampilan responsif"],
    ["Ani","System Analyst dan QA","Menyusun kebutuhan dan skenario pengujian"],
    ["Rico","Technical Writer dan UI/UX","Menyusun dokumentasi dan meninjau antarmuka"]
])

heading("BAB IV\nPENUTUP",1)
heading("4.1. Kesimpulan")
para("Prototipe SIMBK memperlihatkan pengelolaan data yang saling terhubung untuk kasus, jadwal, sesi, dan rekap. Pengujian lokal pada SQLite menunjukkan operasi CRUD dan pengarsipan kasus berjalan sesuai skenario. Hasil tersebut belum membuktikan kompatibilitas runtime MySQL atau penerapan akses berbasis peran.")
heading("4.2. Saran")
para("Tahap berikutnya perlu memverifikasi kesesuaian seluruh kolom dengan ERD resmi, menjalankan migrasi dan pengujian pada MySQL, melengkapi kebutuhan akses pengguna, serta mengevaluasi alur bersama guru BK. Pengujian lebih lanjut perlu mencakup seluruh modul dan variasi data yang lebih luas.")
heading("DAFTAR PUSTAKA",1)
refs=[
    "Apollo GraphQL. (n.d.). Introduction to Apollo Server. https://www.apollographql.com/docs/apollo-server",
    "Codd, E. F. (1970). A relational model of data for large shared data banks. Communications of the ACM, 13(6), 377–387. https://doi.org/10.1145/362384.362685",
    "Express.js. (n.d.). Routing. https://expressjs.com/en/guide/routing/",
    "FocusCS. (n.d.). Features. https://www.focuscs.asia/features",
    "GraphQL Foundation. (n.d.). Introduction to GraphQL. https://graphql.org/learn/introduction/",
    "Laudon, K. C., & Laudon, J. P. (2022). Management information systems: Managing the digital firm (17th ed.). Pearson.",
    "Node.js. (n.d.). About Node.js. https://nodejs.org/en/about",
    "Oracle. (n.d.-a). Introduction to InnoDB. MySQL 8.4 Reference Manual. https://dev.mysql.com/doc/refman/8.4/en/innodb-introduction.html",
    "Oracle. (n.d.-b). Character sets, collations, Unicode. MySQL 8.4 Reference Manual. https://dev.mysql.com/doc/refman/8.4/en/charset.html",
    "React. (n.d.). Your first component. https://react.dev/learn/your-first-component",
    "Sequelize. (n.d.). Paranoid. https://sequelize.org/docs/v6/core-concepts/paranoid/",
    "Tailwind CSS. (n.d.). Styling with utility classes. https://tailwindcss.com/docs/styling-with-utility-classes",
    "Xello. (n.d.). Educator tools. https://xello.world/en/educator/"
]
for ref in refs:
    p=doc.add_paragraph()
    p.alignment=WD_ALIGN_PARAGRAPH.LEFT
    italic_titles=["Introduction to Apollo Server","Communications of the ACM","Routing.","Features.",
        "Introduction to GraphQL","Management information systems: Managing the digital firm",
        "About Node.js","Introduction to InnoDB","Character sets, collations, Unicode",
        "Your first component","Paranoid.","Styling with utility classes","Educator tools"]
    title=next((s for s in italic_titles if s in ref),None)
    if title:
        a,b=ref.split(title,1)
        p.add_run(a)
        p.add_run(title).italic=True
        p.add_run(b)
    else:
        p.add_run(ref)
    p.paragraph_format.left_indent=Inches(.3)
    p.paragraph_format.first_line_indent=Inches(-.3)
    p.paragraph_format.space_after=Pt(6)
    md.append(ref)
doc.save(ROOT/"LAPORAN_AKHIR_SIMBK.docx")
(ROOT/"LAPORAN_AKHIR_SIMBK.md").write_text("\n\n".join(md)+"\n",encoding="utf-8")
print("Laporan dibuat dari template SHA256",hashlib.sha256(template.read_bytes()).hexdigest())
if "--pdf" in sys.argv:
    subprocess.run(["powershell.exe","-NoProfile","-File",str(ROOT/"scripts/export_pdf.ps1"),
                    "-DocumentPath",str(ROOT/"LAPORAN_AKHIR_SIMBK.docx"),
                    "-PdfPath",str(ROOT/"LAPORAN_AKHIR_SIMBK.pdf")],check=True)
