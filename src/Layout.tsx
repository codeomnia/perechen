import { NavLink, Outlet } from 'react-router-dom';
import ThemeToggle from '@/components/ThemeToggle';
import OnlineIndicator from '@/components/OnlineIndicator';

export default function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header"><h1>Перечень</h1></div>
        <nav className="sidebar-nav">
          <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>Дашборд</NavLink>
          <NavLink to="/schedules" className={({ isActive }) => isActive ? 'active' : ''}>Перечни</NavLink>
          <NavLink to="/nomenclature" className={({ isActive }) => isActive ? 'active' : ''}>Номенклатура</NavLink>
          <NavLink to="/acts" className={({ isActive }) => isActive ? 'active' : ''}>Акты</NavLink>
          <NavLink to="/photo-import" className={({ isActive }) => isActive ? 'active' : ''}>Импорт по фото</NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''}>Настройки</NavLink>
          <NavLink to="/about" className={({ isActive }) => isActive ? 'active' : ''}>О программе</NavLink>
        </nav>
        <div className="sidebar-footer">
          Приложение даёт рекомендации. Ответственность за ЭПК остаётся за специалистом.
        </div>
      </aside>
      <main className="main">
        <header className="header">
          <OnlineIndicator />
          <ThemeToggle />
        </header>
        <div className="content"><Outlet /></div>
      </main>
    </div>
  );
}