import { Card, EmptyState, PageHeader } from '@/components/ui';

export default function NomenclatureCheckPage() {
  return (
    <div>
      <PageHeader title="Проверка номенклатуры" />
      <Card>
        <EmptyState message="Результаты проверки появятся здесь после запуска процесса." />
      </Card>
    </div>
  );
}
