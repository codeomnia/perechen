interface SkeletonProps {
  width?: string;
  height?: string;
}

export default function Skeleton({ width = '100%', height = '20px' }: SkeletonProps) {
  return (
    <div
      style={{
        width,
        height,
        backgroundColor: '#e5e7eb',
        borderRadius: '4px',
        animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }}
    />
  );
}
