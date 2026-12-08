import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface PageTitleValue {
  title: string;
  setTitle: (title: string) => void;
}

const PageTitleContext = createContext<PageTitleValue>({ title: '', setTitle: () => undefined });

/** Держит заголовок текущей страницы в шапке приложения. */
export function PageTitleProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState('');
  const value = useMemo(() => ({ title, setTitle }), [title]);
  return <PageTitleContext.Provider value={value}>{children}</PageTitleContext.Provider>;
}

/** Заголовок текущей страницы (для шапки приложения). */
export function useCurrentPageTitle(): string {
  return useContext(PageTitleContext).title;
}

/** Устанавливает заголовок текущей страницы. */
export function usePageTitle(title: string): void {
  const { setTitle } = useContext(PageTitleContext);

  useEffect(() => {
    setTitle(title);
    document.title = title + ' — Перечень';
    return () => {
      setTitle('');
      document.title = 'Перечень';
    };
  }, [title, setTitle]);
}
