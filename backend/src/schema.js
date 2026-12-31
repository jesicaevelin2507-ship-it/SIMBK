// Based on docs/erd_simbk.mwb. Additional lookup tables follow the project brief.
const f=(label,type='string',opts={})=>({label,type,...opts});
const str=(label,optional=false,max=120)=>f(label,'string',{optional,max});
const txt=(label,optional=false)=>f(label,'text',{optional,max:4000});
const ref=(label,entity,optional=false)=>f(label,'ref',{entity,optional});
const date=(label,optional=false)=>f(label,'date',{optional});
const time=(label,optional=false)=>f(label,'time',{optional});
const bool=(label)=>f(label,'boolean');
const integer=(label,optional=false)=>f(label,'integer',{optional});
const lookup=(label,extra={})=>({label,group:'Referensi',title:'name',fields:{name:str('Nama'),description:str('Deskripsi',true,250),...extra}});
export const entities={
  genders:lookup('Jenis Kelamin'),
  roles:lookup('Peran'),
  case_statuses:lookup('Status Kasus'),
  case_priorities:lookup('Prioritas Kasus',{level:integer('Tingkat')}),
  counseling_categories:lookup('Kategori Konseling'),
  counseling_methods:lookup('Metode Konseling'),
  counseling_media:lookup('Media Konseling'),
  appointment_statuses:lookup('Status Jadwal'),
  followup_statuses:lookup('Status Tindak Lanjut'),
  referral_sources:lookup('Sumber Rujukan'),
  session_outcomes:lookup('Hasil Sesi'),
  academic_years:{label:'Tahun Ajaran',group:'Master',title:'name',fields:{
    name:str('Nama'),start_date:date('Tanggal Mulai'),end_date:date('Tanggal Selesai'),is_active:bool('Aktif')
  }},
  users:{label:'Pengguna',group:'Master',title:'name',fields:{
    role_id:ref('Peran','roles'),name:str('Nama'),username:str('Nama Pengguna'),email:str('Email'),phone:str('Telepon',true),is_active:bool('Aktif')
  }},
  teachers:{label:'Guru BK',group:'Master',title:'name',fields:{
    user_id:ref('Pengguna','users',true),nip:str('NIP',true,32),name:str('Nama'),gender_id:ref('Jenis Kelamin','genders',true),
    phone:str('Telepon',true),address:txt('Alamat',true),specialization:str('Spesialisasi',true)
  }},
  students:{label:'Siswa',group:'Master',title:'name',fields:{
    nis:str('NIS',false,32),name:str('Nama'),gender_id:ref('Jenis Kelamin','genders',true),user_id:ref('Pengguna','users',true),
    nisn:str('NISN',true,32),birth_place:str('Tempat Lahir',true),birth_date:date('Tanggal Lahir',true),
    phone:str('Telepon',true),address:txt('Alamat',true),parent_name:str('Nama Orang Tua',true),
    parent_phone:str('Telepon Orang Tua',true),parent_address:txt('Alamat Orang Tua',true)
  }},
  classrooms:{label:'Kelas',group:'Master',title:'name',fields:{
    name:str('Nama'),grade_level:str('Tingkat'),academic_year_id:ref('Tahun Ajaran','academic_years'),
    homeroom_teacher_id:ref('Wali Kelas','teachers',true),description:txt('Deskripsi',true)
  }},
  student_class_histories:{label:'Riwayat Kelas',group:'Master',title:'start_date',fields:{
    student_id:ref('Siswa','students'),classroom_id:ref('Kelas','classrooms'),start_date:date('Tanggal Mulai'),
    end_date:date('Tanggal Selesai',true),notes:txt('Catatan',true)
  }},
  counseling_cases:{label:'Kasus Siswa',group:'Layanan BK',title:'title',fields:{
    case_number:str('Nomor Kasus'),title:str('Judul Kasus'),student_id:ref('Siswa','students'),
    counselor_id:ref('Guru BK','teachers'),category_id:ref('Kategori','counseling_categories'),
    priority_id:ref('Prioritas','case_priorities'),status_id:ref('Status','case_statuses'),
    referral_source_id:ref('Sumber Rujukan','referral_sources',true),reported_by:ref('Pelapor','users',true),
    description:txt('Deskripsi'),incident_date:date('Tanggal Kejadian',true),
    reported_date:date('Tanggal Laporan'),resolution_date:date('Tanggal Selesai',true)
  }},
  counseling_appointments:{label:'Jadwal Konseling',group:'Layanan BK',title:'appointment_date',fields:{
    student_id:ref('Siswa','students'),counselor_id:ref('Guru BK','teachers'),case_id:ref('Kasus','counseling_cases',true),
    appointment_date:date('Tanggal Jadwal'),start_time:time('Jam Mulai'),end_time:time('Jam Selesai'),
    media_id:ref('Media','counseling_media'),status_id:ref('Status','appointment_statuses'),
    purpose:txt('Tujuan',true),notes:txt('Catatan',true)
  }},
  counseling_sessions:{label:'Sesi Konseling',group:'Layanan BK',title:'session_date',fields:{
    case_id:ref('Kasus','counseling_cases'),counselor_id:ref('Guru BK','teachers'),
    method_id:ref('Metode','counseling_methods'),outcome_id:ref('Hasil','session_outcomes',true),
    session_number:integer('Nomor Sesi'),session_date:date('Tanggal Sesi'),start_time:time('Jam Mulai',true),
    end_time:time('Jam Selesai',true),location:str('Lokasi',true),discussion:txt('Pembahasan',true),result:txt('Hasil',true)
  }},
  counseling_followups:{label:'Tindak Lanjut',group:'Layanan BK',title:'followup_date',fields:{
    case_id:ref('Kasus','counseling_cases'),session_id:ref('Sesi','counseling_sessions',true),
    counselor_id:ref('Guru BK','teachers'),followup_date:date('Tanggal Tindak Lanjut'),
    description:txt('Tindakan'),evaluation:txt('Evaluasi',true),next_followup_date:date('Tanggal Berikutnya',true),
    status_id:ref('Status','followup_statuses'),is_completed:bool('Selesai')
  }},
  counseling_attachments:{label:'Lampiran',group:'Layanan BK',title:'file_name',fields:{
    case_id:ref('Kasus','counseling_cases'),session_id:ref('Sesi','counseling_sessions',true),
    uploaded_by:ref('Pengunggah','users'),file_name:str('Nama Berkas',false,160),
    file_type:str('Jenis Berkas',true),file_path:f('Lokasi','string',{hidden:true,max:250}),
    file_size:f('Ukuran','integer',{hidden:true,optional:true}),content_base64:f('Isi Berkas','file',{max:2800000})
  }},
  counseling_notes:{label:'Catatan Konseling',group:'Layanan BK',title:'note_title',fields:{
    case_id:ref('Kasus','counseling_cases'),session_id:ref('Sesi','counseling_sessions',true),
    counselor_id:ref('Guru BK','teachers'),note_title:str('Judul',true),note_content:txt('Isi Catatan'),is_confidential:bool('Rahasia')
  }},
  notifications:{label:'Notifikasi',group:'Layanan BK',title:'title',fields:{
    user_id:ref('Pengguna','users'),title:str('Judul'),message:txt('Pesan'),
    is_read:bool('Dibaca'),read_at:f('Waktu Dibaca','datetime',{optional:true})
  }}
};
