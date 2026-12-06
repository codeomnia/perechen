import Dexie from 'dexie';

export const db = new Dexie('PerechenDB');
db.version(1).stores({
  schedules: '++id, name',
  nomenclatures: '++id, year, organization',
  cases: '++id, nomenclatureId, code',
  acts: '++id, number, date',
  act_items: '++id, actId',
  settings: 'key'
});