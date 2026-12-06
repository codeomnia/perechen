import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Card, Button } from '@/components/ui';
// Имитация функции распознавания
const mockRecognize = () => Promise.resolve("Распознанный текст...\n01-01 Дела постоянные\n01-02 Дела временные");

export default function PhotoImportPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    setLoading(true);
    await mockRecognize();
    setLoading(false);
    // Переход к импорту с данными
    navigate('/nomenclature/import', { state: { fromOcr: true, lines: ['Тест'] } });
  };

  return (
    <div>
      <PageHeader title="Импорт по фото и сканам" />
      <Card>
        <p>Загрузите фото документа или PDF-скан для автоматического распознавания текста.</p>
        <input type="file" accept="image/*,.pdf" disabled style={{ marginTop: '10px' }} />
        
        {loading ? (
          <p style={{marginTop: '10px'}}>Распознавание...</p>
        ) : (
          <Button onClick={handleUpload} style={{ marginTop: '10px' }}>Обработать (Демо)</Button>
        )}
      </Card>
    </div>
  );
}