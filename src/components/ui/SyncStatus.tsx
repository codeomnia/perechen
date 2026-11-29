import { useEffect, useState } from 'react';
import { useObservable } from 'dexie-react-hooks';
import { db } from '../../data/db';

const statusLabels: Record<string, string> = {
  'not-started': 'Синхронизация не запущена',
  connecting: 'Подключение к облаку',
  connected: 'Подключено',
  disconnected: 'Соединение временно приостановлено',
  offline: 'Нет подключения к интернету',
  error: 'Ошибка синхронизации',
};

export function SyncStatus() {
  const syncState = useObservable(db.cloud.syncState);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const updateOnlineStatus = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  const status = !online
    ? 'Нет подключения к интернету'
    : (statusLabels[syncState?.status ?? 'not-started'] ?? 'Статус синхронизации неизвестен');

  return (
    <p className="sync-status" role="status" aria-live="polite">
      <span className={`status-dot ${online ? 'status-dot--online' : 'status-dot--offline'}`} aria-hidden="true" />
      {status}
    </p>
  );
}
