import { ReactNode, CSSProperties } from 'react';
type Variant = 'primary' | 'secondary' | 'danger';
export default function Button({ children, variant = 'primary', onClick, style }: { children: ReactNode; variant?: Variant; onClick?: () => void; style?: CSSProperties }) {
  const styles: Record<Variant, CSSProperties> = {
    primary: { backgroundColor: '#3b82f6', color: '#fff' },
    secondary: { backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' },
    danger: { backgroundColor: '#ef4444', color: '#fff' },
  };
  return <button onClick={onClick} style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: 'none', cursor: 'pointer', fontWeight: 500, ...styles[variant], ...style }}>{children}</button>;
}
