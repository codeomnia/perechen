import { Card, EmptyState, PageHeader } from '@/components/ui';

export default function ActCheckPage() {
  return (
    <div>
      <PageHeader title="Проверка акта" />
      <Card>
        <EmptyState message="Анализ позиций акта..." />
      </Card>
    </div>
  );
}
