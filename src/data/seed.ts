import courts from './pmr-courts-2013.json';
import education from './pmr-education-2020.json';
import general2020 from './pmr-general-2020.json';
import general2021 from './pmr-general-2021.json';
import health from './pmr-health-2020.json';
import mvd from './pmr-mvd-2015.json';
import social from './pmr-social-2020.json';
import { db, type ArticleRecord, type ListRecord, type PerechenDatabase } from './db';

interface SeedDocument {
  list: ListRecord;
  articles: Omit<ArticleRecord, 'list_id'>[];
}

function parseSourceStatus(status: string): ListRecord['sourceStatus'] {
  if (status === 'confirmed' || status === 'confirmation_required') return status;
  throw new Error(`Неизвестный статус источника перечня: ${status}`);
}

function toSeedDocument(document: typeof general2020): SeedDocument {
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
  toSeedDocument(general2020),
  toSeedDocument(general2021),
  toSeedDocument(courts),
  toSeedDocument(mvd),
  toSeedDocument(health),
  toSeedDocument(education),
  toSeedDocument(social),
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
