import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App';
import { registerServiceWorker } from '@/shared/pwa/registerServiceWorker';
import '@/index.css';

// Register Service Worker for PWA support
registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
