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
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ color: 'red' }}>Упс! Что-то пошло не так</h1>
          <p>Попробуйте обновить страницу или сбросить данные.</p>
          <button onClick={() => window.location.reload()}>Обновить</button>
          <details><summary>Детали ошибки</summary><pre>{this.state.error?.message}</pre></details>
        </div>
      );
    }
    return this.props.children;
  }
}