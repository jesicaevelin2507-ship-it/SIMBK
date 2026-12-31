import 'dotenv/config';
import { Sequelize, DataTypes } from 'sequelize';
import { entities } from './schema.js';
import path from 'node:path';

const dialect = process.env.DB_DIALECT || 'mysql';
if (!['mysql', 'sqlite'].includes(dialect)) throw new Error('DB_DIALECT harus mysql atau sqlite');
export const sequelize = dialect === 'sqlite'
  ? new Sequelize({ dialect, storage: process.env.DB_STORAGE || path.resolve('simbk_erd.sqlite'), logging: false })
  : new Sequelize(process.env.DB_NAME || 'simbk', process.env.DB_USER || 'root', process.env.DB_PASSWORD || '', {
      dialect, host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
      logging: false, dialectOptions: { charset: 'utf8mb4' }, define: { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' }
    });
const idType = dialect === 'mysql' ? DataTypes.BIGINT.UNSIGNED : DataTypes.INTEGER;
export function dataType(f) {
  return ({ string: () => DataTypes.STRING(f.max || 120), text: () => DataTypes.TEXT,
    ref: () => idType, integer: () => DataTypes.INTEGER, time: () => DataTypes.TIME,
    date: () => DataTypes.DATEONLY, datetime: () => DataTypes.DATE,
    boolean: () => DataTypes.BOOLEAN, file: () => DataTypes.TEXT('long') })[f.type]();
}
export const models = {};
for (const [table, entity] of Object.entries(entities)) {
  const attributes = { id: { type: idType, autoIncrement: true, primaryKey: true } };
  for (const [key, f] of Object.entries(entity.fields)) {
    attributes[key] = { type: dataType(f), allowNull: !!f.optional };
    if (f.type === 'ref') attributes[key].references = { model: f.entity, key: 'id' };
  }
  models[table] = sequelize.define(table, attributes, {
    tableName: table, timestamps: true, paranoid: true,
    createdAt: 'create_at', updatedAt: 'update_at', deletedAt: 'delete_at'
  });
}
for (const [table, entity] of Object.entries(entities)) {
  for (const [key, f] of Object.entries(entity.fields)) {
    if (f.type === 'ref') models[table].belongsTo(models[f.entity], { foreignKey: key, as: 'relation_' + key });
  }
}
export async function migrate() {
  const qi = sequelize.getQueryInterface();
  const tables = (await qi.showAllTables()).map(String);
  if (!tables.includes('schema_migrations')) {
    await qi.createTable('schema_migrations', {
      id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
      create_at: { type: DataTypes.DATE, allowNull: false }, update_at: { type: DataTypes.DATE, allowNull: false },
      delete_at: { type: DataTypes.DATE, allowNull: true }
    }, { engine: 'InnoDB', charset: 'utf8mb4' });
  }
  const [rows] = await sequelize.query("SELECT name FROM schema_migrations WHERE delete_at IS NULL");
  if (rows.some(r => r.name === '001_initial')) return;
  for (const [table, entity] of Object.entries(entities)) {
    if (tables.includes(table)) throw new Error('Migrasi parsial terdeteksi pada ' + table + '. Periksa database sebelum melanjutkan.');
    const columns = { id: { type: idType, primaryKey: true, autoIncrement: true, allowNull: false } };
    for (const [key, f] of Object.entries(entity.fields)) {
      columns[key] = { type: dataType(f), allowNull: !!f.optional };
      if (f.type === 'ref') columns[key].references = { model: f.entity, key: 'id' };
    }
    columns.create_at = { type: DataTypes.DATE, allowNull: false };
    columns.update_at = { type: DataTypes.DATE, allowNull: false };
    columns.delete_at = { type: DataTypes.DATE, allowNull: true };
    await qi.createTable(table, columns, { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' });
  }
  const now = new Date();
  await qi.bulkInsert('schema_migrations', [{ name: '001_initial', create_at: now, update_at: now, delete_at: null }]);
}
