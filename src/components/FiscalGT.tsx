import React, { useState, useMemo, useLayoutEffect } from 'react';
import type { Estado } from '../services/operaciones';
import type { SessionData } from '../services/administration';
// @ts-expect-error Adaptador de la distribución JavaScript
import { conectar } from '../services/gtAdapter';
import '../../packages/fiscal-gt/1.0.0/styles/theme.css';
import '../../packages/fiscal-gt/1.0.0/styles/retenciones-movil.css';
import {
  LibroFiscalView,
  ConfiguracionFiscalModal,
} from '../../packages/fiscal-gt/1.0.0/modules/libroFiscal/LibroFiscal.js';
import { PeriodosRetencion } from '../../packages/fiscal-gt/1.0.0/modules/libroFiscal/PeriodosRetencion.js';
import { AuditoriaRetenciones } from '../../packages/fiscal-gt/1.0.0/modules/libroFiscal/AuditoriaRetenciones.js';
import { ReportesView } from '../../packages/fiscal-gt/1.0.0/modules/retenciones/ReportesView.js';
import { ToastHost } from '../../packages/fiscal-gt/1.0.0/shared/ui/Toast.js';
export default function FiscalGT({ x, account }: { x: Estado; account: SessionData }) {
  const [tab, set] = useState('Libro');
  const [modal, open] = useState(false);
  const e = x.sede.empresa;
  const ficha = useMemo(
    () => ({
      ...e,
      nombre: e.razonSocial,
      direccionFiscal: e.domicilioFiscal,
      esAgenteIva: e.esAgenteRetencionIVA,
      esAgenteRetencionIva: e.esAgenteRetencionIVA,
      esContribuyenteEspecial: e.esSujetoPasivoEspecial,
      retieneIslr: e.esAgenteRetencionISLR,
      pctIvaGeneral: e.porcentajeRetencionIVA,
    }),
    [e],
  );
  const props = {
    actor: account.profile.usuario || account.profile.id,
    actorName: account.profile.nombre_completo,
    empresaId: x.sede.empresaId,
    empresaFicha: ficha,
    empresaNombre: e.razonSocial,
  };
  const [ready, setReady] = useState(false);
  const useMount = typeof window === 'undefined' ? React.useEffect : useLayoutEffect;
  useMount(() => {
    conectar(x);
    setReady(true);
  }, [x]);
  return (
    <div className="gt-fiscal rounded-xl p-4" style={{ background: 'var(--bg-0)', color: 'var(--text)' }}>
      <div id="gt-portales" />
      {ready && <ToastHost />}
      <h2>Retenciones · {e.razonSocial}</h2>
      <nav className="my-4 flex flex-wrap gap-2">
        {['Libro', 'Períodos', 'Reportes', 'Auditoría'].map((t) => (
          <button key={t} className={tab === t ? 'btn btn-primary' : 'btn'} onClick={() => set(t)}>
            {t}
          </button>
        ))}
        <button className="btn" onClick={() => open(true)}>
          Configuración fiscal
        </button>
      </nav>
      {tab === 'Libro' && <LibroFiscalView {...props} canWrite />}
      {tab === 'Períodos' && <PeriodosRetencion {...props} puedeEditar />}
      {tab === 'Reportes' && <ReportesView {...props} esGt={false} />}
      {tab === 'Auditoría' && <AuditoriaRetenciones />}
      {modal && (
        <ConfiguracionFiscalModal
          puedeEditar
          onClose={() => open(false)}
          empresasRegimen={[{ id: props.empresaId, nombre: ficha.nombre }]}
          empresaRegimenId={props.empresaId}
        />
      )}
    </div>
  );
}
