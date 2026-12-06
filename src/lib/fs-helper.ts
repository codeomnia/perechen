interface FileSystemWritableHandle {
  write(data: string): Promise<void>;
  close(): Promise<void>;
}

interface FileSystemFileHandle {
  getFile(): Promise<File>;
  createWritable(): Promise<FileSystemWritableHandle>;
}

interface FilePickerOptions {
  types?: {
    description: string;
    accept: Record<string, string[]>;
  }[];
}

type FilePickerWindow = Window & {
  showOpenFilePicker?: (options?: FilePickerOptions) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options?: FilePickerOptions) => Promise<FileSystemFileHandle>;
};

export function supportsFileSystemAccess(): boolean {
  const pickerWindow = window as FilePickerWindow;
  return typeof pickerWindow.showOpenFilePicker === 'function'
    && typeof pickerWindow.showSaveFilePicker === 'function';
}

export async function openLocalTextFile(): Promise<{ name: string; text: string } | null> {
  const pickerWindow = window as FilePickerWindow;
  if (!pickerWindow.showOpenFilePicker) return null;

  const [handle] = await pickerWindow.showOpenFilePicker({
    types: [{
      description: 'Текстовые таблицы',
      accept: {
        'text/csv': ['.csv'],
        'text/plain': ['.txt'],
        'application/json': ['.json'],
      },
    }],
  });
  const file = await handle.getFile();
  return { name: file.name, text: await file.text() };
}

export async function saveLocalTextFile(
  defaultName: string,
  text: string,
  extension = '.txt',
): Promise<boolean> {
  const pickerWindow = window as FilePickerWindow;
  if (!pickerWindow.showSaveFilePicker) return false;

  const handle = await pickerWindow.showSaveFilePicker({
    types: [{
      description: 'Текстовый файл',
      accept: { 'text/plain': [extension] },
    }],
  });
  const writable = await handle.createWritable();
  await writable.write(text);
  await writable.close();
  void defaultName;
  return true;
}

export function downloadTextFile(name: string, text: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function saveFile(filename: string, data: Uint8Array): Promise<boolean> {
  const blob = new Blob([data], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}
