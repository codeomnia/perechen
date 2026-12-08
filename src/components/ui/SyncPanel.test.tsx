import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SyncPanel } from './SyncPanel';

describe('панель синхронизации', () => {
  it('предлагает настроить синхронизацию, если адрес базы не задан', async () => {
    render(<SyncPanel />);

    expect(await screen.findByText(/Синхронизация не настроена/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Адрес базы Dexie Cloud/i)).toBeInTheDocument();
  });
});
