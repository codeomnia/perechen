import { db, type SyncConfiguration } from './db';
import { getAppSettings, saveAppSettings } from './settings';
import { saveSyncBootstrapUrl } from './sync-bootstrap';

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function getDatabaseUrl(configuration: SyncConfiguration) {
  const databaseUrl = configuration.databaseUrl.trim();
  if (databaseUrl) return databaseUrl;

  if (configuration.inviteUrl.trim()) {
    const inviteUrl = new URL(configuration.inviteUrl);
    if (inviteUrl.hostname.endsWith('.dexie.cloud')) return inviteUrl.origin;
  }

  throw new Error('Укажите адрес базы Dexie Cloud или ссылку приглашения Dexie Cloud.');
}

export async function saveSyncConfiguration(
  configuration: SyncConfiguration,
  database = db,
) {
  const databaseUrl = getDatabaseUrl(configuration);
  if (!isHttpsUrl(databaseUrl) || !new URL(databaseUrl).hostname.endsWith('.dexie.cloud')) {
    throw new Error('Адрес базы должен вести на HTTPS-домен Dexie Cloud.');
  }
  if (configuration.inviteUrl && !isHttpsUrl(configuration.inviteUrl)) {
    throw new Error('Ссылка приглашения должна использовать HTTPS.');
  }

  const settings = await getAppSettings(database);
  await saveAppSettings(database, { ...settings, sync: { ...configuration, databaseUrl } });
  saveSyncBootstrapUrl(databaseUrl);
  return databaseUrl;
}

export async function loginToCloud() {
  if (!db.cloud) throw new Error('Dexie Cloud недоступен в этой сборке.');
  try {
    await db.cloud.login();
  } catch (error) {
    if (error instanceof Error && /databaseUrl|not configured|no database/i.test(error.message)) {
      throw new Error(
        'Синхронизация не настроена: укажите адрес базы Dexie Cloud в настройках приложения.'
      );
    }
    throw error instanceof Error ? error : new Error('Не удалось войти в Dexie Cloud.');
  }
}
