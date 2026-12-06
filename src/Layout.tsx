import { NavLink, Outlet } from 'react-router-dom';
import ThemeToggle from '@/components/ThemeToggle';
import OnlineIndicator from '@/components/OnlineIndicator';

export default function Layout() {
  return (
    <div className="layout" style={{ display: 'flex', minHeight: '100vh', fontFamily: 'system-ui, sans-serif' }}>
      <aside className="sidebar" style={{ width: '250px', borderRight: '1px solid #e5e7eb', padding: '1rem', display: 'flex', flexDirection: 'column' }}>
        <div className="sidebar-header" style={{ marginBottom: '2rem' }}><h1 style={{ margin: 0, fontSize: '1.5rem' }}>Перечень</h1></div>
        <nav className="sidebar-nav" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''} style={({ isActive }) => ({ padding: '0.5rem', borderRadius: '0.25rem', backgroundColor: isActive ? '#eff6ff' : 'transparent', color: isActive ? '#1d4ed8' : 'inherit', textDecoration: 'none' })}>Дашборд</NavLink>
          <NavLink to="/schedules" className={({ isActive }) => isActive ? 'active' : ''} style={({ isActive }) => ({ padding: '0.5rem', borderRadius: '0.25rem', backgroundColor: isActive ? '#eff6ff' : 'transparent', color: isActive ? '#1d4ed8' : 'inherit', textDecoration: 'none' })}>Перечни</NavLink>
          <NavLink to="/nomenclature" className={({ isActive }) => isActive ? 'active' : ''} style={({ isActive }) => ({ padding: '0.5rem', borderRadius: '0.25rem', backgroundColor: isActive ? '#eff6ff' : 'transparent', color: isActive ? '#1d4ed8' : 'inherit', textDecoration: 'none' })}>Номенклатура</NavLink>
          <NavLink to="/acts" className={({ isActive }) => isActive ? 'active' : ''} style={({ isActive }) => ({ padding: '0.5rem', borderRadius: '0.25rem', backgroundColor: isActive ? '#eff6ff' : 'transparent', color: isActive ? '#1d4ed8' : 'inherit', textDecoration: 'none' })}>Акты</NavLink>
          <NavLink to="/photo-import" className={({ isActive }) => isActive ? 'active' : ''} style={({ isActive }) => ({ padding: '0.5rem', borderRadius: '0.25rem', backgroundColor: isActive ? '#eff6ff' : 'transparent', color: isActive ? '#1d4ed8' : 'inherit', textDecoration: 'none' })}>Импорт по фото</NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''} style={({ isActive }) => ({ padding: '0.5rem', borderRadius: '0.25rem', backgroundColor: isActive ? '#eff6ff' : 'transparent', color: isActive ? '#1d4ed8' : 'inherit', textDecoration: 'none' })}>Настройки</NavLink>
          <NavLink to="/about" className={({ isActive }) => isActive ? 'active' : ''} style={({ isActive }) => ({ padding: '0.5rem', borderRadius: '0.25rem', backgroundColor: isActive ? '#eff6ff' : 'transparent', color: isActive ? '#1d4ed8' : 'inherit', textDecoration: 'none' })}>О программе</NavLink>
        </nav>
        <div className="sidebar-footer" style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 'auto' }}>
          Приложение даёт рекомендации. Ответственность за ЭПК остаётся за специалистом.
        </div>
      </aside>
      <main className="main" style={{ flex: 1, padding: '2rem' }}>
        <header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <OnlineIndicator />
          <ThemeToggle />
        </header>
        <div className="content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
