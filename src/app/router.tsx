import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import App from '../App';
import { DashboardPage } from '../pages/DashboardPage';
import { ListsPage } from '../pages/ListsPage';
import { NomenclaturePage } from '../pages/NomenclaturePage';
import { ActsPage } from '../pages/ActsPage';
import { PhotoPage } from '../pages/PhotoPage';
import { SettingsPage } from '../pages/SettingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/nomenclature" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/lists" element={<ListsPage />} />
        <Route path="/nomenclature" element={<NomenclaturePage />} />
        <Route path="/acts" element={<ActsPage />} />
        <Route path="/photo" element={<PhotoPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/app" element={<App />} />
        <Route path="*" element={<Navigate to="/nomenclature" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
