import {empresaActual as principal} from '#fiscal-producto';
import { useCallback, useEffect, useState } from 'react';
import { listEmpresasReceptoras } from './empresasReceptoras.repository.js';
import { multiEmpresaDisponible } from './../libroFiscal/disponibilidad.js';
import { useRealtime } from '#fiscal-producto';
export const CLAVE_EMPRESA_ACTUAL = 'gt.retenciones.empresaActual';
const ID_GT = 'sin-empresa';
export function esEmpresaGt(empresa) {
    if (!empresa)
        return false;
    const id = String(empresa.id ?? '').trim().toLowerCase();
    if(id===principal().id)return true; if (id === ID_GT || id === 'gt-default' || id === 'sd_biz' || id === 'gt' || id === '1')
        return true;
    const clave = String(empresa.clave ?? '').trim().toLowerCase();
    if (clave === 'gt' || clave === 'sd_biz' || clave === 'sd-biz')
        return true;
    const rif = String(empresa.rif ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (rif === 'S/RIF' || rif === 'S/RIF' || rif.includes('sin-rif'))
        return true;
    const nombre = String(empresa.nombre ?? '').trim().toLowerCase();
    if (nombre.includes('SD-BIZ') && !id.startsWith('empresa-mto') && !id.startsWith('empresa-mgg'))
        return true;
    return false;
}
export function empresaPorDefecto(empresas, guardadaId) {
    if (!empresas.length)
        return null;
    const activas = empresas.filter((e) => e.activo);
    const elegibles = activas.length ? activas : empresas;
    if (guardadaId && elegibles.some((e) => e.id === guardadaId))
        return guardadaId;
    const gt = elegibles.find((e) => esEmpresaGt(e));
    if (gt)
        return gt.id;
    return elegibles[0].id;
}
function leerGuardada() {
    try {
        return localStorage.getItem(CLAVE_EMPRESA_ACTUAL);
    }
    catch {
        return null;
    }
}
function guardar(id) {
    try {
        if (id)
            localStorage.setItem(CLAVE_EMPRESA_ACTUAL, id);
    }
    catch { }
}
export function useEmpresaActual(multiempresaHabilitado = true) {
    const [multiempresa, setMultiempresa] = useState(false);
    const [empresas, setEmpresas] = useState([]);
    const [empresaId, setEmpresaIdState] = useState(null);
    const [cargando, setCargando] = useState(true);
    const refrescar = useCallback(async () => {
        if (!multiempresaHabilitado) {
            setMultiempresa(false);
            setEmpresas([]);
            setEmpresaIdState(null);
            setCargando(false);
            return;
        }
        const hay = await multiEmpresaDisponible().catch(() => false);
        if (!hay) {
            setMultiempresa(false);
            setEmpresas([]);
            setEmpresaIdState(null);
            setCargando(false);
            return;
        }
        const lista = await listEmpresasReceptoras().catch(() => []);
        setMultiempresa(true);
        setEmpresas(lista);
        setEmpresaIdState((actual) => actual || empresaPorDefecto(lista, principal().id));
        setCargando(false);
    }, [multiempresaHabilitado]);
    useEffect(() => {
        void refrescar();
    }, [refrescar]);
    useRealtime(['retencion_empresas_receptoras', 'retencion_agente_condiciones'], () => {
        void refrescar();
    });
    const setEmpresaId = useCallback((id) => {
        setEmpresaIdState(id);
        guardar(id);
    }, []);
    const empresaActual = empresaId ? empresas.find((e) => e.id === empresaId) ?? null : null;
    return { multiempresa, empresas, empresaId, empresaActual, setEmpresaId, refrescar, cargando };
}
