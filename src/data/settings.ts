import { db, type AppSettings, type PerechenDatabase } from './db';

export const defaultAppSettings: AppSettings = {
  key: 'app',
  theme: 'system',
  ocrThreshold: 0.75,
  matchThreshold: 0.35,
  sync: {
    databaseUrl: '',
    inviteUrl: '',
    role: 'owner',
  },
};

export async function getAppSettings(database: PerechenDatabase = db) {
  const stored = (await database.app_settings.get('app')) ?? defaultAppSettings;
  return {
    ...stored,
    matchThreshold: stored.matchThreshold ?? defaultAppSettings.matchThreshold,
  };
}

export async function saveAppSettings(
  database: PerechenDatabase,
  settings: Omit<AppSettings, 'key' | 'matchThreshold'> & { matchThreshold?: number },
) {
  if (!Number.isFinite(settings.ocrThreshold) || settings.ocrThreshold < 0 || settings.ocrThreshold > 1) {
    throw new RangeError('Порог OCR должен быть числом от 0 до 1.');
  }

  const matchThreshold = settings.matchThreshold ?? defaultAppSettings.matchThreshold;
  if (!Number.isFinite(matchThreshold) || matchThreshold < 0.05 || matchThreshold > 0.9) {
    throw new RangeError('Порог подбора статьи должен быть числом от 0.05 до 0.9.');
  }

  const savedSettings: AppSettings = { key: 'app', ...settings, matchThreshold };
  await database.app_settings.put(savedSettings);
  return savedSettings;
}
