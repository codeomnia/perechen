// NomenclaturesPage.tsx
import { Link } from 'react-router-dom';
import { PageHeader, Card, Button, EmptyState } from '@/components/ui';
export default function NomenclaturesPage() {
  return <div><PageHeader title="Номенклатуры" actions={<Link to="/nomenclature/import"><Button>Импорт</Button></Link>} /><Card><EmptyState message="Список номенклатур пуст." /></Card></div>;
}

// ImportPage.tsx
import { useNavigate, useLocation } from 'react-router-dom';
import { PageHeader, Card } from '@/components/ui';
export default function NomenclatureImportPage() {
  const navigate = useNavigate();
  const location = useLocation();
  if (location.state?.fromOcr) return <div><PageHeader title="Импорт из фото" /><Card><p>Данные распознаны.</p><button onClick={() => navigate('/nomenclature')} style={{marginTop:'10px'}}>Вернуться</button></Card></div>;
  return <div><PageHeader title="Импорт номенклатуры" /><Card><input type="file" accept=".xlsx,.csv" disabled /><p style={{marginTop:'10px',color:'#666'}}>Выберите файл .xlsx или .csv</p></Card></div>;
}

// CheckPage.tsx
import { PageHeader, Card, EmptyState } from '@/components/ui';
export default function NomenclatureCheckPage() {
  return <div><PageHeader title="Проверка номенклатуры" /><Card><EmptyState message="Результаты проверки..." /></Card></div>;
}
