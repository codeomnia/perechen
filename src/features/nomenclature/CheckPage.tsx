// src/features/nomenclature/NomenclaturesPage.tsx
import { Link } from 'react-router-dom';
import { PageHeader, Card, Button, EmptyState } from '@/components/ui';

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

// src/features/nomenclature/ImportPage.tsx (Заглушка, если нет полной версии)
import { useNavigate, useLocation } from 'react-router-dom';
import { PageHeader, Card } from '@/components/ui';

export default function NomenclatureImportPage() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Проверка на вход из OCR
  if (location.state?.fromOcr) {
    return (
      <div>
        <PageHeader title="Импорт из фото" />
        <Card>
          <p>Данные распознаны. Здесь должен быть предпросмотр таблицы.</p>
          <button onClick={() => navigate('/nomenclature')} style={{marginTop: '10px'}}>Вернуться</button>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Импорт номенклатуры" />
      <Card>
        <input type="file" accept=".xlsx,.csv" disabled />
        <p style={{marginTop: '10px', color: '#666'}}>Выберите файл .xlsx или .csv</p>
      </Card>
    </div>
  );
}

// src/features/nomenclature/CheckPage.tsx
import { PageHeader, Card, EmptyState } from '@/components/ui';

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
