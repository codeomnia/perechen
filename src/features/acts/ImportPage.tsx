import { Card, PageHeader } from '@/components/ui';

export default function ActImportPage() {
  return (
    <div>
      <PageHeader title="Импорт акта" />
      <Card>
        <input type="file" accept=".xlsx,.csv" disabled />
        <p style={{ marginTop: '10px', color: '#666' }}>Загрузите позиции акта</p>
      </Card>
    </div>
  );
}
