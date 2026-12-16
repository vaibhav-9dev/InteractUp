import { createRoot } from 'react-dom/client';
import RecordsApp from './RecordsApp.tsx';
import './index.css';

createRoot(document.getElementById('records-root')!).render(<RecordsApp />);
