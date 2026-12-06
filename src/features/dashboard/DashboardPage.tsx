import { PageHeader, Card } from '@/components/ui';

export default function DashboardPage() {
  return (
    <div>
      <PageHeader title="Дашборд" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <Card>
          <h3>Номенклатуры</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>0</p>
        </Card>
        <Card>
          <h3>Акты</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>0</p>
        </Card>
        <Card>
          <h3>Проверено</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>0</p>
        </Card>
      </div>
    </div>
  );
}