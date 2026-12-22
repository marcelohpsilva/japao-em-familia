import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { Recuperacao } from './components/Recuperacao';
import { StoreProvider } from './lib/store';
import { initRelogio } from './lib/time';
import './styles.css';

initRelogio();
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Recuperacao>
      <StoreProvider>
        <App />
      </StoreProvider>
    </Recuperacao>
  </StrictMode>,
);
