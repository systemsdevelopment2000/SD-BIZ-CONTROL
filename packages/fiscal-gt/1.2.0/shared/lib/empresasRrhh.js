import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from '#fiscal-producto';
import { empresasRrhh, registrarEmpresas, suscribirEmpresas, versionEmpresas, } from '#fiscal-producto';
export const BUCKET_LOGOS_EMPRESAS = 'rrhh-empresas-logos';
let cargando = null;
let cargada = false;
export function urlLogoEmpresa(path) {
    if (!path)
        return null;
    return supabase.storage.from(BUCKET_LOGOS_EMPRESAS).getPublicUrl(path).data.publicUrl;
}
export function cargarEmpresasRrhh(forzar = false) {
    if (cargando && !forzar)
        return cargando;
    cargando = (async () => {
        const { data, error } = await supabase.from('rrhh_empresas')
            .select('clave, nombre, rif, domicilio, ciudad, email, whatsapp, logo_path, icono, activa, orden, moneda_pago')
            .order('orden').order('clave');
        if (error)
            throw error;
        registrarEmpresas((data ?? []).map((f) => ({ ...f, logo_url: urlLogoEmpresa(f.logo_path) })));
        cargada = true;
    })();
    cargando.catch(() => { cargando = null; });
    return cargando;
}
export function useEmpresasRrhh() {
    useSyncExternalStore(suscribirEmpresas, versionEmpresas, versionEmpresas);
    useEffect(() => { if (!cargada)
        void cargarEmpresasRrhh().catch(() => undefined); }, []);
    return empresasRrhh();
}
