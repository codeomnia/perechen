import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { db } from './data/db';
import { seedLists } from './data/seed';

beforeEach(async () => {
  await seedLists(db);
});

afterEach(() => {
  cleanup();
});

describe('reference-based application shell', () => {
  it('keeps Russian document metadata and removes the old logo favicon', () => {
    const html = readFileSync('index.html', 'utf8');
    const document = new DOMParser().parseFromString(html, 'text/html');

    expect(document.documentElement.lang).toBe('ru');
    expect(document.title).toBe('Проверка номенклатуры');
    expect(document.querySelector('link[rel="icon"]')).toBeNull();
    expect(document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.content).toContain(
      'width=device-width',
    );
  });

  it('starts on the demo check screen with progress, filters, and no logo', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Проверка: Тест 2024' })).toBeInTheDocument();
    expect(screen.getByText('Демонстрационные данные · не сохранены')).toBeInTheDocument();
    expect(screen.getByText('Проверено 4 из 10')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Проверено дел' })).toHaveAttribute('aria-valuenow', '4');
    expect(screen.getByRole('tab', { name: 'Дела' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Протокол' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('button', { name: /Расхождение срока · 2/ })).toBeInTheDocument();
    expect(screen.getByText('Онлайн')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Открыть меню/ })).toBeInTheDocument();
    expect(document.title).toBe('Проверка номенклатуры');
  });

  it('filters the demo cases and shows a comparison when a case is selected', async () => {
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /Расхождение срока · 2/ }));
    expect(screen.getByText('01-02')).toBeInTheDocument();
    expect(screen.getByText('01-06')).toBeInTheDocument();
    expect(screen.queryByText('01-01')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '01-02' }));
    expect(screen.getByRole('heading', { name: 'Паспорта сделок за 2023 год' })).toBeInTheDocument();
    expect(screen.getByText('5 лет', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText('Постоянно', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText('Статья перечня')).toBeInTheDocument();
  });

  it('switches to the protocol tab and allows selecting a linked case', async () => {
    render(<App />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Протокол' }));
    expect(screen.getByRole('tab', { name: 'Протокол' })).toHaveAttribute('aria-selected', 'true');
    const protocol = screen.getByRole('tabpanel', { name: 'Протокол' });
    const firstProtocolRow = within(protocol).getByRole('button', { name: /01-01.*101.*Паспорта сделок/ });
    fireEvent.click(firstProtocolRow);
    expect(screen.getByRole('heading', { name: 'Паспорта сделок' })).toBeInTheDocument();
  });

  it('opens the compact navigation and toggles the persisted theme', async () => {
    render(<App />);

    const menuButton = await screen.findByRole('button', { name: 'Открыть меню' });
    fireEvent.click(menuButton);
    expect(screen.getByRole('button', { name: 'Закрыть меню' })).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Включить тёмную тему' }));
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'dark'));
  });
});

describe('preserved list library', () => {
  it('shows all seven seeded lists with expected article counts', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Перечни' }));

    expect(await screen.findByRole('heading', { name: 'Перечни документов' })).toBeInTheDocument();
    const expectedCounts = [262, 1010, 652, 652, 1102, 441, 371];
    for (const count of expectedCounts) {
      expect(await screen.findAllByText(`${count} статей`)).toHaveLength(expectedCounts.filter((item) => item === count).length);
    }
    expect(screen.getByRole('link', { name: /Общий перечень 2002 — в подготовке/ })).toHaveAttribute(
      'href',
      'https://github.com/codeomnia/perechen/issues/2',
    );
  });

  describe('honest application sections', () => {
    it('shows saved-state counts on the dashboard', async () => {
      render(<App />);
      fireEvent.click(await screen.findByRole('button', { name: 'Дашборд' }));
      expect(await screen.findByRole('heading', { name: 'Дашборд' })).toBeInTheDocument();
      expect(screen.getByText('Номенклатуры')).toBeInTheDocument();
      expect(screen.getByText('Проверки')).toBeInTheDocument();
    });

    it('shows an honest empty state for acts', async () => {
      render(<App />);
      fireEvent.click(await screen.findByRole('button', { name: 'Акты об уничтожении' }));
      expect(await screen.findByRole('heading', { name: 'Акты об уничтожении' })).toBeInTheDocument();
      expect(screen.getByText('Сохранённых актов пока нет.')).toBeInTheDocument();
    });

    it('states that OCR and PDF export are unavailable', async () => {
      render(<App />);
      fireEvent.click(await screen.findByRole('button', { name: 'Импорт по фото' }));
      expect(await screen.findByRole('heading', { name: 'Импорт по фото' })).toBeInTheDocument();
      expect(screen.getByText('OCR ещё не подключён')).toBeInTheDocument();
      expect(screen.getByText('Экспорт PDF недоступен')).toBeInTheDocument();
    });
  });

  it('shows list articles, review warnings, and the MVD continuation marker', async () => {
    const courts = await db.lists.where('code').equals('pmr-courts-2013').first();
    const mvd = await db.lists.where('code').equals('pmr-mvd-2015').first();
    if (!courts?.id || !mvd?.id) throw new Error('В IndexedDB не загружены тестовые перечни.');

    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Перечни' }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(courts.title) }));
    expect(await screen.findByText('Требует проверки исходного текста')).toBeInTheDocument();
    expect(screen.getAllByText('Срок хранения').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: new RegExp(mvd.title) }));
    expect(await screen.findByText('Продолжение статьи 361')).toBeInTheDocument();
    expect(screen.getByText('361', { exact: true })).toBeInTheDocument();
  });

  it('shows an empty state for a selected list without articles', async () => {
    const emptyListId = await db.lists.add({
      code: 'test-empty-list',
      title: 'Пустой тестовый перечень',
      source: 'Тест',
      sourceStatus: 'confirmed',
    });

    try {
      render(<App />);
      fireEvent.click(await screen.findByRole('button', { name: 'Перечни' }));
      fireEvent.click(screen.getByRole('button', { name: /Пустой тестовый перечень/ }));
      expect(await screen.findByText('В этом перечне пока нет загруженных статей.')).toBeInTheDocument();
    } finally {
      await db.lists.delete(emptyListId);
    }
  });
});
