import { Link } from 'react-router-dom';
import { Card, PageHeader } from '@/components/ui';
import { usePageTitle } from '@/lib/page-title';

export default function AboutPage() {
  usePageTitle('О программе');

  return (
    <div>
      <PageHeader title="О программе" subtitle="Перечень — проверка номенклатур дел и актов об уничтожении" />

      <div className="columns">
        <Card className="panel">
          <h2>Возможности</h2>
          <ul className="feature-list">
            <li>Проверка номенклатурных дел по перечням типовых архивных документов ПМР.</li>
            <li>Проверка позиций актов об уничтожении: срок, истечение срока хранения, требования ЭПК.</li>
            <li>Нечёткий подбор статьи перечня по заголовку дела (Fuse.js).</li>
            <li>Импорт из Excel/CSV, распознавание изображений (Tesseract.js).</li>
            <li>Выгрузка протокола проверки в XLSX и PDF.</li>
            <li>Полная работа офлайн: данные хранятся в браузере (IndexedDB).</li>
          </ul>
        </Card>

        <Card className="panel">
          <h2>Технологии</h2>
          <p>React 19, Vite, TypeScript, Dexie (IndexedDB), Dexie Cloud, Fuse.js, Tesseract.js, SheetJS.</p>
          <p>
            <strong>Разработчик:</strong> Codeomnia ·{' '}
            <a href="https://github.com/codeomnia/perechen" target="_blank" rel="noreferrer">
              исходный код на GitHub
            </a>
          </p>
          <p className="muted small">
            Приложение даёт рекомендации и не заменяет решение экспертно-проверочной комиссии. Ответственность
            за выводы остаётся за специалистом архивного контроля.
          </p>
          <p className="legal-disclaimer">
            <Link to="/settings">Настройки приложения</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
