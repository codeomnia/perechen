// src/features/acts/ActsPage.tsx
import { Link } from 'react-router-dom';
import { PageHeader, Card, Button, EmptyState } from '@/components/ui';

export default function ActsPage() {
  return (
    <div>
      <PageHeader 
        title="Акты об уничтожении" 
        actions={<Link to="/acts/import"><Button>Новый акт</Button></Link>}
      />
      <Card>
        <EmptyState message="Список актов пуст." />
      </Card>
    </div>
  );
}

// src/features/acts/ImportPage.tsx
import { PageHeader, Card } from '@/components/ui';

export default function ActImportPage() {
  return (
    <div>
      <PageHeader title="Импорт акта" />
      <Card>
        <input type="file" accept=".xlsx,.csv" disabled />
        <p style={{marginTop: '10px', color: '#666'}}>Загрузите позиции акта</p>
      </Card>
    </div>
  );
}

// src/features/acts/CheckPage.tsx
import { PageHeader, Card, EmptyState } from '@/components/ui';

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