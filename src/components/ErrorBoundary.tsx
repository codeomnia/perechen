import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
          <h1 style={{ color: '#ef4444' }}>Упс! Что-то пошло не так</h1>
          <p>Попробуйте обновить страницу или сбросить данные.</p>
          <button onClick={() => window.location.reload()} style={{ padding: '0.5rem 1rem', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '0.25rem', cursor: 'pointer', marginRight: '0.5rem' }}>Обновить</button>
          <details style={{ textAlign: 'left', marginTop: '1rem', background: '#f3f4f6', padding: '1rem', borderRadius: '0.25rem' }}><summary>Детали ошибки</summary><pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.error?.message}</pre></details>
        </div>
      );
    }
    return this.props.children;
  }
}
