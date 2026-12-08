import { db, type ArticleRecord, type ListRecord, type PerechenDatabase } from './db';

interface SeedDocument {
  list: ListRecord;
  articles: Omit<ArticleRecord, 'list_id'>[];
}

/**
 * Файлы с производными данными перечней лежат рядом и загружаются
 * отдельными чанками: основной бандл приложения остаётся лёгким,
 * а перечни подгружаются сразу после старта.
 */
const dataModules = import.meta.glob<unknown>('./pmr-*.json');

function parseSourceStatus(status: string): ListRecord['sourceStatus'] {
  if (status === 'confirmed' || status === 'confirmation_required') return status;
  throw new Error('Неизвестный статус источника перечня: ' + status);
}

function toSeedDocument(document: { default: SeedDocument }): SeedDocument {
  const source = document.default;
  return {
    list: {
      code: source.list.code,
      title: source.list.title,
      source: source.list.source,
      sourceStatus: parseSourceStatus(source.list.sourceStatus),
    },
    articles: source.articles,
  };
}

export async function seedLists(database: PerechenDatabase = db): Promise<void> {
  const documents: SeedDocument[] = [];

  for (const path of Object.keys(dataModules).sort()) {
    const module = (await dataModules[path]()) as { default: SeedDocument };
    documents.push(toSeedDocument(module));
  }

  await database.transaction('rw', database.lists, database.articles, async () => {
    for (const document of documents) {
      const existing = await database.lists.where('code').equals(document.list.code).first();
      if (existing) continue;

      const listId = await database.lists.add(document.list);
      if (document.articles.length > 0) {
        await database.articles.bulkAdd(
          document.articles.map((article) => ({ ...article, list_id: listId })),
        );
      }
    }
  });
}
