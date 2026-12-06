import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './app/Layout';
import DashboardPage from './features/dashboard/DashboardPage';
import SchedulesPage from './features/schedules/SchedulesPage';
import NomenclaturesPage from './features/nomenclature/NomenclaturesPage';
import NomenclatureImportPage from './features/nomenclature/ImportPage';
import NomenclatureCheckPage from './features/nomenclature/CheckPage';
import ActsPage from './features/acts/ActsPage';
import ActImportPage from './features/acts/ImportPage';
import ActCheckPage from './features/acts/CheckPage';
import PhotoImportPage from './features/photo/PhotoImportPage';
import SettingsPage from './features/settings/SettingsPage';
import AboutPage from './features/about/AboutPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="schedules" element={<SchedulesPage />} />
          <Route path="nomenclature" element={<NomenclaturesPage />} />
          <Route path="nomenclature/import" element={<NomenclatureImportPage />} />
          <Route path="nomenclature/:id/check" element={<NomenclatureCheckPage />} />
          <Route path="acts" element={<ActsPage />} />
          <Route path="acts/import" element={<ActImportPage />} />
          <Route path="acts/:id/check" element={<ActCheckPage />} />
          <Route path="photo-import" element={<PhotoImportPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="about" element={<AboutPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
