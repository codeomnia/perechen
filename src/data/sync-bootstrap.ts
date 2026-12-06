const bootstrapKey = 'perechen.sync-bootstrap';

export function getSyncBootstrapUrl() {
  if (typeof localStorage === 'undefined') return import.meta.env.VITE_DEXIE_CLOUD_URL;

  const rawConfiguration = localStorage.getItem(bootstrapKey);
  if (!rawConfiguration) return import.meta.env.VITE_DEXIE_CLOUD_URL;

  const configuration: unknown = JSON.parse(rawConfiguration);
  if (
    typeof configuration === 'object' &&
    configuration !== null &&
    'databaseUrl' in configuration &&
    typeof configuration.databaseUrl === 'string'
  ) {
    return configuration.databaseUrl || undefined;
  }

  throw new Error('Не удалось прочитать сохранённый адрес Dexie Cloud.');
}

export function saveSyncBootstrapUrl(databaseUrl: string) {
  localStorage.setItem(bootstrapKey, JSON.stringify({ databaseUrl }));
}
