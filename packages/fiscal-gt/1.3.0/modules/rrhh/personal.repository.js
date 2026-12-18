import { leerCuentas } from './datosBancarios.js';
import { componerDireccionDesdeFichaNomina, mezclarDatosPagoConCuentas, mezclarDatosPagoConFichaNomina, } from './cargaMasivaNomina.js';
import { supabase } from '#fiscal-producto';
import { compararFicha, errorFicha, normalizarFicha } from './fichaNro.js';
import { errorCorreo, normalizarCorreo } from './correoPersonal.js';
import { normalizarCondicion } from './saludPersonal.js';
import { esNeutro, normalizarEncuadre } from './encuadreFoto.js';
import { normalizarInstruccion, normalizarTrabajo } from './instruccionYTrabajo.js';
const TABLE = 'personal';
export async function listPersonal(soloActivos = false, empresa, administrativo = false) {
    const campos = administrativo ? 'id,nombre,apellido,cedula,activo,cargo,departamento,telefono,ficha_nro' : '*';
    let q = supabase.from(TABLE).select(campos).order('nombre', { ascending: true });
    if (soloActivos)
        q = q.eq('activo', true);
    if (empresa)
        q = q.eq('empresa', empresa);
    const { data, error } = await q;
    if (error)
        throw error;
    return ordenarPorFicha((data ?? []));
}
export function ordenarPorFicha(lista) {
    const nombreDe = (p) => `${p.nombre} ${p.apellido ?? ''}`.trim();
    return [...lista].sort((a, b) => compararFicha(a.ficha_nro, b.ficha_nro) || nombreDe(a).localeCompare(nombreDe(b), 'es-VE'));
}
function trabajoDe(input) {
    return {
        empresa: input.trabajo_anterior_empresa,
        cargo: input.trabajo_anterior_cargo,
        duracion: input.trabajo_anterior_duracion,
        sueldo: input.trabajo_anterior_sueldo,
    };
}
function payload(input) {
    return {
        ...baseSinSueldo(input),
        sueldo_base: Math.round((Number(input.sueldo_base) || 0) * 100) / 100,
        ficha_nro: normalizarFicha(input.ficha_nro),
    };
}
function baseSinSueldo(input, soloDefinidos = false) {
    const todo = {
        nombre: input.nombre.trim(),
        apellido: (input.apellido ?? '').trim(),
        cedula: input.cedula?.trim() || null,
        rif: input.rif?.trim() || null,
        cargo: input.cargo?.trim() || null,
        departamento: input.departamento?.trim() || null,
        fecha_ingreso: input.fecha_ingreso || null,
        telefono: input.telefono?.trim() || null,
        correo: normalizarCorreo(input.correo),
        tiene_alergias: normalizarCondicion(input.tiene_alergias, input.alergias_detalle).tiene,
        alergias_detalle: normalizarCondicion(input.tiene_alergias, input.alergias_detalle).detalle,
        tiene_enfermedad: normalizarCondicion(input.tiene_enfermedad, input.enfermedad_detalle).tiene,
        enfermedad_detalle: normalizarCondicion(input.tiene_enfermedad, input.enfermedad_detalle).detalle,
        contacto_emergencia: input.contacto_emergencia?.trim() || null,
        contacto_emergencia_parentesco: input.contacto_emergencia_parentesco || null,
        telefono_emergencia: input.telefono_emergencia?.trim() || null,
        fecha_nacimiento: input.fecha_nacimiento || null,
        genero: input.genero || null,
        estado_civil: input.estado_civil || null,
        grupo_sanguineo: input.grupo_sanguineo?.trim() || null,
        nacionalidad: input.nacionalidad?.trim() || null,
        direccion: input.direccion?.trim() || null,
        carnet_vence: input.carnet_vence || null,
        grado_instruccion: normalizarInstruccion(input.grado_instruccion, input.titulo_obtenido).grado,
        titulo_obtenido: normalizarInstruccion(input.grado_instruccion, input.titulo_obtenido).titulo,
        trabajo_anterior_empresa: normalizarTrabajo(trabajoDe(input)).empresa,
        trabajo_anterior_cargo: normalizarTrabajo(trabajoDe(input)).cargo,
        trabajo_anterior_duracion: normalizarTrabajo(trabajoDe(input)).duracion,
        trabajo_anterior_sueldo: normalizarTrabajo(trabajoDe(input)).sueldo,
    };
    if (!soloDefinidos)
        return todo;
    const dado = input;
    const row = {};
    for (const [clave, valor] of Object.entries(todo)) {
        if (dado[clave] !== undefined)
            row[clave] = valor;
    }
    return row;
}
function errorDuplicado(error) {
    if (!error || error.code !== '23505')
        return null;
    const m = String(error.message ?? '');
    if (m.includes('personal_cedula_uk')) {
        return new Error('Ya hay una persona registrada con esa cédula. Búscala en la lista en vez de cargarla de nuevo (si está inactiva, activala).');
    }
    if (m.includes('personal_rif_uk')) {
        return new Error('Ya hay una persona registrada con ese RIF.');
    }
    if (m.includes('personal_ficha_uk') || m.includes('personal_ficha_clave_uk')) {
        return new Error('Ese número de ficha ya lo tiene otra persona de la misma nómina. Elige otro.');
    }
    return null;
}
export async function crearPersonal(input, actorEmail) {
    if (!input.nombre.trim())
        throw new Error('Indica el nombre.');
    const malaFicha = errorFicha(input.ficha_nro);
    if (malaFicha)
        throw new Error(malaFicha);
    const malCorreo = errorCorreo(input.correo);
    if (malCorreo)
        throw new Error(malCorreo);
    const dirCompuesta = input.direccion?.trim() || componerDireccionDesdeFichaNomina(input.ficha_nomina) || null;
    const datosPagoInicial = input.ficha_nomina
        ? mezclarDatosPagoConFichaNomina(null, input.ficha_nomina)
        : undefined;
    const { data, error } = await supabase.from(TABLE)
        .insert({
        ...payload({ ...input, direccion: dirCompuesta }),
        ...(datosPagoInicial ? { datos_pago: datosPagoInicial } : {}),
        empresa: input.empresa ?? 'SD',
        created_by: actorEmail ?? null,
    })
        .select('*').single();
    if (error)
        throw errorDuplicado(error) ?? error;
    return data;
}
export async function actualizarPersonal(id, patch) {
    if (!patch.nombre.trim())
        throw new Error('Indica el nombre.');
    const malCorreo = errorCorreo(patch.correo);
    if (malCorreo)
        throw new Error(malCorreo);
    const dirEfectiva = patch.direccion !== undefined
        ? patch.direccion?.trim() || componerDireccionDesdeFichaNomina(patch.ficha_nomina) || null
        : undefined;
    const row = baseSinSueldo(dirEfectiva !== undefined ? { ...patch, direccion: dirEfectiva } : patch, true);
    const ficha = normalizarFicha(patch.ficha_nro);
    if (ficha !== null) {
        const malaFicha = errorFicha(ficha);
        if (malaFicha)
            throw new Error(malaFicha);
        row.ficha_nro = ficha;
    }
    if (patch.ficha_nomina !== undefined) {
        const { data: actual } = await supabase.from(TABLE).select('datos_pago').eq('id', id).maybeSingle();
        row.datos_pago = mezclarDatosPagoConFichaNomina(actual?.datos_pago, patch.ficha_nomina);
    }
    const { data, error } = await supabase.from(TABLE).update(row).eq('id', id).select('*').single();
    if (error)
        throw errorDuplicado(error) ?? error;
    return data;
}
export async function setPersonalActivo(id, activo) {
    const { error } = await supabase.from(TABLE).update({ activo }).eq('id', id);
    if (error)
        throw error;
}
const ddmmaaaa = (iso) => iso.split('-').reverse().join('-');
export async function cambiarEstadoPersonal(p, cambio, actorEmail, actorName) {
    if (!cambio.fecha)
        throw new Error('Indica la fecha.');
    if (!cambio.motivo.trim())
        throw new Error('Indica el motivo.');
    const patch = { activo: cambio.activo };
    if (cambio.activo && cambio.actualizarIngreso)
        patch.fecha_ingreso = cambio.fecha;
    const { error } = await supabase.from(TABLE).update(patch).eq('id', p.id);
    if (error)
        throw error;
    const detalle = cambio.detalle?.trim();
    const ingreso = cambio.activo && cambio.actualizarIngreso && p.fecha_ingreso && p.fecha_ingreso !== cambio.fecha
        ? ` La fecha de ingreso pasó de ${ddmmaaaa(p.fecha_ingreso)} a ${ddmmaaaa(cambio.fecha)}.` : '';
    const { error: e2 } = await supabase.from('rrhh_eventos').insert({
        personal_id: p.id, tipo: 'nota', fecha_desde: cambio.fecha,
        descripcion: `${cambio.activo ? '↩ REACTIVADO' : '⏸ DESACTIVADO'} el ${ddmmaaaa(cambio.fecha)} · ${cambio.motivo.trim()}${detalle ? `: ${detalle}` : ''}.${ingreso}`,
        creado_por: actorEmail ?? null, actor_name: actorName ?? null,
    });
    if (e2)
        throw new Error(`${cambio.activo ? 'Quedó activo' : 'Quedó inactivo'}, pero no se pudo anotar en su historial: ${e2.message}`);
}
export async function resumenBorradoPersonal(id) {
    const { data, error } = await supabase.rpc('personal_resumen_borrado', { p_id: id });
    if (error)
        return null;
    const fila = (Array.isArray(data) ? data[0] : data);
    if (!fila)
        return null;
    const n = (v) => Number(v) || 0;
    return {
        documentos: n(fila.documentos),
        familiares: n(fila.familiares),
        sueldos: n(fila.sueldos),
        eventos: n(fila.eventos),
        anticipos: n(fila.anticipos),
        renglones_nomina: n(fila.renglones_nomina),
    };
}
export async function eliminarPersonal(id) {
    const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id');
    if (error) {
        throw new Error(error.message || 'No se pudo eliminar.');
    }
    if (!data || data.length === 0)
        throw new Error('No se pudo eliminar: sin permiso o ya no existía.');
}
const FOTOS_BUCKET = 'personal-fotos';
const MAX_FOTO_BYTES = 5 * 1024 * 1024;
export async function subirFotoPersonal(id, file, fotoAnterior) {
    if (!file.type.startsWith('image/'))
        throw new Error('La foto debe ser una imagen.');
    if (file.size > MAX_FOTO_BYTES)
        throw new Error('La foto no puede superar 5 MB.');
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `${id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(FOTOS_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (error)
        throw error;
    const { error: updErr } = await supabase.from(TABLE)
        .update({ foto_path: path, foto_encuadre: null }).eq('id', id);
    if (updErr)
        throw updErr;
    if (fotoAnterior)
        await supabase.storage.from(FOTOS_BUCKET).remove([fotoAnterior]).catch(() => { });
    return path;
}
export async function borrarFotoPersonal(id, fotoPath) {
    const { error } = await supabase.from(TABLE)
        .update({ foto_path: null, foto_encuadre: null }).eq('id', id);
    if (error)
        throw error;
    if (fotoPath)
        await supabase.storage.from(FOTOS_BUCKET).remove([fotoPath]).catch(() => { });
}
export async function guardarEncuadreFoto(id, encuadre) {
    const valor = !encuadre || esNeutro(encuadre) ? null : normalizarEncuadre(encuadre);
    const { error } = await supabase.from(TABLE).update({ foto_encuadre: valor }).eq('id', id);
    if (error)
        throw error;
}
export async function getFotoPersonalUrl(path) {
    const { data, error } = await supabase.storage.from(FOTOS_BUCKET).createSignedUrl(path, 300);
    if (error || !data)
        throw error ?? new Error('No se pudo generar el enlace de la foto');
    return data.signedUrl;
}
export async function fotoPersonalDataUrl(path) {
    const { data, error } = await supabase.storage.from(FOTOS_BUCKET).download(path);
    if (error || !data)
        throw error ?? new Error('No se pudo descargar la foto');
    return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(data);
    });
}
export async function listCuentasPago(id) {
    const { data, error } = await supabase.from(TABLE).select('datos_pago').eq('id', id).maybeSingle();
    if (error)
        throw error;
    return leerCuentas(data?.datos_pago);
}
export async function guardarCuentasPago(id, cuentas) {
    const { data: actual } = await supabase.from(TABLE).select('datos_pago').eq('id', id).maybeSingle();
    const nuevoDatosPago = mezclarDatosPagoConCuentas(actual?.datos_pago, cuentas);
    const { data, error } = await supabase.from(TABLE).update({ datos_pago: nuevoDatosPago }).eq('id', id).select('id');
    if (error)
        throw error;
    if (!data?.length)
        throw new Error('No se pudieron guardar los datos bancarios: no tienes permiso de escritura en RRHH.');
}
