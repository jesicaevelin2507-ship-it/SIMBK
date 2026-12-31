import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, UsersRound, ClipboardList, CalendarDays, FileBarChart, BookOpen, Bell, BookMarked, GraduationCap, Menu, X, Plus, Search, Pencil, Archive, ChevronRight, ChevronDown, CalendarClock, MessageSquareText, Layers3, UserRound, Download, Printer, FileText, Check, AlertCircle, ClipboardCheck, ArrowUpRight, School, Upload, Clock3 } from 'lucide-react';
import './style.css';

const nav = [
  ['dashboard','Dashboard',LayoutDashboard], ['master','Data Master',UsersRound],
  ['cases','Kasus Siswa',ClipboardList], ['schedule','Jadwal & Sesi',CalendarDays],
  ['reports','Laporan BK',FileBarChart], ['reference','Data Referensi',BookMarked], ['notifications','Notifikasi',Bell]
];
const groups = {
  master:['students','teachers','classrooms','academic_years','student_class_histories','users'],
  schedule:['counseling_appointments','counseling_sessions','counseling_followups','counseling_attachments','counseling_notes'],
  reference:['genders','roles','case_statuses','case_priorities','counseling_categories','counseling_methods','counseling_media','appointment_statuses','followup_statuses','referral_sources','session_outcomes']
};
const columns={
  students:['nis','name','gender_id','user_id'],teachers:['nip','name','specialization'],
  classrooms:['name','grade_level','academic_year_id','homeroom_teacher_id'],users:['name','username','role_id','is_active'],
  counseling_cases:['case_number','title','student_id','category_id','priority_id','status_id','reported_date'],
  counseling_appointments:['student_id','case_id','appointment_date','start_time','media_id','status_id'],
  counseling_sessions:['case_id','session_number','session_date','method_id','outcome_id'],
  counseling_followups:['case_id','followup_date','status_id','is_completed'],
  counseling_attachments:['case_id','file_name','file_type'],counseling_notes:['case_id','note_title','is_confidential'],
  notifications:['title','message','is_read']
};
const listFields=(key,schema)=>(columns[key]||Object.keys(schema[key]?.fields||{}).filter(k=>!schema[key].fields[k].hidden&&schema[key].fields[k].type!=='text')).filter(k=>schema[key]?.fields[k]);
const appointmentDate=r=>new Date(r.appointment_date+'T'+(r.start_time||'00:00:00'));
const defaultEntity = { master:'students', cases:'counseling_cases', schedule:'counseling_appointments', reference:'counseling_categories', notifications:'notifications' };
const initialPage = () => nav.some(n=>n[0]===location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard';
const today = () => new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const fmt = v => { if (!v) return '—'; const d=new Date(v); return Number.isNaN(+d)?String(v):d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}); };
const fmtTime = v => { const d=new Date(v); return Number.isNaN(+d)?'':d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}); };
async function gql(query, variables={}) {
  const r=await fetch('/graphql',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables})});
  const result=await r.json();
  if (result.errors?.length) throw new Error(result.errors.map(e=>e.message).join(' · '));
  return result.data;
}
const workspaceQuery='query Workspace { workspace }';
const saveMutation='mutation Save($entity:String!,$id:ID,$input:JSON!){save(entity:$entity,id:$id,input:$input)}';
const archiveMutation='mutation Archive($entity:String!,$id:ID!){archive(entity:$entity,id:$id)}';
const rowLabel = (entity, row, schema) => row ? String(row[schema[entity]?.title] ?? row.id) : '—';
function HeroArt() {
  return <svg className="hero-art" viewBox="0 0 330 180" fill="none" aria-hidden="true">
    <defs><linearGradient id="paper" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#d2f5ef"/></linearGradient></defs>
    <circle cx="188" cy="88" r="74" fill="#5eead4" opacity=".13"/>
    <circle cx="188" cy="88" r="57" stroke="#b4fff0" opacity=".35" strokeDasharray="3 5"/>
    <path d="M30 143L143 167 294 120 184 100Z" fill="#0c525f" opacity=".25"/>
    <g transform="translate(84 28) rotate(-8 65 60)">
      <rect x="4" y="6" width="116" height="119" rx="11" fill="#7bcac5"/>
      <rect width="116" height="119" rx="11" fill="url(#paper)"/>
      <rect x="14" y="15" width="42" height="7" rx="3.5" fill="#238e89"/>
      <rect x="14" y="31" width="85" height="4" rx="2" fill="#b4dcd7"/>
      <rect x="14" y="41" width="63" height="4" rx="2" fill="#b4dcd7"/>
      <path d="M15 94h86" stroke="#9fcfc8" strokeWidth="2"/>
      <rect x="22" y="74" width="12" height="20" rx="3" fill="#5cbdb1"/>
      <rect x="43" y="63" width="12" height="31" rx="3" fill="#299e95"/>
      <rect x="64" y="69" width="12" height="25" rx="3" fill="#79c9be"/>
      <rect x="85" y="54" width="12" height="40" rx="3" fill="#127b78"/>
    </g>
    <g transform="translate(202 31) rotate(9 35 25)">
      <path d="M9 0h50a9 9 0 0 1 9 9v25a9 9 0 0 1-9 9H29L15 53V43H9a9 9 0 0 1-9-9V9a9 9 0 0 1 9-9Z" fill="#f0c77a"/>
      <path d="M15 15h38M15 24h29" stroke="#9b681c" strokeWidth="4" strokeLinecap="round" opacity=".7"/>
    </g>
    <circle cx="66" cy="56" r="4" fill="#8fe3d4"/><path d="M266 91v12m-6-6h12" stroke="#a2f5e3" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
}
function App() {
  const [page,setPage]=useState(initialPage);
  const [workspace,setWorkspace]=useState(null);
  const [error,setError]=useState('');
  const [entity,setEntity]=useState(defaultEntity[initialPage()] || 'students');
  const [search,setSearch]=useState('');
  const [modal,setModal]=useState(null);
  const [notice,setNotice]=useState('');
  const [menu,setMenu]=useState(false);
  const [filter,setFilter]=useState({status:'',category:'',from:'',to:''});
  async function refresh() {
    try { const d=await gql(workspaceQuery); setWorkspace(d.workspace); setError(''); }
    catch(e) { setError(e.message); }
  }
  useEffect(()=>{refresh(); const onHash=()=>{const p=initialPage();setPage(p);setEntity(defaultEntity[p]||'students');setSearch('');setMenu(false);};window.addEventListener('hashchange',onHash);return()=>window.removeEventListener('hashchange',onHash);},[]);
  useEffect(()=>{if(notice){const t=setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(t);}},[notice]);
  function navigate(p) { location.hash=p; if(p===page) setMenu(false); }
  const schema=workspace?.entities || {}, data=workspace?.data || {};
  const label=(key,id)=>rowLabel(key,data[key]?.find(r=>String(r.id)===String(id)),schema);
  const nameFor=(key,row)=>rowLabel(key,row,schema);
  const formatted=(key,row,field)=>{
    const f=schema[key]?.fields[field], v=row[field];
    if (v==null || v==='') return '—';
    if (f?.type==='ref') return label(f.entity,v);
    if (f?.type==='date') return fmt(v);
    if (f?.type==='datetime') return fmt(v)+' · '+fmtTime(v);
    if (f?.type==='boolean') return v?'Ya':'Tidak';
    if (f?.type==='file') return row.has_file?'Berkas tersedia':'—';
    return String(v);
  };
  async function submit(values) {
    try {
      await gql(saveMutation,{entity:modal.entity,id:modal.row?.id || null,input:values});
      setModal(null); setNotice('Data berhasil disimpan.'); await refresh();
    } catch(e) { throw e; }
  }
  async function archive() {
    try { await gql(archiveMutation,{entity:modal.entity,id:modal.row.id}); setModal(null);setNotice('Data berhasil diarsipkan.');await refresh(); }
    catch(e) { setNotice(e.message); }
  }
  const title=nav.find(n=>n[0]===page)?.[1];
  const currentGroup=groups[page];
  const rows=(data[entity]||[]).filter(r=>Object.keys(schema[entity]?.fields||{}).filter(k=>schema[entity].fields[k].type!=='file').some(k=>formatted(entity,r,k).toLowerCase().includes(search.toLowerCase())));
  const reportRows=(data.counseling_cases||[]).filter(r=>(!filter.status||String(r.status_id)===filter.status)&&(!filter.category||String(r.category_id)===filter.category)&&(!filter.from||r.reported_date>=filter.from)&&(!filter.to||r.reported_date<=filter.to));
  function exportCsv() {
    const values=[['Judul','Siswa','Kategori','Prioritas','Status','Tanggal'], ...reportRows.map(r=>[r.title,label('students',r.student_id),label('counseling_categories',r.category_id),label('case_priorities',r.priority_id),label('case_statuses',r.status_id),r.reported_date])];
    const csv='\ufeff'+values.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); const a=document.createElement('a');a.href=url;a.download='laporan_simbk.csv';a.click();URL.revokeObjectURL(url);
  }
  return <div className="app-shell">
    {menu&&<button className="scrim" aria-label="Tutup menu" onClick={()=>setMenu(false)}/>}
    <aside className={'sidebar '+(menu?'open':'')}>
      <div className="brand"><div className="brand-mark"><BookOpen size={25} strokeWidth={2.1}/></div><div><strong>SIMBK</strong><small>Ruang Layanan BK</small></div></div>
      <div className="side-rule"/>
      <div className="side-label">RUANG KERJA</div>
      <nav>{nav.map(([id,name,Icon],i)=><React.Fragment key={id}>{i===5&&<div className="side-label secondary">PENGATURAN</div>}<button className={'nav-item '+(page===id?'active':'')} onClick={()=>navigate(id)}><Icon size={19}/><span>{name}</span>{page===id&&<ChevronRight size={15} className="nav-arrow"/>}</button></React.Fragment>)}</nav>
      <div className="side-bottom"><div className="side-avatar"><School size={21}/></div><div><strong>Ruang Demo</strong><small>Data simulasi sekolah</small></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-button" aria-label="Buka menu" onClick={()=>setMenu(true)}><Menu size={22}/></button><div className="crumb"><span>SIMBK</span><ChevronRight size={14}/><strong>{title}</strong></div><div className="top-meta"><CalendarDays size={16}/><span>{today()}</span><div className="top-divider"/><button className="bell-button" aria-label="Notifikasi" onClick={()=>navigate('notifications')}><Bell size={19}/></button></div></header>
      <div className="content">
      {!workspace ? <div className="empty">{error?'API belum tersedia: '+error:'Memuat data…'} {error&&<button className="btn" onClick={refresh}>Coba lagi</button>}</div> :
      page==='dashboard' ? <>
        <div className="page-heading"><div><div className="eyebrow">RINGKASAN</div><h1>Dashboard Layanan BK</h1><p>Pantau aktivitas bimbingan dan konseling sekolah dalam satu tempat.</p></div></div>
        <section className="hero"><div className="hero-copy"><div className="hero-tag"><span/> RUANG LAYANAN</div><h2>Pusat informasi konseling</h2><p>Kelola kasus, jadwal, dan tindak lanjut siswa dengan lebih teratur.</p></div><HeroArt/></section>
        <div className="stat-grid">
          {[
            ['Siswa Terdaftar',(data.students||[]).length,UsersRound,'Data siswa aktif','teal'],
            ['Kasus Tercatat',(data.counseling_cases||[]).length,ClipboardList,'Seluruh kasus aktif','blue'],
            ['Jadwal Konseling',(data.counseling_appointments||[]).length,CalendarClock,'Jadwal tercatat','amber'],
            ['Sesi Konseling',(data.counseling_sessions||[]).length,MessageSquareText,'Sesi terdokumentasi','purple']
          ].map(([l,n,Icon,sub,c])=><div className="stat-card" key={l}><div className={'stat-icon '+c}><Icon size={21}/></div><div className="stat-value">{n}</div><strong>{l}</strong><small>{sub}</small></div>)}
        </div>
        <div className="dashboard-grid">
          <section className="panel"><div className="panel-head"><div><h3>Kasus per Kategori</h3><p>Distribusi kasus yang tercatat</p></div><div className="panel-icon"><Layers3 size={18}/></div></div>
            <div className="bars">{(data.counseling_categories||[]).map((c,i)=>{const n=(data.counseling_cases||[]).filter(r=>r.category_id===c.id).length;const max=Math.max(1,(data.counseling_cases||[]).length);return <div className="bar-row" key={c.id}><div><span>{c.name}</span><strong>{n}</strong></div><div className="bar-track"><div style={{width:(n/max*100)+'%',background:['#159588','#4283bf','#e4a947','#8077c9'][i%4]}}/></div></div>})}</div>
          </section>
          <section className="panel"><div className="panel-head"><div><h3>Jadwal Mendatang</h3><p>Agenda konseling terdekat</p></div><button className="text-link" onClick={()=>navigate('schedule')}>Lihat <ArrowUpRight size={14}/></button></div>
            <div className="agenda">{(data.counseling_appointments||[]).filter(r=>appointmentDate(r)>=new Date()).sort((a,b)=>appointmentDate(a)-appointmentDate(b)).slice(0,3).map(r=><div className="agenda-row" key={r.id}><div className="agenda-icon"><CalendarDays size={18}/></div><div><strong>{r.case_id?label('counseling_cases',r.case_id):label('students',r.student_id)}</strong><small>{fmt(r.appointment_date)} · {r.start_time?.slice(0,5)}</small></div></div>)}
            {!(data.counseling_appointments||[]).some(r=>appointmentDate(r)>=new Date())&&<p className="muted">Belum ada jadwal mendatang.</p>}</div>
          </section>
        </div>
        <section className="panel recent"><div className="panel-head"><div><h3>Kasus Terbaru</h3><p>Catatan layanan yang terakhir ditambahkan</p></div><button className="text-link" onClick={()=>navigate('cases')}>Semua kasus <ArrowUpRight size={14}/></button></div>
          <div className="table-wrap"><table><thead><tr><th>Kasus</th><th>Siswa</th><th>Kategori</th><th>Status</th></tr></thead><tbody>{[...(data.counseling_cases||[])].reverse().slice(0,4).map(r=><tr key={r.id}><td className="strong">{r.title}</td><td>{label('students',r.student_id)}</td><td>{label('counseling_categories',r.category_id)}</td><td><span className="pill">{label('case_statuses',r.status_id)}</span></td></tr>)}</tbody></table></div>
        </section>
      </> : page==='reports' ? <>
        <div className="page-heading"><div><div className="eyebrow">PELAPORAN</div><h1>Laporan Hasil BK</h1><p>Rekap kasus berdasarkan periode, kategori, dan status.</p></div><div className="actions"><button className="btn" onClick={()=>window.print()}><Printer size={16}/> Cetak</button><button className="btn primary" onClick={exportCsv}><Download size={16}/> Ekspor CSV</button></div></div>
        <section className="panel"><div className="filters">
          {['from','to'].map((k,i)=><label key={k}>{i?'Sampai tanggal':'Dari tanggal'}<input type="date" value={filter[k]} onChange={e=>setFilter({...filter,[k]:e.target.value})}/></label>)}
          {[['category','Kategori','counseling_categories'],['status','Status','case_statuses']].map(([k,l,t])=><label key={k}>{l}<select value={filter[k]} onChange={e=>setFilter({...filter,[k]:e.target.value})}><option value="">Semua</option>{(data[t]||[]).map(r=><option value={r.id} key={r.id}>{nameFor(t,r)}</option>)}</select></label>)}
        </div><div className="panel-head"><div><h3>Rekap Kasus</h3><p>{reportRows.length} kasus sesuai filter</p></div></div>
        <div className="table-wrap"><table><thead><tr>{['Kasus','Siswa','Kategori','Prioritas','Status','Tanggal'].map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{reportRows.map(r=><tr key={r.id}><td className="strong">{r.title}</td><td>{label('students',r.student_id)}</td><td>{label('counseling_categories',r.category_id)}</td><td>{label('case_priorities',r.priority_id)}</td><td><span className="pill">{label('case_statuses',r.status_id)}</span></td><td>{fmt(r.reported_date)}</td></tr>)}</tbody></table></div>
        {!reportRows.length&&<p className="empty">Tidak ada data sesuai filter.</p>}</section>
      </> : <>
        <div className="page-heading"><div><div className="eyebrow">{page==='master'?'PENGELOLAAN DATA':page==='reference'?'REFERENSI':'LAYANAN BK'}</div><h1>{title}</h1><p>{page==='master'?'Kelola data dasar siswa, guru, kelas, dan tahun ajaran.':page==='cases'?'Catat dan pantau riwayat penanganan kasus siswa.':page==='schedule'?'Kelola agenda, dokumentasi sesi, dan tindak lanjut.':page==='reference'?'Kelola pilihan dan status yang digunakan dalam layanan BK.':'Kelola pemberitahuan dalam ruang layanan.'}</p></div>
          <button className="btn primary" onClick={()=>setModal({kind:'form',entity})}><Plus size={18}/> Tambah Data</button></div>
        <section className="panel">
          {currentGroup&&<div className="tabs">{currentGroup.map(k=><button key={k} className={entity===k?'selected':''} onClick={()=>{setEntity(k);setSearch('');}}>{schema[k].label}</button>)}</div>}
          <div className="list-head"><div><h3>{schema[entity]?.label}</h3><p>{rows.length} data ditampilkan</p></div><div className="search"><Search size={17}/><input placeholder="Cari data…" value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
          <div className="table-wrap"><table><thead><tr>{listFields(entity,schema).map(k=><th key={k}>{schema[entity].fields[k].label}</th>)}<th>Aksi</th></tr></thead>
            <tbody>{rows.map(r=><tr key={r.id}>{listFields(entity,schema).map((k,i)=><td key={k} className={i===0?'strong':''}>{formatted(entity,r,k)}</td>)}<td><div className="row-actions">{entity==='counseling_attachments'&&<a className="icon-btn" href={'/attachments/'+r.id} title="Unduh"><Download size={15}/></a>}<button className="icon-btn" title="Ubah" onClick={()=>setModal({kind:'form',entity,row:r})}><Pencil size={15}/></button><button className="icon-btn" title="Arsipkan" onClick={()=>setModal({kind:'archive',entity,row:r})}><Archive size={15}/></button></div></td></tr>)}</tbody></table></div>
          {!rows.length&&<div className="empty">Belum ada data untuk ditampilkan.</div>}
        </section>
        {page==='schedule'&&entity==='counseling_appointments'&&<section className="panel recent">
          <div className="panel-head"><div><h3>Dokumentasi Sesi</h3><p>Ringkasan sesi yang telah dicatat</p></div><button className="text-link" onClick={()=>setEntity('counseling_sessions')}>Lihat sesi <ArrowUpRight size={14}/></button></div>
          <div className="table-wrap"><table><thead><tr><th>Tanggal Sesi</th><th>Kasus</th><th>Pembahasan</th></tr></thead><tbody>{(data.counseling_sessions||[]).slice(-4).reverse().map(r=><tr key={r.id}><td>{fmt(r.session_date)}</td><td className="strong">{label('counseling_cases',r.case_id)}</td><td>{r.discussion}</td></tr>)}</tbody></table></div>
          {!(data.counseling_sessions||[]).length&&<p className="muted">Belum ada sesi tercatat.</p>}
        </section>}
      </>}
      </div>
    </main>
    {modal?.kind==='form'&&<RecordForm key={modal.entity+':'+(modal.row?.id||'new')} entity={modal.entity} row={modal.row} schema={schema} data={data} nameFor={nameFor} onClose={()=>setModal(null)} onSave={submit}/>}
    {modal?.kind==='archive'&&<div className="overlay"><div className="dialog"><h2>Arsipkan data?</h2><p>Data akan disembunyikan dari daftar aktif dan tetap tersimpan di database.</p><div className="dialog-actions"><button className="btn" onClick={()=>setModal(null)}>Batal</button><button className="btn primary" onClick={archive}>Arsipkan</button></div></div></div>}
    {notice&&<div className="toast"><Check size={16}/>{notice}</div>}
  </div>;
}
function RecordForm({entity,row,schema,data,nameFor,onClose,onSave}) {
  const fields=Object.fromEntries(Object.entries(schema[entity].fields).filter(([,f])=>!f.hidden));
  const [values,setValues]=useState(()=>Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.type==='file'?'':row?.[k]??(f.type==='boolean'?false:'')])));
  const [errors,setErrors]=useState({});
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [fileName,setFileName]=useState('');
  function change(k,v){setValues(old=>({...old,[k]:v}));setErrors(old=>({...old,[k]:''}));}
  async function fileChange(e) {
    const file=e.target.files?.[0]; if(!file)return;
    if(file.size>2*1024*1024){setErrors(o=>({...o,content_base64:'Ukuran maksimal 2 MB.'}));return;}
    const reader=new FileReader();reader.onload=()=>{change('content_base64',String(reader.result).split(',')[1]);setFileName(file.name);if(!row)change('file_name',file.name);};reader.readAsDataURL(file);
  }
  async function submit(e) {
    e.preventDefault(); const errs={}; const payload={};
    for(const [k,f] of Object.entries(fields)) {
      const v=values[k];
      if(f.type==='file'&&row&&!v)continue;
      if((v===''||v==null)&&!f.optional){errs[k]='Wajib diisi.';continue;}
      if(v!==''&&v!=null&&f.max&&String(v).length>f.max){errs[k]='Maksimal '+f.max+' karakter.';continue;}
      if(v===''&&f.optional)payload[k]=null;
      else if(f.type==='ref'||f.type==='integer')payload[k]=Number(v);
      else if(f.type==='datetime')payload[k]=new Date(v).toISOString();
      else payload[k]=v;
    }
    if(values.start_date&&values.end_date&&values.end_date<values.start_date)errs.end_date='Tanggal selesai harus setelah tanggal mulai.';
    setErrors(errs);if(Object.keys(errs).length)return;
    setBusy(true);setMessage('');try {await onSave(payload);}catch(e){setMessage(e.message);}finally{setBusy(false);}
  }
  function renderField([k,f]) {
    return <label key={k} className={['text','file'].includes(f.type)?'full':''}>{f.label}{!f.optional&&<span className="required"> *</span>}
      {f.type==='ref'?<select value={values[k]} onChange={e=>change(k,e.target.value)}><option value="">Pilih {f.label}</option>{(data[f.entity]||[]).map(r=><option key={r.id} value={r.id}>{nameFor(f.entity,r)}</option>)}</select>
      :f.type==='boolean'?<select value={String(values[k])} onChange={e=>change(k,e.target.value==='true')}><option value="false">Tidak</option><option value="true">Ya</option></select>
      :f.type==='text'?<textarea value={values[k]} onChange={e=>change(k,e.target.value)} rows="3"/>
      :f.type==='file'?<input type="file" onChange={fileChange}/>
      :<input type={f.type==='date'?'date':f.type==='datetime'?'datetime-local':f.type==='time'?'time':f.type==='integer'?'number':'text'} value={f.type==='datetime'&&values[k]?String(values[k]).slice(0,16):f.type==='time'&&values[k]?String(values[k]).slice(0,5):values[k]} onChange={e=>change(k,e.target.value)}/>}
      {errors[k]&&<span className="field-error"><AlertCircle size={13}/> {errors[k]}</span>}
    </label>;
  }
  const required=Object.entries(fields).filter(([,f])=>!f.optional);
  const optional=Object.entries(fields).filter(([,f])=>f.optional);
  return <div className="overlay"><div className="dialog form-dialog" role="dialog" aria-modal="true" aria-label="Form data">
    <div className="dialog-head"><div><div className="eyebrow">FORM DATA</div><h2>{row?'Ubah':'Tambah'} {schema[entity].label}</h2></div><button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={19}/></button></div>
    <form noValidate onSubmit={submit}><div className="form-grid">{required.map(renderField)}</div>
      {!!optional.length&&<details className="optional-fields" open={optional.some(([k])=>!!errors[k])||undefined}><summary>Informasi tambahan</summary><div className="form-grid">{optional.map(renderField)}</div></details>}
      {message&&<div className="field-error">{message}</div>}<div className="dialog-actions"><button type="button" className="btn" onClick={onClose}>Batal</button><button className="btn primary" disabled={busy} type="submit">{busy?'Menyimpan…':'Simpan Data'}</button></div></form>
  </div></div>;
}
createRoot(document.getElementById('root')).render(<App/>);
