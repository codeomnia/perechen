import { useEffect, useState } from 'react';
import { useObservable } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { getAppSettings } from '../../data/settings';
import { loginToCloud, saveSyncConfiguration } from '../../data/sync';
import { Button } from './Button';

interface SyncState {
  configured: boolean;
  databaseUrl: string;
  inviteUrl: string;
}

/**
 * Панель синхронизации с Dexie Cloud.
 *
 * Пока адрес базы не задан, облачный аддон не инициализирован, поэтому
 * показывается форма подключения, а не кнопка входа.
 */
export function SyncPanel() {
  const [state, setState] = useState<SyncState | null>(null);

  useEffect(() => {
    let cancelled = false;

    void getAppSettings(db)
      .then((settings) => {
        if (cancelled) return;
        setState({
          configured: Boolean(settings.sync.databaseUrl),
          databaseUrl: settings.sync.databaseUrl,
          inviteUrl: settings.sync.inviteUrl,
        });
      })
      .catch(() => {
        if (!cancelled) setState({ configured: false, databaseUrl: '', inviteUrl: '' });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!state) {
    return <p className="muted small">Проверяем настройки синхронизации…</p>;
  }

  if (!state.configured) {
    return <SyncSetup databaseUrl={state.databaseUrl} inviteUrl={state.inviteUrl} />;
  }

  return <CloudAccount />;
}

function SyncSetup({ databaseUrl, inviteUrl }: { databaseUrl: string; inviteUrl: string }) {
  const [url, setUrl] = useState(databaseUrl);
  const [invite, setInvite] = useState(inviteUrl);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setBusy(true);
    setMessage('');
    try {
      await saveSyncConfiguration({ databaseUrl: url, inviteUrl: invite, role: 'owner' });
      setMessage('Синхронизация настроена. Перезагружаем приложение…');
      window.setTimeout(() => window.location.reload(), 800);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось настроить синхронизацию.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sync-panel">
      <div className="sync-panel__header">
        <div>
          <strong>Синхронизация не настроена</strong>
          <p>
            Пользовательские данные синхронизируются через Dexie Cloud. Укажите адрес базы —
            приложение работает и без синхронизации, перечни доступны офлайн.
          </p>
        </div>
      </div>

      <div className="stack-form">
        <label className="field">
          <span>Адрес базы Dexie Cloud</span>
          <input
            type="text"
            value={url}
            placeholder="https://ваша-база.dexie.cloud"
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Ссылка приглашения (необязательно)</span>
          <input
            type="text"
            value={invite}
            placeholder="https://…/invite/…"
            onChange={(event) => setInvite(event.target.value)}
          />
        </label>
        <Button type="button" variant="secondary" onClick={() => void handleSubmit()} disabled={busy}>
          {busy ? 'Подключаем…' : 'Подключить синхронизацию'}
        </Button>
        {message && (
          <p className="form-message" role="alert">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

function CloudAccount() {
  const cloud = db.cloud ?? null;
  const invites = useObservable(cloud?.invites, []);
  const user = useObservable(cloud?.currentUser);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    setBusy(true);
    setMessage('');
    try {
      await loginToCloud();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось войти в Dexie Cloud.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sync-panel">
      <div className="sync-panel__header">
        <div>
          <strong>
            {user?.isLoggedIn ? `Вход выполнен${user.name ? `: ${user.name}` : ''}` : 'Аккаунт Dexie Cloud'}
          </strong>
          <p>Пользовательские данные синхронизируются при подключении; перечни доступны офлайн.</p>
        </div>
        {!user?.isLoggedIn && (
          <Button type="button" variant="secondary" onClick={handleLogin} disabled={busy}>
            {busy ? 'Подключение…' : 'Войти'}
          </Button>
        )}
      </div>

      {invites.length > 0 && (
        <section aria-labelledby="invites-heading" className="invite-list">
          <h3 id="invites-heading">Приглашения</h3>
          {invites.map((invite) => (
            <div className="invite-item" key={invite.id}>
              <span>
                {invite.realm?.name ?? 'Общее пространство'} — {invite.roles?.join(', ') ?? 'роль не указана'}
              </span>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setMessage('');
                  void invite.accept().catch((error: unknown) => {
                    setMessage(
                      error instanceof Error ? error.message : 'Не удалось принять приглашение.'
                    );
                  });
                }}
              >
                Принять
              </Button>
            </div>
          ))}
        </section>
      )}
      {message && (
        <p className="form-message" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
