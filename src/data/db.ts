import Dexie, { type Table } from 'dexie';
import dexieCloud from 'dexie-cloud-addon';
import { getSyncBootstrapUrl } from './sync-bootstrap';

export type AppTheme = 'light' | 'dark' | 'system';
export type AccessRole = 'owner' | 'member';
export type SourceStatus = 'confirmed' | 'confirmation_required';

export interface ListRecord {
  id?: string;
  code: string;
  title: string;
  source: string;
  sourceStatus: SourceStatus;
}

export interface ArticleRecord {
  id?: string;
  list_id: string;
  index: string;
  title: string;
  retentionPeriod?: string;
  notes: string;
  section?: string[];
  qualifiers?: string[];
  needsReview?: boolean;
}

export interface NomenclatureRecord {
  id?: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  /** Перечень, по которому выполняется проверка. */
  listCode?: string;
  /** Год, на который составлена номенклатура. */
  year?: number;
}

export interface NomenclatureItemRecord {
  id?: string;
  nomenclature_id: string;
  index: string;
  title: string;
  notes: string;
  /** Срок хранения по номенклатуре. */
  retention?: string;
  /** Год создания дела. */
  year?: number;
  /** Номер статьи перечня, если он указан в файле. */
  articleIndex?: string;
  /** Количество дел. */
  quantity?: number;
}

export interface ActRecord {
  id?: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  /** Номер акта. */
  number?: string;
  /** Дата акта. */
  date?: string;
  /** Перечень, по которому выполняется проверка. */
  listCode?: string;
  /** Номенклатура, к которой относится акт. */
  nomenclatureId?: string;
}

export interface ActItemRecord {
  id?: string;
  act_id: string;
  index: string;
  title: string;
  notes: string;
  /** Срок хранения, указанный в акте. */
  retention?: string;
  /** Год создания дела. */
  year?: number;
  /** Номер статьи перечня. */
  articleIndex?: string;
  /** Количество дел. */
  quantity?: number;
  /** Итог проверки позиции. */
  status?: string;
  /** Комментарий специалисту. */
  comment?: string;
  /** Наименование сопоставленной статьи. */
  articleTitle?: string;
  /** Дата окончания хранения. */
  storeUntil?: string;
}

export interface CheckResultRecord {
  id?: string;
  nomenclature_id: string;
  timestamp: number;
  snapshot: unknown;
  results: unknown;
}

export interface ActResultRecord {
  id?: string;
  act_id: string;
  timestamp: number;
  snapshot: unknown;
  results: unknown;
}

export interface SyncConfiguration {
  databaseUrl: string;
  inviteUrl: string;
  role: AccessRole;
}

export interface AppSettings {
  key: 'app';
  theme: AppTheme;
  ocrThreshold: number;
  /** Порог нечёткого подбора статьи перечня. */
  matchThreshold: number;
  sync: SyncConfiguration;
}

export class PerechenDatabase extends Dexie {
  lists!: Table<ListRecord, string>;
  articles!: Table<ArticleRecord, string>;
  nomenclatures!: Table<NomenclatureRecord, string>;
  nomenclature_items!: Table<NomenclatureItemRecord, string>;
  acts!: Table<ActRecord, string>;
  act_items!: Table<ActItemRecord, string>;
  check_results!: Table<CheckResultRecord, string>;
  act_results!: Table<ActResultRecord, string>;
  app_settings!: Table<AppSettings, string>;

  constructor(name: string, databaseUrl?: string) {
    super(name, { addons: [dexieCloud] });

    this.version(1).stores({
      lists: '@id, &code, title',
      articles: '@id, index, list_id, [list_id+index]',
      nomenclatures: '@id',
      nomenclature_items: '@id, nomenclature_id',
      acts: '@id',
      act_items: '@id, act_id',
      check_results: '@id, nomenclature_id, timestamp',
      act_results: '@id, act_id, timestamp',
      app_settings: 'key',
    });

    if (databaseUrl) {
      this.cloud.configure({
        databaseUrl,
        tryUseServiceWorker: false,
        unsyncedTables: ['app_settings'],
      });
    }
  }
}

export function createDatabase(name: string, databaseUrl?: string) {
  return new PerechenDatabase(name, databaseUrl);
}

export const db = createDatabase('perechen', getSyncBootstrapUrl());
