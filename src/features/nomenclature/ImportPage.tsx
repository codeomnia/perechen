import { useLocation, useNavigate } from 'react-router-dom';
import { Card, PageHeader } from '@/components/ui';

export default function NomenclatureImportPage() {
  const navigate = useNavigate();
  const location = useLocation();

  if (location.state?.fromOcr) {
    return (
      <div>
        <PageHeader title="Импорт из фото" />
        <Card>
          <p>Данные распознаны. Здесь должен быть предпросмотр таблицы.</p>
          <button onClick={() => navigate('/nomenclature')} style={{ marginTop: '10px' }}>
            Вернуться
          </button>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Импорт номенклатуры" />
      <Card>
        <input type="file" accept=".xlsx,.csv" disabled />
        <p style={{ marginTop: '10px', color: '#666' }}>Выберите файл .xlsx или .csv</p>
      </Card>
    </div>
  );
}
