import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { WorkbenchShell } from '@/components/WorkbenchShell';
import { MonolithPage } from '@/pages/MonolithPage';
import { UniversePage } from '@/pages/UniversePage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter basename="/portfolio">
        <WorkbenchShell>
          <Routes>
            <Route path="/" element={<MonolithPage />} />
            <Route path="/universe" element={<UniversePage />} />
            <Route path="/about" element={<MonolithPage initialSection="about" />} />
            <Route path="/contact" element={<MonolithPage initialSection="contact" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </WorkbenchShell>
      </BrowserRouter>
    </MotionConfig>
  );
}
