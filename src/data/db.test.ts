import 'fake-indexeddb/auto';
import Dexie, { type Table } from 'dexie';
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
  it('проверяет фактическое behaviour ключей Dexie для итоговой схемы v1', async () => {
    class ProbeDatabase extends Dexie {
      lists!: Table<{ id?: string; code: string }, string>;
      articles!: Table<{ id?: string; code: string; listId: string }, string>;

      constructor(name: string) {
        super(name);
        this.version(1).stores({
          lists: '@id, &code',
          articles: '@id, code, listId, [listId+code]',
        });
      }
    }

    const database = new ProbeDatabase(`perechen-probe-${crypto.randomUUID()}`);

    try {
      await database.open();

      const firstListId = await database.lists.put({ code: '01-02' });
      let uniqueCodeConstraintErrorName = 'none';
      try {
        await database.lists.put({ code: '01-02' });
      } catch (error) {
        uniqueCodeConstraintErrorName =
          typeof error === 'object' && error !== null && 'name' in error
            ? String(error.name)
            : error instanceof Error
              ? error.name
              : 'unknown';
      }
      expect(uniqueCodeConstraintErrorName).not.toBe('none');

      const firstArticleId = await database.articles.put({ code: '01-02', listId: 'A' });
      const sameCodeDifferentListId = await database.articles.put({ code: '01-02', listId: 'B' });
      const duplicateSameListId = await database.articles.put({ code: '01-02', listId: 'A' });
      const compoundSameListButExplicitId = await database.articles.put({
        id: 'explicit-article',
        code: '01-02',
        listId: 'A',
      });

      expect(await database.articles.get(firstArticleId)).toBeDefined();
      expect(await database.articles.get(sameCodeDifferentListId)).toBeDefined();
      expect(await database.articles.get(duplicateSameListId)).toBeDefined();
      expect(compoundSameListButExplicitId).toBe('explicit-article');

      const autoIdOne = await database.articles.put({ code: 'auto-one', listId: 'C' });
      const autoIdTwo = await database.articles.put({ code: 'auto-two', listId: 'C' });
      expect(autoIdOne).not.toBe('');
      expect(autoIdTwo).not.toBe('');
      expect(autoIdOne).not.toBe(autoIdTwo);
      expect(await database.articles.get(autoIdOne)).toBeDefined();
      expect(await database.articles.get(autoIdTwo)).toBeDefined();

      console.info(
        '[Dexie probe]',
        JSON.stringify({
          uniqueCode: uniqueCodeConstraintErrorName,
          compoundSameKeyDifferentListIds: 'allowed',
          compoundSameKeySameListId: 'allowed',
          autoIdOne,
          autoIdTwo,
          explicitId: compoundSameListButExplicitId,
          firstListId,
        }),
      );
    } finally {
      database.close();
      await database.delete();
    }
  });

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

  it('загружает перечни ПМР с фактическими статьями и не перезаписывает данные', async () => {
    const database = createTestDatabase();
    await database.open();

    await seedLists(database);

    const seededList = await database.lists.where('code').equals('pmr-general-2020').first();
    expect(seededList).toMatchObject({
      source: 'Приказ Государственной службы управления документацией и архивами ПМР от 12.05.2020 № 33; регистрационный № 9568 от 25.06.2020; САЗ 20-26',
      sourceStatus: 'confirmation_required',
    });
    if (!seededList?.id) throw new Error('В IndexedDB не присвоен идентификатор перечня.');
    await database.lists.update(seededList.id, { title: 'Изменено пользователем' });
    await seedLists(database);
    expect(await database.lists.where('code').equals('pmr-general-2020').first()).toMatchObject({
      title: 'Изменено пользователем',
    });
    expect(await database.lists.count()).toBe(7);

    const expectedArticleCounts = {
      'pmr-courts-2013': 262,
      'pmr-education-2020': 1010,
      'pmr-general-2020': 652,
      'pmr-general-2021': 652,
      'pmr-health-2020': 1102,
      'pmr-mvd-2015': 441,
      'pmr-social-2020': 371,
    };
    for (const [code, expectedCount] of Object.entries(expectedArticleCounts)) {
      const list = await database.lists.where('code').equals(code).first();
      if (!list?.id) throw new Error(`В IndexedDB не загружен перечень ${code}.`);
      expect(await database.articles.where('list_id').equals(list.id).count()).toBe(expectedCount);
    }

    let totalArticleCount = 0;
    for (const list of await database.lists.toArray()) {
      if (!list.id) throw new Error(`У перечня ${list.code} отсутствует идентификатор.`);
      const articles = await database.articles.where('list_id').equals(list.id).toArray();
      totalArticleCount += articles.length;
      const seenIndexes = new Set<string>();
      for (const article of articles) {
        const key = `${article.list_id}:${article.index}`;
        expect(seenIndexes.has(key)).toBe(false);
        seenIndexes.add(key);
      }
    }
    expect(totalArticleCount).toBe(4490);

    expect(await database.lists.where('code').equals('pmr-general-2021').first()).toMatchObject({
      source: 'Приказ Государственной службы управления документацией и архивами ПМР от 15.06.2021 № 58; регистрационный № 10403 от 21.07.2021; САЗ 21-29',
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
