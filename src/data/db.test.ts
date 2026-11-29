import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { seedLists } from './seed';
import { createDatabase } from './db';
import { getAppSettings, saveAppSettings } from './settings';
import { saveSyncConfiguration } from './sync';

const databases: ReturnType<typeof createDatabase>[] = [];

function createTestDatabase() {
  const database = createDatabase(`perechen-test-${crypto.randomUUID()}`);
  databases.push(database);
  return database;
}

afterEach(async () => {
  localStorage.removeItem('perechen.sync-bootstrap');
  await Promise.all(databases.splice(0).map(async (database) => {
    database.close();
    await database.delete();
  }));
});

describe('локальная база данных', () => {
  it('создаёт, читает, изменяет и удаляет перечни и статьи', async () => {
    const database = createTestDatabase();
    await database.open();

    const listId = await database.lists.add({
      code: 'test-list',
      title: 'Тестовый перечень',
      source: 'Проверочные данные',
      sourceStatus: 'confirmed',
    });
    const articleId = await database.articles.add({
      list_id: listId,
      index: '1',
      title: 'Срок хранения',
      notes: 'Первое примечание',
    });

    expect(await database.lists.where('code').equals('test-list').first()).toMatchObject({
      title: 'Тестовый перечень',
    });
    expect(await database.articles.where('list_id').equals(listId).count()).toBe(1);

    await database.lists.update(listId, { title: 'Переименованный перечень' });
    expect(await database.lists.where('code').equals('test-list').first()).toMatchObject({
      title: 'Переименованный перечень',
    });

    await database.articles.update(articleId, { notes: 'Обновлённое примечание' });
    expect(await database.articles.get(articleId)).toMatchObject({
      index: '1',
      notes: 'Обновлённое примечание',
    });

    await database.articles.delete(articleId);
    await database.lists.delete(listId);
    expect(await database.articles.count()).toBe(0);
    expect(await database.lists.count()).toBe(0);
  });

  it('сохраняет настройки темы, порога OCR и подключения синхронизации', async () => {
    const database = createTestDatabase();
    await database.open();
    const settings = {
      theme: 'dark' as const,
      ocrThreshold: 0.82,
      sync: {
        databaseUrl: 'https://example.dexie.cloud',
        inviteUrl: '',
        role: 'member' as const,
      },
    };

    await saveAppSettings(database, settings);

    expect(await getAppSettings(database)).toMatchObject(settings);
  });

  it('загружает структуру с известными реквизитами, не перезаписывая данные', async () => {
    const database = createTestDatabase();
    await database.open();

    await seedLists(database);

    const seededList = await database.lists.where('code').equals('rosarchiv-order-77').first();
    expect(seededList).toMatchObject({
      source: 'Приказ Росархива от 02.12.2020 № 77',
      sourceStatus: 'confirmation_required',
    });
    expect(seededList?.title).toBe('Перечень типовых архивных документов… с указанием сроков хранения');
    if (!seededList?.id) throw new Error('В IndexedDB не присвоен идентификатор перечня.');
    await database.lists.update(seededList.id, { title: 'Изменено пользователем' });
    await seedLists(database);
    expect(await database.lists.where('code').equals('rosarchiv-order-77').first()).toMatchObject({
      title: 'Изменено пользователем',
    });
    expect(await database.lists.count()).toBe(3);
    expect(await database.lists.where('code').equals('rosarchiv-order-236').first()).toMatchObject({
      source: 'Приказ Росархива от 20.12.2019 № 236',
      sourceStatus: 'confirmation_required',
    });
    expect(await database.lists.where('code').equals('culture-order-526').first()).toMatchObject({
      source: 'Приказ Минкультуры от 31.03.2015 № 526',
      sourceStatus: 'confirmation_required',
    });
  });

  it('валидирует порог OCR и сохраняет конфигурацию подключения', async () => {
    const database = createTestDatabase();
    await database.open();

    await expect(saveAppSettings(database, {
      theme: 'system',
      ocrThreshold: 1.1,
      sync: { databaseUrl: '', inviteUrl: '', role: 'owner' },
    })).rejects.toThrow('Порог OCR');

    await saveSyncConfiguration({
      databaseUrl: 'https://example.dexie.cloud',
      inviteUrl: '',
      role: 'member',
    }, database);

    expect(await getAppSettings(database)).toMatchObject({
      sync: { databaseUrl: 'https://example.dexie.cloud', role: 'member' },
    });
    expect(localStorage.getItem('perechen.sync-bootstrap')).toContain('example.dexie.cloud');
  });

  it('создаёт все хранилища и хранит снимки в результатах проверок', async () => {
    const database = createTestDatabase();
    await database.open();

    const appTables = database.tables
      .map((table) => table.name)
      .filter((name) => !name.startsWith('$') && !['members', 'roles', 'realms'].includes(name));
    expect(appTables).toEqual([
      'lists',
      'articles',
      'nomenclatures',
      'nomenclature_items',
      'acts',
      'act_items',
      'check_results',
      'act_results',
      'app_settings',
    ]);
    expect(database.lists.schema.indexes.some((index) => index.name === 'code' && index.unique)).toBe(true);
    expect(database.lists.schema.indexes.some((index) => index.name === 'title')).toBe(true);

    const id = await database.check_results.add({
      nomenclature_id: 'nomenclature-1',
      timestamp: Date.UTC(2026, 0, 1),
      snapshot: { title: 'Снимок номенклатуры' },
      results: [{ article: '1', status: 'found' }],
    });
    expect(await database.check_results.get(id)).toMatchObject({
      snapshot: { title: 'Снимок номенклатуры' },
    });
  });
});
