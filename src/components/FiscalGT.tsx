import React, { useState, useEffect } from 'react';
import type { Estado, Guardar } from '../services/operaciones';
import type { SessionData } from '../services/administration';
import { supabase } from '../services/supabaseClient';
// @ts-expect-error Distribución JavaScript del adaptador
import { conectar } from '../services/gtAdapter';
import '../../packages/fiscal-gt/1.1.0/styles/theme.css';
import '../../packages/fiscal-gt/1.1.0/styles/retenciones-movil.css';
import { RetencionesPage } from '../../packages/fiscal-gt/1.1.0/modules/retenciones/RetencionesPage.js';
import { RetencionesMovilView } from '../../packages/fiscal-gt/1.1.0/modules/retenciones/RetencionesMovilView.js';
import { ModalesEnVentana } from '../../packages/fiscal-gt/1.1.0/shared/ui/Modal.js';
import { ToastHost } from '../../packages/fiscal-gt/1.1.0/shared/ui/Toast.js';
export default function FiscalGT({ x, account, guardar }: { x: Estado; account: SessionData; guardar: Guardar }) {
  const [movil, setMovil] = useState(false);
  const [acceso, setAcceso] = useState<Record<string, boolean>>();
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let activo = true;
    async function init() {
      const { data, error } = await supabase.rpc('sd_fiscal_acceso');
      if (!activo) return;
      if (error) {
        setError(error.message);
        return;
      }
      conectar(x, account, guardar, data, setMovil);
      setAcceso(data);
    }
    void init().catch((err) => {
      if (activo) setError(err.message);
    });
    return () => {
      activo = false;
    };
  }, [account.profile.id, x.sede.id, revision]);
  useEffect(() => {
    if (acceso) conectar(x, account, guardar, acceso, setMovil);
  }, [x, account, guardar, acceso]);
  if (error)
    return (
      <p role="alert">
        {error}{' '}
        <button
          onClick={() => {
            setError('');
            setRevision((v) => v + 1);
          }}
        >
          Reintentar
        </button>
      </p>
    );
  if (!acceso) return <p>Configuración fiscal · verificando permisos…</p>;
  if (!acceso.ver)
    return <p>Acceso limitado al libro de tu almacén. La vista consolidada requiere acceso a todas las sedes.</p>;
  return (
    <div className="gt-fiscal rounded-xl p-4" style={{ background: 'var(--bg-0)', color: 'var(--text)' }}>
      <div id="gt-portales" />
      <ToastHost />
      <button className="btn mb-3" onClick={() => setMovil(!movil)}>
        {movil ? 'Vista de escritorio' : 'Vista móvil'}
      </button>
      <ModalesEnVentana>{movil ? <RetencionesMovilView /> : <RetencionesPage />}</ModalesEnVentana>
    </div>
  );
}
