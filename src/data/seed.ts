import order77 from './rosarchiv-order-77.json';
import order236 from './rosarchiv-order-236.json';
import order526 from './culture-order-526.json';
import { db, type ArticleRecord, type ListRecord, type PerechenDatabase } from './db';

interface SeedDocument {
  list: ListRecord;
  articles: Omit<ArticleRecord, 'list_id'>[];
}

function parseSourceStatus(status: string): ListRecord['sourceStatus'] {
  if (status === 'confirmed' || status === 'confirmation_required') return status;
  throw new Error(`Неизвестный статус источника перечня: ${status}`);
}

function toSeedDocument(document: typeof order77): SeedDocument {
  return {
    list: {
      code: document.list.code,
      title: document.list.title,
      source: document.list.source,
      sourceStatus: parseSourceStatus(document.list.sourceStatus),
    },
    articles: document.articles,
  };
}

const seedDocuments: SeedDocument[] = [
  toSeedDocument(order236),
  toSeedDocument(order526),
  toSeedDocument(order77),
];

export async function seedLists(database: PerechenDatabase = db) {
  await database.transaction('rw', database.lists, database.articles, async () => {
    for (const document of seedDocuments) {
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
