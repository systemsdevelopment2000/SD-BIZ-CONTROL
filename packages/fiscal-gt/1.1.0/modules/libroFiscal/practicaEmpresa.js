import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { useCallback, useEffect, useState } from 'react';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { useRealtime } from '#fiscal-producto';
import { impuestosQuePractica } from './noAplica.repository.js';
import { puedePracticar, TIPOS_IMPUESTO } from './retencionesCalculo.js';
import { tipoAGt, tipoDeGt } from './retencionesFiscal.repository.js';
import { condicionVigente, listCondiciones } from './agenteCondiciones.repository.js';
import { esEmpresaGt } from './../retenciones/empresaActual.js';
export function reconciliarPracticaEmpresa({ rpcClaves, condiciones, esEspecialFicha = false, fecha, }) {
    if (!rpcClaves && !condiciones)
        return null;
    const out = new Set(rpcClaves ?? []);
    const conds = condiciones ?? [];
    const f = (fecha || hoyVenezuela()).slice(0, 10);
    const explEsp = condiciones ? condicionVigente(conds, null, 'contribuyente_especial', f) : null;
    const esEspecial = explEsp ? explEsp.valor === true : esEspecialFicha;
    const explIva = condiciones ? condicionVigente(conds, 'IVA', 'agente_retencion', f) : null;
    const explIgtf = condiciones ? condicionVigente(conds, 'IGTF', 'agente_percepcion', f) : null;
    const explIslr = condiciones ? condicionVigente(conds, 'ISLR', 'agente_retencion', f) : null;
    const explMun = condiciones ? condicionVigente(conds, 'MUNICIPAL', 'agente_retencion', f) : null;
    const explEst = condiciones ? condicionVigente(conds, 'ESTADAL', 'agente_retencion', f) : null;
    if (explIslr) {
        if (explIslr.valor)
            out.add('ISLR');
        else
            out.delete('ISLR');
    }
    else {
        out.add('ISLR');
    }
    if (explIva) {
        if (explIva.valor)
            out.add('IVA');
        else
            out.delete('IVA');
    }
    else if (esEspecial) {
        out.add('IVA');
    }
    if (explIgtf) {
        if (explIgtf.valor)
            out.add('IGTF');
        else
            out.delete('IGTF');
    }
    else if (esEspecial) {
        out.add('IGTF');
    }
    if (explMun) {
        if (explMun.valor)
            out.add('MUNICIPAL');
        else
            out.delete('MUNICIPAL');
    }
    else if (esEspecial) {
        out.add('MUNICIPAL');
    }
    if (explEst) {
        if (explEst.valor)
            out.add('ESTADAL');
        else
            out.delete('ESTADAL');
    }
    if (!esEspecial && !(explIva?.valor === true)) {
        out.delete('IVA');
    }
    if (!esEspecial && !(explIgtf?.valor === true)) {
        out.delete('IGTF');
    }
    return out;
}
export async function resolverImpuestosPracticaEmpresa(claves, fecha, empresaId, esEspecialEmpresa) {
    const f = (fecha || hoyVenezuela()).slice(0, 10);
    const esGt = !empresaId || esEmpresaGt({ id: empresaId });
    const targetCondId = esGt ? null : empresaId;
    const [rpcClaves, condicionesRaw] = await Promise.all([
        impuestosQuePractica(claves, f, empresaId ?? empresaPrincipal().id).catch(() => null),
        listCondiciones(targetCondId).catch(() => null),
    ]);
    const condiciones = condicionesRaw && esGt
        ? condicionesRaw.filter((c) => !c.empresaId || c.empresaId === empresaId || esEmpresaGt({ id: c.empresaId }))
        : condicionesRaw;
    return reconciliarPracticaEmpresa({
        rpcClaves,
        condiciones,
        esEspecialFicha: Boolean(esEspecialEmpresa),
        fecha: f,
    });
}
export function configConRegimenEfectivo(config, puede, esEspecialEmpresa) {
    const puedeIva = puede('iva', config);
    const puedeIgtf = puede('igtf', config);
    return {
        ...config,
        esContribuyenteEspecial: esEspecialEmpresa ?? puedeIgtf ?? config.esContribuyenteEspecial,
        esAgenteRetencionIva: puedeIva,
        retieneIslr: puede('islr', config),
        retieneMunicipal: puede('municipal', config),
        retieneEstadal: puede('regional', config),
    };
}
export function usePuedePracticarEmpresa(_empresaFicha, empresaId, fecha, refreshKey) {
    const [practica, setPractica] = useState(null);
    const [tickRealtime, setTickRealtime] = useState(0);
    const esGt = !empresaId || esEmpresaGt({ id: empresaId }) || (_empresaFicha ? esEmpresaGt(_empresaFicha) : false);
    const esEspecialFicha = Boolean(_empresaFicha?.esContribuyenteEspecial);
    useRealtime(['retencion_agente_condiciones', 'retencion_empresas_receptoras', 'parametros'], () => {
        setTickRealtime((n) => n + 1);
    });
    useEffect(() => {
        let vivo = true;
        const f = (fecha || hoyVenezuela()).slice(0, 10);
        resolverImpuestosPracticaEmpresa(TIPOS_IMPUESTO.map((t) => tipoAGt(t.key)), f, empresaId ?? empresaPrincipal().id, esEspecialFicha)
            .then((s) => {
            if (vivo) {
                setPractica(s ? new Set([...s].map((c) => tipoDeGt(c))) : null);
            }
        })
            .catch(() => {
            if (vivo)
                setPractica(null);
        });
        return () => { vivo = false; };
    }, [empresaId, fecha, esGt, esEspecialFicha, refreshKey, tickRealtime]);
    return useCallback((tipo, config) => {
        if (practica)
            return practica.has(tipo);
        if (esGt)
            return puedePracticar(tipo, config);
        if (esEspecialFicha && (tipo === 'iva' || tipo === 'igtf' || tipo === 'islr' || tipo === 'municipal'))
            return true;
        return tipo === 'islr';
    }, [esGt, esEspecialFicha, practica]);
}
