// Заглушка virtual:pwa-register для тестов: в vitest плагин PWA не подключён.
export function registerSW(_options?: unknown): (reloadPage?: boolean) => Promise<void> {
  return async () => undefined;
}

export default { registerSW };
