import { ReactNode, CSSProperties } from 'react';

interface Props {
  children: ReactNode;
  style?: CSSProperties;
}

export default function Card({ children, style }: Props) {
  return (
    <div style={{
      backgroundColor: 'var(--color-background-card, #fff)',
      border: '1px solid var(--color-border, #e5e7eb)',
      borderRadius: '8px',
      padding: '20px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      ...style
    }}>
      {children}
    </div>
  );
}