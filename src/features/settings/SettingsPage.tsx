import { PageHeader, Card } from '@/components/ui';

export default function SettingsPage() {
  return (
    <div>
      <PageHeader title="Настройки" />
      <Card>
        <h3>Общие настройки</h3>
        <p>Здесь будут настройки порогов поиска, маппинга колонок и управления перечнями.</p>
        <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid #eee' }} />
        <h3>Данные</h3>
        <button style={{ color: 'red', background: 'none', border: 'none', cursor: 'pointer' }}>
          Очистить все данные приложения
        </button>
      </Card>
    </div>
  );
}