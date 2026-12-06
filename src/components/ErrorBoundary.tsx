import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  failed: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application render failed', error, info.componentStack);
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="error-boundary" role="alert">
          <h1>Не удалось открыть приложение</h1>
          <p>Локальные данные не удалены. Перезагрузите страницу и повторите действие.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Перезагрузить
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
