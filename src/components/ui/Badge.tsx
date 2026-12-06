import { ReactNode } from 'react';
type Variant = 'default' | 'success' | 'warning' | 'error';
export default function Badge({ children, variant = 'default' }: { children: ReactNode; variant?: Variant }) {
  const colors = { default: { bg: '#f3f4f6', text: '#374151' }, success: { bg: '#dcfce7', text: '#166534' }, warning: { bg: '#fef9c3', text: '#854d0e' }, error: { bg: '#fee2e2', text: '#991b1b' } };
  const c = colors[variant];
  return <span style={{ padding: '0.25rem 0.5rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, backgroundColor: c.bg, color: c.text }}>{children}</span>;
}
