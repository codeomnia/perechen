import { ReactNode, CSSProperties } from 'react';
export default function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '0.5rem', padding: '1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', ...style }}>{children}</div>;
}
