import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

describe('project initialization', () => {
  it('sets Russian document metadata, title, favicon, and a mobile viewport', () => {
    const html = readFileSync('index.html', 'utf8');
    const document = new DOMParser().parseFromString(html, 'text/html');

    expect(document.documentElement.lang).toBe('ru');
    expect(document.title).toBe('Проверка номенклатуры');
    expect(document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.href).toContain('/logo.png');
    expect(document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content).toBe(
      'Проверка номенклатуры дел и актов уничтожения на соответствие перечням типовых архивных документов',
    );
    expect(document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.content).toContain(
      'width=device-width',
    );
  });

  it('shows the branded landing page and the seven seeded lists with article counts', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Проверка номенклатуры' })).toBeInTheDocument();
    expect(screen.getByText('Выберите перечень')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Проверка номенклатуры' })).toHaveAttribute('src', '/logo.png');
    expect(await screen.findByText('262 статей')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Общий перечень 2002 — в подготовке/ })).toHaveAttribute(
      'href',
      'https://github.com/codeomnia/perechen/issues/2',
    );
    expect(document.title).toBe('Проверка номенклатуры');
  });

  it('shows the selected list articles, retention periods, and a review warning', async () => {
    const courts = await db.lists.where('code').equals('pmr-courts-2013').first();
    if (!courts?.id) throw new Error('В IndexedDB не загружен перечень судов.');
    render(<App />);

    fireEvent.click(await screen.findByText(courts.title));

    expect(await screen.findByRole('heading', { name: 'Статьи' })).toBeInTheDocument();
    expect((await screen.findAllByText('262', { exact: true })).length).toBeGreaterThan(0);
    expect(await screen.findByText('Требует проверки исходного текста')).toBeInTheDocument();
    expect(screen.getAllByText('Срок хранения').length).toBeGreaterThan(0);
    expect(screen.getByRole('img', { name: 'Проверка номенклатуры' })).toHaveAttribute('src', '/logo.png');
    expect(screen.getByRole('button', { name: '← К перечням' })).toBeInTheDocument();
  });

  it('marks the МВД article 361 continuation with a distinct subtitle', async () => {
    const mvd = await db.lists.where('code').equals('pmr-mvd-2015').first();
    if (!mvd?.id) throw new Error('В IndexedDB не загружен перечень МВД.');
    render(<App />);

    fireEvent.click(await screen.findByText(mvd.title));

    expect(await screen.findByText('Продолжение статьи 361')).toBeInTheDocument();
    expect(await screen.findByText('361', { exact: true })).toBeInTheDocument();
  });

  it('shows the invitation instead of article cards when no list has been selected', async () => {
    render(<App />);

    expect(await screen.findByText('Выберите перечень')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Статьи' })).not.toBeInTheDocument();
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
      fireEvent.click(await screen.findByText('Пустой тестовый перечень'));
      expect(await screen.findByText('В этом перечне пока нет загруженных статей.')).toBeInTheDocument();
    } finally {
      await db.lists.delete(emptyListId);
    }
  });
});
