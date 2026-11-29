import 'fake-indexeddb/auto';
import Dexie from 'dexie';

class ProbeDatabase extends Dexie {
  constructor(name) {
    super(name);
    this.version(1).stores({
      lists: '@id, &code',
      articles: '@id, code, listId, [listId+code]',
    });
  }
}

function errorName(error) {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    return String(error.name);
  }
  return error instanceof Error ? error.name : 'unknown';
}

const probeName =
  `perechen-dexie-probe-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
await Dexie.delete(probeName);
const database = new ProbeDatabase(probeName);

try {
  await database.open();

  const firstListId = await database.lists.put({ code: '01-02' });
  let uniqueCode = 'allowed';
  try {
    await database.lists.put({ code: '01-02' });
  } catch (error) {
    uniqueCode = errorName(error);
  }

  const firstArticleId = await database.articles.put({ code: '01-02', listId: 'A' });
  const compoundDifferentListId = await database.articles.put({ code: '01-02', listId: 'B' });
  const compoundSameListId = await database.articles.put({ code: '01-02', listId: 'A' });
  const explicitArticleId = await database.articles.put({
    id: 'explicit-article',
    code: 'explicit-code',
    listId: 'D',
  });
  const autoIdOne = await database.articles.put({ code: 'auto-one', listId: 'C' });
  const autoIdTwo = await database.articles.put({ code: 'auto-two', listId: 'C' });

  const result = {
    uniqueCode,
    compoundDifferentListId: {
      id: compoundDifferentListId,
      present: Boolean(await database.articles.get(compoundDifferentListId)),
    },
    compoundSameListId: {
      id: compoundSameListId,
      present: Boolean(await database.articles.get(compoundSameListId)),
    },
    autoIdOne: {
      id: autoIdOne,
      present: Boolean(await database.articles.get(autoIdOne)),
    },
    autoIdTwo: {
      id: autoIdTwo,
      present: Boolean(await database.articles.get(autoIdTwo)),
    },
    idsAreDistinct: autoIdOne !== autoIdTwo,
    explicitArticleId: {
      id: explicitArticleId,
      present: Boolean(await database.articles.get(explicitArticleId)),
    },
    firstListId,
  };

  console.log(`[Dexie probe] ${JSON.stringify(result)}`);
} finally {
  database.close();
  await database.delete();
}
