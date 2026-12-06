import { PageHeader, Card } from '@/components/ui';

export default function AboutPage() {
  return (
    <div>
      <PageHeader title="О программе" />
      <Card>
        <h2>Перечень v1.0.0</h2>
        <p>Инструмент для проверки номенклатур дел и актов об уничтожении.</p>
        <p><strong>Разработчик:</strong> Codeomnia</p>
        <p><strong>Технологии:</strong> React, Vite, Dexie, Tauri</p>
        <p style={{ marginTop: '20px', fontSize: '12px', color: '#888' }}>
          Приложение работает полностью офлайн. Все данные хранятся локально в браузере.
        </p>
      </Card>
    </div>
  );
}