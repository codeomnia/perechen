import { PageHeader, Card, EmptyState } from '@/components/ui';
export default function SchedulesPage() {
  return <div><PageHeader title="Перечни" /><Card><EmptyState message="Список перечней..." /></Card></div>;
}
