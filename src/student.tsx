import './services/webkit-compat';
import { createRoot } from 'react-dom/client';
import { CabinetErrorBoundary } from './components/CabinetErrorBoundary';
import Student, { lessonLoadError } from './pages/student';
createRoot(document.getElementById('root')!).render(
  <CabinetErrorBoundary message={lessonLoadError}><Student/></CabinetErrorBoundary>,
);
