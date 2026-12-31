import { sequelize, models, migrate } from '../src/database.js';
async function seed() {
  const add=async (entity,where,extra={})=>{
    const [row]=await models[entity].findOrCreate({where,defaults:{...where,...extra}});
    return row.id;
  };
  const lookups={
    genders:['Laki-laki','Perempuan'], roles:['Admin','Guru BK','Siswa'],
    case_statuses:['Baru','Dalam Proses','Selesai'], case_priorities:['Rendah','Sedang','Tinggi'],
    counseling_categories:['Akademik','Sosial','Pribadi','Karier'], counseling_methods:['Individual','Kelompok'],
    counseling_media:['Tatap Muka','Daring'], appointment_statuses:['Terjadwal','Terlaksana','Dibatalkan'],
    followup_statuses:['Menunggu','Selesai'], referral_sources:['Wali Kelas','Siswa','Guru BK'],
    session_outcomes:['Tindak Lanjut','Selesai']
  };
  const ids={};
  for(const [table,names] of Object.entries(lookups)){
    ids[table]={};
    for(const [i,name] of names.entries()) ids[table][name]=await add(table,{name},
      table==='case_priorities'?{level:i+1}:{});
  }
  const user=async(name,username,role)=>add('users',{username},{name,email:username+'@example.invalid',role_id:ids.roles[role],is_active:true});
  const admin=await user('Admin Demo','admin.demo','Admin');
  const teacherUser=await user('Rina Pratiwi','rina.demo','Guru BK');
  const studentUser=await user('Andi Saputra','andi.demo','Siswa');
  const teacher=await add('teachers',{nip:'BK001'},{name:'Rina Pratiwi',user_id:teacherUser,gender_id:ids.genders['Perempuan']});
  await add('teachers',{nip:'BK002'},{name:'Dimas Kurniawan',gender_id:ids.genders['Laki-laki']});
  const year=await add('academic_years',{name:'2026/2027'},{start_date:'2026-07-01',end_date:'2027-06-30',is_active:true});
  const classes=[];
  for(const name of ['X IPA 1','X IPA 2','XI IPS 1']) classes.push(await add('classrooms',{name,academic_year_id:year},{grade_level:name.split(' ')[0]}));
  const students=[];
  for(const [i,name] of ['Andi Saputra','Nadia Putri','Rafi Mahendra','Salsa Aulia','Dewi Lestari','Fajar Ramadhan','Nina Amalia','Bagas Pratama'].entries()){
    const id=await add('students',{nis:'S'+String(i+1).padStart(3,'0')},{name,gender_id:ids.genders[i%2?'Perempuan':'Laki-laki'],user_id:i===0?studentUser:null});
    students.push(id);
    await add('student_class_histories',{student_id:id,classroom_id:classes[i%3],start_date:'2026-07-01'});
  }
  const day=offset=>{const d=new Date();d.setDate(d.getDate()+offset);return d.toISOString().slice(0,10);};
  const titles=['Adaptasi lingkungan belajar','Keterlambatan tugas','Pilihan studi lanjut','Komunikasi dengan teman','Manajemen waktu belajar','Motivasi akademik','Penyesuaian kelas','Perencanaan karier'];
  const cases=[];
  for(const [i,title] of titles.entries()) cases.push(await add('counseling_cases',{case_number:'BK-'+String(i+1).padStart(3,'0')},{
    title,student_id:students[i],counselor_id:teacher,category_id:ids.counseling_categories[['Pribadi','Akademik','Karier','Sosial'][i%4]],
    priority_id:ids.case_priorities[['Sedang','Tinggi','Rendah'][i%3]],status_id:ids.case_statuses[['Dalam Proses','Baru','Selesai'][i%3]],
    reported_date:day(-i-1),description:'Catatan contoh untuk demonstrasi SIMBK.',reported_by:admin
  }));
  for(let i=0;i<3;i++) await add('counseling_appointments',{case_id:cases[i],appointment_date:day(i+1)},{
    student_id:students[i],counselor_id:teacher,start_time:'09:00:00',end_time:'09:45:00',
    media_id:ids.counseling_media['Tatap Muka'],status_id:ids.appointment_statuses.Terjadwal,purpose:'Konseling terjadwal'
  });
  const session=await add('counseling_sessions',{case_id:cases[2],session_number:1},{
    counselor_id:teacher,method_id:ids.counseling_methods.Individual,outcome_id:ids.session_outcomes['Tindak Lanjut'],
    session_date:day(-1),start_time:'10:00:00',end_time:'10:45:00',location:'Ruang BK',
    discussion:'Diskusi rencana studi lanjut.',result:'Siswa menyusun pilihan studi.'
  });
  await add('counseling_followups',{case_id:cases[2],followup_date:day(7)},{
    session_id:session,counselor_id:teacher,description:'Meninjau pilihan studi',status_id:ids.followup_statuses.Menunggu,is_completed:false
  });
  await add('counseling_notes',{case_id:cases[2],note_title:'Catatan awal'},{
    session_id:session,counselor_id:teacher,note_content:'Catatan simulasi.',is_confidential:false
  });
  await add('notifications',{user_id:admin,title:'Jadwal konseling'}, {message:'Jadwal konseling tersedia.',is_read:false});
}
try {
  const action=process.argv[2];
  if(action==='migrate')await migrate();
  else if(action==='seed'){await migrate();await seed();}
  else throw new Error('Gunakan migrate atau seed.');
  console.log(action+' selesai.');
} finally {await sequelize.close();}
