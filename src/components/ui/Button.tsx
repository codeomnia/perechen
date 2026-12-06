import type { ButtonHTMLAttributes, CSSProperties } from 'react';

type Variant = 'primary' | 'secondary' | 'danger';
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

export function Button({
  children,
  variant = 'primary',
  className = '',
  style,
  ...props
}: ButtonProps) {
  const styles: Record<Variant, CSSProperties> = {
    primary: { backgroundColor: '#3b82f6', color: '#fff' },
    secondary: { backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' },
    danger: { backgroundColor: '#ef4444', color: '#fff' },
  };

  return (
    <button
      className={`button button--${variant} ${className}`.trim()}
      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: 'none', cursor: 'pointer', fontWeight: 500, ...styles[variant], ...style }}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
