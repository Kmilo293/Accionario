import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
// Modal de carga que muestra el progreso de los scripts de actualización
// (BCV/BVC) mientras corren al abrir la app
import { ScriptsUpdateModal } from './components/ScriptsUpdateModal';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
    <ScriptsUpdateModal />
  </React.StrictMode>
);
