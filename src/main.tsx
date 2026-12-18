import React from 'react';
import ReactDOM from 'react-dom/client';
const id = new URLSearchParams(location.search).get('tienda');
const App = React.lazy(() => import('./App'));
const Catalogo = React.lazy(() => import('./components/Catalogo'));
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <React.Suspense fallback="Cargando…">{id !== null ? <Catalogo id={id} /> : <App />}</React.Suspense>
  </React.StrictMode>,
);
