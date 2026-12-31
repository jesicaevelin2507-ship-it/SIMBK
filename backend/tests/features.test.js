import test from 'node:test';
import assert from 'node:assert/strict';
const url = process.env.TEST_URL || 'http://127.0.0.1:4000/graphql';
async function request(query,variables={}) {
  const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query,variables})});
  return response.json();
}
test('Workspace, create, read, update, validation and soft archive', async () => {
  const initial=await request('query { workspace }');
  assert.equal(initial.errors,undefined);
  const data=initial.data.workspace.data;
  assert.ok(data.students.length && data.teachers.length && data.counseling_categories.length);
  const input={case_number:'TEST-'+Date.now(),title:'Uji fitur',student_id:data.students[0].id,counselor_id:data.teachers[0].id,
    category_id:data.counseling_categories[0].id,priority_id:data.case_priorities[0].id,
    status_id:data.case_statuses[0].id,reported_date:'2026-12-29',description:'Pengujian fungsional'};
  const mutation='mutation($entity:String!,$id:ID,$input:JSON!){save(entity:$entity,id:$id,input:$input)}';
  const entity='counseling_cases';
  const created=await request(mutation,{entity,input});
  assert.equal(created.errors,undefined);
  const id=created.data.save.id;
  const read=await request('query($entity:String!){records(entity:$entity)}',{entity});
  assert.ok(read.data.records.some(r=>r.id===id));
  const updated=await request(mutation,{entity,id:String(id),input:{...input,title:'Uji perubahan '+id}});
  assert.equal(updated.data.save.title,'Uji perubahan '+id);
  const invalid=await request(mutation,{entity,input:{...input,title:''}});
  assert.ok(invalid.errors?.length);
  const archived=await request('mutation($entity:String!,$id:ID!){archive(entity:$entity,id:$id)}',{entity,id:String(id)});
  assert.equal(archived.data.archive,true);
  const after=await request('query($entity:String!){records(entity:$entity)}',{entity});
  assert.ok(!after.data.records.some(r=>r.id===id));
});
test('Master dan rangkaian layanan konseling', async () => {
  const initial=await request('query { workspace }');
  const d=initial.data.workspace.data;
  const save='mutation($entity:String!,$input:JSON!){save(entity:$entity,input:$input)}';
  const archive='mutation($entity:String!,$id:ID!){archive(entity:$entity,id:$id)}';
  const created=[];
  async function add(entity,input){
    const r=await request(save,{entity,input});
    assert.equal(r.errors,undefined,JSON.stringify(r.errors));
    created.push([entity,r.data.save.id]);return r.data.save.id;
  }
  const student=await add('students',{nis:'TEST-'+Date.now(),name:'Siswa Uji',gender_id:d.genders[0].id});
  const counselor=d.teachers[0].id;
  const caseId=await add('counseling_cases',{case_number:'UJI-'+Date.now(),title:'Kasus Uji',student_id:student,counselor_id:counselor,
    category_id:d.counseling_categories[0].id,priority_id:d.case_priorities[0].id,status_id:d.case_statuses[0].id,
    description:'Data uji',reported_date:'2026-12-29'});
  await add('counseling_appointments',{student_id:student,counselor_id:counselor,case_id:caseId,appointment_date:'2026-12-30',
    start_time:'09:00',end_time:'10:00',media_id:d.counseling_media[0].id,status_id:d.appointment_statuses[0].id});
  const session=await add('counseling_sessions',{case_id:caseId,counselor_id:counselor,method_id:d.counseling_methods[0].id,
    session_number:1,session_date:'2026-12-30'});
  await add('counseling_followups',{case_id:caseId,session_id:session,counselor_id:counselor,followup_date:'2027-01-02',
    description:'Tindak lanjut uji',status_id:d.followup_statuses[0].id,is_completed:false});
  await add('counseling_notes',{case_id:caseId,session_id:session,counselor_id:counselor,note_content:'Catatan uji',is_confidential:false});
  await add('counseling_attachments',{case_id:caseId,session_id:session,uploaded_by:d.users[0].id,file_name:'contoh.txt',
    content_base64:Buffer.from('Contoh').toString('base64')});
  for(const [entity,id] of created.reverse()){
    const r=await request(archive,{entity,id:String(id)});
    assert.equal(r.data.archive,true,JSON.stringify(r.errors));
  }
});
