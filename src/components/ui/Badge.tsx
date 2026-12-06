import { CSSProperties } from 'react';

type Variant = 'default' | 'success' | 'warning' | 'error' | 'info';

interface Props {
  children: React.ReactNode;
  variant?: Variant;
  style?: CSSProperties;
}

export default function Badge({ children, variant = 'default', style }: Props) {
  const colors: Record<Variant, CSSProperties> = {
    default: { backgroundColor: '#f3f4f6', color: '#374151' },
    success: { backgroundColor: '#dcfce7', color: '#166534' },
    warning: { backgroundColor: '#fef9c3', color: '#854d0e' },
    error: { backgroundColor: '#fee2e2', color: '#991b1b' },
    info: { backgroundColor: '#dbeafe', color: '#1e40af' },
  };

  return (
    <span style={{
      padding: '4px 8px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: 600,
      display: 'inline-block',
      ...colors[variant],
      ...style
    }}>
      {children}
    </span>
  );
}