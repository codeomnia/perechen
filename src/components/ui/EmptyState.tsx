// src/components/ui/EmptyState.tsx
export default function EmptyState({ message }: { message: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-secondary)' }}>
      <p>{message}</p>
    </div>
  );
}

// src/components/ui/Skeleton.tsx
export default function Skeleton({ width = '100%', height = '20px' }: { width?: string, height?: string }) {
  return (
    <div style={{
      width, height,
      backgroundColor: '#e5e7eb',
      borderRadius: '4px',
      animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
    }} />
  );
}