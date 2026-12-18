import { PagosRRHH } from './PagosRRHH';
import React, { useState, useEffect } from 'react';
import type { Estado, Guardar } from '../services/operaciones';
import type { SessionData } from '../services/administration';
import { supabase } from '../services/supabaseClient';
// @ts-expect-error Distribución JavaScript del adaptador
import { conectar } from '../services/gtAdapter';
import '../../packages/fiscal-gt/1.2.0/styles/theme.css';
import '../../packages/fiscal-gt/1.2.0/styles/retenciones-movil.css';
import { RetencionesPage } from '../../packages/fiscal-gt/1.2.0/modules/retenciones/RetencionesPage.js';
import { RetencionesMovilView } from '../../packages/fiscal-gt/1.2.0/modules/retenciones/RetencionesMovilView.js';
import { ModalesEnVentana } from '../../packages/fiscal-gt/1.2.0/shared/ui/Modal.js';
import { ToastHost } from '../../packages/fiscal-gt/1.2.0/shared/ui/Toast.js';
import { ConfiguracionFiscalModal } from '../../packages/fiscal-gt/1.2.0/modules/libroFiscal/LibroFiscal.js';
const Personal = React.lazy(() =>
  import('../../packages/fiscal-gt/1.2.0/modules/rrhh/RrhhPage.js').then((m) => ({ default: m.RrhhPage })),
);
export default function FiscalGT({
  tab,
  x,
  account,
  guardar,
}: {
  tab?: string;
  x: Estado;
  account: SessionData;
  guardar: Guardar;
}) {
  const [pagos, refrescar] = useState(0);
  const [movil, setMovil] = useState(false);
  const [acceso, setAcceso] = useState<Record<string, boolean>>();
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let activo = true;
    async function init() {
      const { data, error } = await supabase.rpc('sd_fiscal_acceso');
      if (tab === 'rrhh') {
        const r = await supabase.rpc('sd_fiscal_permiso', { accion: 'ver', modulo: 'rrhh' });
        if (r.error) throw r.error;
        if (!r.data) throw Error('RRHH requiere autorización sobre todas las sedes.');
        conectar(x, account, guardar, data, setMovil);
        await (await import('../../packages/fiscal-gt/1.2.0/shared/lib/empresasRrhh.js')).cargarEmpresasRrhh(true);
        if (!activo) return;
      }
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
  if (!acceso.ver && tab !== 'rrhh')
    return <p>Acceso limitado al libro de tu almacén. La vista consolidada requiere acceso a todas las sedes.</p>;
  return (
    <div className="gt-fiscal rounded-xl p-4" style={{ background: 'var(--bg-0)', color: 'var(--text)' }}>
      <div id="gt-portales" />
      <ToastHost />
      {tab === 'rrhh' ? (
        <>
          {(account.admin ||
            (account.permissions.rrhh?.editar &&
              account.permissions.finanzas?.crear &&
              account.permissions.salidas?.crear)) && (
            <PagosRRHH x={x} actualizar={() => refrescar((p) => p + 1)} />
          )}
          <ModalesEnVentana>
            <Personal key={pagos} />
          </ModalesEnVentana>
        </>
      ) : tab === 'taxes' ? (
        <>
          <h2>Impuestos · {x.sede.empresa.razonSocial}</h2>
          <button className="btn" onClick={() => setMovil(true)}>
            Configurar impuestos y régimen
          </button>
          {movil && (
            <ConfiguracionFiscalModal
              puedeEditar={acceso.editar}
              puedeBorrarRegimen={acceso.anular}
              onClose={() => setMovil(false)}
              empresasRegimen={[{ id: x.sede.empresaId, nombre: x.sede.empresa.razonSocial }]}
              empresaRegimenId={x.sede.empresaId}
            />
          )}
        </>
      ) : (
        <>
          <button className="btn mb-3" onClick={() => setMovil(!movil)}>
            {movil ? 'Vista de escritorio' : 'Vista móvil'}
          </button>
          <ModalesEnVentana>{movil ? <RetencionesMovilView /> : <RetencionesPage />}</ModalesEnVentana>
        </>
      )}
    </div>
  );
}
