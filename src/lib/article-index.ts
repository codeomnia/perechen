// Простая реализация поиска без тяжелой зависимости, если Fuse.js не подключен глобально
// Или обертка, если вы установили fuse.js
// Для простоты сделаем базовый поиск по подстроке с учетом морфологии (очень упрощенно)

export interface Article {
  id: number;
  code: string;
  title: string;
  retention: string;
  note?: string;
}

export function findArticles(query: string, articles: Article[]): Article[] {
  if (!query) return [];
  const q = query.toLowerCase();
  
  return articles.filter(a => 
    a.code.toLowerCase().includes(q) || 
    a.title.toLowerCase().includes(q) ||
    (a.note && a.note.toLowerCase().includes(q))
  ).slice(0, 10); // Ограничиваем выдачу
}

// Если нужен более умный поиск, можно подключить fuse.js здесь
// import Fuse from 'fuse.js';
// const fuse = new Fuse(articles, { keys: ['title', 'code'] });
// export const search = (q: string) => fuse.search(q);