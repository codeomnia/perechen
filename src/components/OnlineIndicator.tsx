import { useEffect, useState } from 'react';
export default function OnlineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return <span style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', borderRadius: '9999px', backgroundColor: isOnline ? '#dcfce7' : '#fee2e2', color: isOnline ? '#166534' : '#991b1b' }}>{isOnline ? 'Онлайн' : 'Офлайн'}</span>;
}
