import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import { installDateDisplay } from './ui/dateDisplay.ts';
import './index.css';

// తేదీలు తెరపై ఎప్పుడూ DD-MM-YYYY (లోపల లెక్కలకు ISO మారదు).
installDateDisplay();

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
