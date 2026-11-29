import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('project initialization', () => {
  it('sets Russian document metadata and a mobile viewport', () => {
    const html = readFileSync('index.html', 'utf8');
    const document = new DOMParser().parseFromString(html, 'text/html');

    expect(document.documentElement.lang).toBe('ru');
    expect(document.title).toBe('Перечень');
    expect(document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content).toBe(
      'Проверка номенклатуры дел и актов уничтожения на соответствие перечням типовых архивных документов',
    );
    expect(document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.content).toContain(
      'width=device-width',
    );
  });

  it('renders the Russian application title', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Перечень' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Перечни' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Статьи' })).toBeInTheDocument();
    expect(screen.getByText('Настройки и синхронизация')).toBeInTheDocument();
    expect(screen.getByText(/Юридическую значимость имеют официальные тексты перечней/)).toBeInTheDocument();
  });
});
