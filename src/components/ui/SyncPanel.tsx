import { useState } from 'react';
import { useObservable } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { loginToCloud } from '../../data/sync';
import { Button } from './Button';

export function SyncPanel() {
  const invites = useObservable(db.cloud.invites, []);
  const user = useObservable(db.cloud.currentUser);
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
          <strong>{user?.isLoggedIn ? `Вход выполнен${user.name ? `: ${user.name}` : ''}` : 'Аккаунт Dexie Cloud'}</strong>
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
              <span>{invite.realm?.name ?? 'Общее пространство'} — {invite.roles?.join(', ') ?? 'роль не указана'}</span>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setMessage('');
                  void invite.accept().catch((error: unknown) => {
                    setMessage(error instanceof Error ? error.message : 'Не удалось принять приглашение.');
                  });
                }}
              >
                Принять
              </Button>
            </div>
          ))}
        </section>
      )}
      {message && <p className="form-message" role="alert">{message}</p>}
    </div>
  );
}
