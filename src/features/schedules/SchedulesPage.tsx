import { PageHeader, Card, EmptyState } from '@/components/ui';

export default function SchedulesPage() {
  return (
    <div>
      <PageHeader title="Перечни" subtitle="Управление типовыми перечнями документов" />
      <Card>
        <EmptyState message="Здесь будет список из 8 загруженных перечней с возможностью включения/выключения." />
        <p style={{marginTop: '10px', fontSize: '14px'}}>
          * Данные загружаются автоматически при первом запуске из файлов schedule-01...08.json
        </p>
      </Card>
    </div>
  );
}

// Заглушка для страницы статей перечня
export function ScheduleArticlesPage() {
  return <div><PageHeader title="Статьи перечня" /><Card><EmptyState message="Список статей..." /></Card></div>;
}