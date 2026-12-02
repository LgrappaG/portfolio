import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { WorkbenchShell } from '@/components/WorkbenchShell';
import { WorkPage } from '@/pages/WorkPage';
import { UniversePage } from '@/pages/UniversePage';
import { AboutPage } from '@/pages/AboutPage';
import { ContactPage } from '@/pages/ContactPage';

export function App() {
  return (
    <BrowserRouter basename="/portfolio">
      <WorkbenchShell>
        <Routes>
          <Route path="/" element={<WorkPage />} />
          <Route path="/universe" element={<UniversePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </WorkbenchShell>
    </BrowserRouter>
  );
}
