import { supabase } from '#fiscal-producto';
import { comprimirImagen } from './../../shared/lib/comprimirImagen.js';
import { errorArchivoAdjunto, errorCupo, nombreSeguroAdjunto, } from './adjuntosSalidaReglas.js';
export const TOPE_SUBIDA_MS = 90000;
function conTope(p, ms, nombre) {
    return new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`«${nombre}» tardó más de ${Math.round(ms / 1000)} s en subir. Revisa la señal y vuelve a intentar desde el detalle.`)), ms);
        p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
    });
}
export function crearRepoAdjuntos(bucket, tabla) {
    async function list(modulo, refId) {
        if (!refId)
            return [];
        const { data, error } = await supabase.from(tabla).select('*')
            .eq('modulo', modulo).eq('ref_id', refId).order('created_at', { ascending: true });
        if (error)
            throw error;
        return (data ?? []);
    }
    async function agregar(modulo, refId, original, actor, verificarCupo = true) {
        const file = await comprimirImagen(original);
        const malo = errorArchivoAdjunto(file);
        if (malo)
            throw new Error(malo);
        if (verificarCupo) {
            const actuales = await list(modulo, refId);
            const sinCupo = errorCupo(actuales.length, 1);
            if (sinCupo)
                throw new Error(sinCupo);
        }
        const path = `${refId}/${Date.now().toString(36)}-${nombreSeguroAdjunto(file.name)}`;
        const { error: upErr } = await supabase.storage.from(bucket)
            .upload(path, file, { upsert: false, contentType: file.type || undefined });
        if (upErr)
            throw upErr;
        const { data, error } = await supabase.from(tabla)
            .insert({ modulo, ref_id: refId, path, nombre: file.name, content_type: file.type || null, tamano: file.size, created_by: actor ?? null })
            .select('*').single();
        if (error) {
            await supabase.storage.from(bucket).remove([path]).catch(() => { });
            throw error;
        }
        return data;
    }
    async function subir(modulo, refId, files, actor) {
        if (!files.length)
            return { subidos: 0, fallos: [] };
        const actuales = await list(modulo, refId).catch(() => []);
        const sinCupo = errorCupo(actuales.length, files.length);
        if (sinCupo)
            return { subidos: 0, fallos: [sinCupo] };
        const resultados = await Promise.allSettled(files.map((f) => conTope(agregar(modulo, refId, f, actor, false), TOPE_SUBIDA_MS, f.name)));
        let subidos = 0;
        const fallos = [];
        resultados.forEach((r, i) => {
            if (r.status === 'fulfilled')
                subidos++;
            else
                fallos.push(r.reason instanceof Error ? r.reason.message : `«${files[i].name}» no se pudo subir.`);
        });
        return { subidos, fallos };
    }
    async function borrarTodos(modulo, refId) {
        const lista = await list(modulo, refId).catch(() => []);
        if (!lista.length)
            return;
        await supabase.storage.from(bucket).remove(lista.map((a) => a.path)).catch(() => { });
        await supabase.from(tabla).delete().eq('modulo', modulo).eq('ref_id', refId);
    }
    async function eliminar(adjunto) {
        const { error } = await supabase.from(tabla).delete().eq('id', adjunto.id);
        if (error)
            throw error;
        await supabase.storage.from(bucket).remove([adjunto.path]).catch(() => { });
    }
    async function url(path) {
        const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 10);
        if (error || !data)
            throw error ?? new Error('No se pudo generar el enlace del adjunto');
        return data.signedUrl;
    }
    async function contar(modulo, refIds) {
        const m = new Map();
        if (!refIds.length)
            return m;
        const { data, error } = await supabase.from(tabla).select('ref_id').eq('modulo', modulo).in('ref_id', refIds);
        if (error)
            throw error;
        for (const r of (data ?? []))
            m.set(r.ref_id, (m.get(r.ref_id) ?? 0) + 1);
        return m;
    }
    async function listarDe(modulo, refIds) {
        if (!refIds.length)
            return [];
        const { data, error } = await supabase.from(tabla).select('*').eq('modulo', modulo).in('ref_id', refIds).order('created_at', { ascending: true });
        if (error)
            throw error;
        return (data ?? []);
    }
    async function urls(paths) {
        const m = new Map();
        if (!paths.length)
            return m;
        const { data, error } = await supabase.storage.from(bucket).createSignedUrls(paths, 60 * 10);
        if (error)
            throw error;
        for (const r of data ?? [])
            if (r.path && r.signedUrl)
                m.set(r.path, r.signedUrl);
        return m;
    }
    return { tabla, list, agregar, subir, eliminar, url, contar, borrarTodos, listarDe, urls };
}
export const adjuntosSalidasRepo = crearRepoAdjuntos('salidas-adjuntos', 'salidas_adjuntos');
export const listAdjuntosSalida = adjuntosSalidasRepo.list;
export const agregarAdjuntoSalida = adjuntosSalidasRepo.agregar;
export const subirAdjuntosSalida = adjuntosSalidasRepo.subir;
export const eliminarAdjuntoSalida = adjuntosSalidasRepo.eliminar;
export const urlAdjuntoSalida = adjuntosSalidasRepo.url;
