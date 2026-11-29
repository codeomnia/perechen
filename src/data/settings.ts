import { db, type AppSettings, type PerechenDatabase } from './db';

export const defaultAppSettings: AppSettings = {
  key: 'app',
  theme: 'system',
  ocrThreshold: 0.75,
  sync: {
    databaseUrl: '',
    inviteUrl: '',
    role: 'owner',
  },
};

export async function getAppSettings(database: PerechenDatabase = db) {
  return (await database.app_settings.get('app')) ?? defaultAppSettings;
}

export async function saveAppSettings(
  database: PerechenDatabase,
  settings: Omit<AppSettings, 'key'>,
) {
  if (!Number.isFinite(settings.ocrThreshold) || settings.ocrThreshold < 0 || settings.ocrThreshold > 1) {
    throw new RangeError('Порог OCR должен быть числом от 0 до 1.');
  }

  const savedSettings: AppSettings = { key: 'app', ...settings };
  await database.app_settings.put(savedSettings);
  return savedSettings;
}
