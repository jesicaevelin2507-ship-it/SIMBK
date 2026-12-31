import { GraphQLError, GraphQLScalarType, valueFromASTUntyped } from 'graphql';
import { z } from 'zod';
import { entities } from './schema.js';
import { models, sequelize } from './database.js';

const json = new GraphQLScalarType({
  name: 'JSON', serialize: v => v, parseValue: v => v, parseLiteral: valueFromASTUntyped
});
function entityFor(key) {
  if (!Object.hasOwn(entities, key)) throw new GraphQLError('Jenis data tidak dikenal.');
  return entities[key];
}
function validator(entity) {
  const shape = {};
  for (const [key, f] of Object.entries(entity.fields)) {
    let rule;
    if (f.type === 'ref') rule = z.coerce.number().int().positive();
    else if (f.type === 'integer') rule = z.number().int().nonnegative();
    else if (f.type === 'time') rule = z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/, 'Jam tidak valid');
    else if (f.type === 'boolean') rule = z.boolean();
    else if (f.type === 'date') rule = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v, 'Tanggal tidak valid');
    else if (f.type === 'datetime') rule = z.string().refine(v => !Number.isNaN(Date.parse(v)), 'Waktu tidak valid');
    else if (f.type === 'file') rule = z.string().max(f.max).regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/, 'Berkas tidak valid').min(4);
    else rule = z.string().trim().min(1, 'Wajib diisi').max(f.max || 120);
    shape[key] = f.optional ? rule.nullable().optional() : rule;
  }
  return z.object(shape).strict().superRefine((v, ctx) => {
    if (v.start_date && v.end_date && v.start_date > v.end_date) ctx.addIssue({ code:'custom', path:['end_date'], message:'Tanggal selesai harus setelah tanggal mulai.' });
    if (v.start_time && v.end_time && v.start_time >= v.end_time) ctx.addIssue({ code:'custom', path:['end_time'], message:'Jam selesai harus setelah jam mulai.' });
    if (v.reported_date && v.resolution_date && v.reported_date > v.resolution_date) ctx.addIssue({ code:'custom', path:['resolution_date'], message:'Tanggal selesai mendahului laporan.' });
  });
}
export async function saveRecord(key, input, id = null) {
  const entity = entityFor(key);
  const existing = id != null ? await models[key].findByPk(id) : null;
  if (id != null && !existing) throw new GraphQLError('Data tidak ditemukan.');
  if (existing && key === 'counseling_attachments' && !input.content_base64)
    input = { ...input, content_base64: existing.content_base64 };
  if (key === 'counseling_attachments') input = { ...input, file_path:'database', file_size:Buffer.from(input.content_base64 || '', 'base64').length };
  const parsed = validator(entity).safeParse(input);
  if (!parsed.success) throw new GraphQLError(parsed.error.issues.map(i => (entity.fields[i.path[0]]?.label || 'Data') + ': ' + i.message).join('; '));
  const data = parsed.data;
  for (const [name, f] of Object.entries(entity.fields)) {
    if (f.type === 'ref' && data[name] != null && !await models[f.entity].findByPk(data[name]))
      throw new GraphQLError(f.label + ' tidak ditemukan atau sudah diarsipkan.');
  }
  if (['counseling_followups','counseling_attachments','counseling_notes'].includes(key) && data.session_id) {
    const session = await models.counseling_sessions.findByPk(data.session_id);
    if (session.case_id !== data.case_id) throw new GraphQLError('Sesi harus berasal dari kasus yang sama.');
  }
  if (key === 'counseling_appointments' && data.case_id) {
    const related = await models.counseling_cases.findByPk(data.case_id);
    if (related.student_id !== data.student_id) throw new GraphQLError('Siswa harus sesuai dengan kasus.');
  }
  if (id != null) {
    await existing.update(data);
    return publicRow(existing);
  }
  return publicRow(await models[key].create(data));
}
function publicRow(row) {
  const value = row.get({ plain: true });
  if ('content_base64' in value) { value.has_file = !!value.content_base64; delete value.content_base64; }
  return value;
}
export const typeDefs = `
  scalar JSON
  type Query {
    workspace: JSON!
    records(entity: String!): [JSON!]!
  }
  type Mutation {
    save(entity: String!, id: ID, input: JSON!): JSON!
    archive(entity: String!, id: ID!): Boolean!
  }
`;
export const resolvers = {
  JSON: json,
  Query: {
    async workspace() {
      const data = {};
      for (const key of Object.keys(entities)) {
        const rows = await models[key].findAll({ order: [['id', 'ASC']] });
        data[key] = rows.map(publicRow);
      }
      return { entities, data };
    },
    async records(_, {entity}) {
      entityFor(entity);
      return (await models[entity].findAll({ order: [['id','ASC']] })).map(publicRow);
    }
  },
  Mutation: {
    save: (_, {entity, id, input}) => saveRecord(entity, input, id),
    async archive(_, {entity, id}) {
      entityFor(entity);
      const row = await models[entity].findByPk(id);
      if (!row) throw new GraphQLError('Data tidak ditemukan.');
      await row.destroy();
      return true;
    }
  }
};
