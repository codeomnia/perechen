import { afterEach, describe, expect, it } from 'vitest';
import { supportsFileSystemAccess } from './fs-helper';

afterEach(() => {
  Reflect.deleteProperty(window, 'showOpenFilePicker');
  Reflect.deleteProperty(window, 'showSaveFilePicker');
});

describe('проверка поддержки файлового API', () => {
  it('reports that browser file pickers are unavailable by default', () => {
    expect(supportsFileSystemAccess()).toBe(false);
  });

  it('detects both file picker APIs', () => {
    Reflect.set(window, 'showOpenFilePicker', () => Promise.resolve([]));
    Reflect.set(window, 'showSaveFilePicker', () => Promise.resolve(undefined));
    expect(supportsFileSystemAccess()).toBe(true);
  });
});
