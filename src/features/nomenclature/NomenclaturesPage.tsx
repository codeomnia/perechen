import { Link } from 'react-router-dom';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';

export default function NomenclaturesPage() {
  return (
    <div>
      <PageHeader
        title="Номенклатуры дел"
        actions={<Link to="/nomenclature/import"><Button>Импорт</Button></Link>}
      />
      <Card>
        <EmptyState message="Список номенклатур пуст. Загрузите файл Excel или CSV." />
      </Card>
    </div>
  );
}
