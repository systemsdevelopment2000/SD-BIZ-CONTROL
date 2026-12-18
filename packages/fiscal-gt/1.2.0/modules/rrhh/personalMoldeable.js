import { PARENTESCOS, antiguedad, edad, hijosDe, labelEmpresa, labelEstadoCivil, labelGenero, labelParentesco, } from './fichaPersonal.js';
import { datosDeCuenta, extraerDatosBinance, infoTipo, leerCuentas, tieneDatosBinance } from './datosBancarios.js';
import { GRADOS, normalizarTrabajo, resumenTrabajo } from './instruccionYTrabajo.js';
import { textoCondicion } from './saludPersonal.js';
export const CAMPOS_REPORTE_PERSONAL = [
    { clave: 'ficha_nro', etiqueta: 'Ficha N°', categoria: 'identificacion', anchoPdf: 16, anchoExcel: 10, alineacion: 'center', formato: 'texto' },
    { clave: 'nombre_completo', etiqueta: 'Nombres y Apellidos', categoria: 'identificacion', anchoPdf: 48, anchoExcel: 28, alineacion: 'left', formato: 'texto' },
    { clave: 'cedula', etiqueta: 'Cédula', categoria: 'identificacion', anchoPdf: 24, anchoExcel: 14, alineacion: 'center', formato: 'texto' },
    { clave: 'rif', etiqueta: 'RIF', categoria: 'identificacion', anchoPdf: 24, anchoExcel: 15, alineacion: 'center', formato: 'texto' },
    { clave: 'nacionalidad', etiqueta: 'Nacionalidad', categoria: 'identificacion', anchoPdf: 22, anchoExcel: 14, alineacion: 'left', formato: 'texto' },
    { clave: 'empresa', etiqueta: 'Empresa / Nómina', categoria: 'laboral', anchoPdf: 28, anchoExcel: 18, alineacion: 'left', formato: 'texto' },
    { clave: 'cargo', etiqueta: 'Cargo', categoria: 'laboral', anchoPdf: 38, anchoExcel: 24, alineacion: 'left', formato: 'texto' },
    { clave: 'departamento', etiqueta: 'Departamento', categoria: 'laboral', anchoPdf: 34, anchoExcel: 22, alineacion: 'left', formato: 'texto' },
    { clave: 'estado_texto', etiqueta: 'Estado', categoria: 'laboral', anchoPdf: 18, anchoExcel: 12, alineacion: 'center', formato: 'texto' },
    { clave: 'fecha_ingreso', etiqueta: 'Fecha Ingreso', categoria: 'laboral', anchoPdf: 22, anchoExcel: 14, alineacion: 'center', formato: 'fecha' },
    { clave: 'antiguedad_texto', etiqueta: 'Antigüedad', categoria: 'laboral', anchoPdf: 24, anchoExcel: 15, alineacion: 'left', formato: 'texto' },
    { clave: 'carnet_vence', etiqueta: 'Venc. Carnet', categoria: 'laboral', anchoPdf: 22, anchoExcel: 14, alineacion: 'center', formato: 'fecha' },
    { clave: 'sueldo_base', etiqueta: 'Sueldo Base ($ USD)', categoria: 'remuneracion', anchoPdf: 26, anchoExcel: 16, alineacion: 'right', formato: 'moneda' },
    { clave: 'sueldo_bs_20', etiqueta: 'Sueldo 20% (Bs · tasa día)', categoria: 'remuneracion', anchoPdf: 26, anchoExcel: 17, alineacion: 'right', formato: 'moneda_bs', descripcion: '20 % del sueldo mensual convertido a Bs con la tasa BCV del día.' },
    { clave: 'sueldo_bs_80', etiqueta: 'Sueldo 80% (Bs · tasa día)', categoria: 'remuneracion', anchoPdf: 26, anchoExcel: 17, alineacion: 'right', formato: 'moneda_bs', descripcion: '80 % del sueldo mensual convertido a Bs con la tasa BCV del día.' },
    { clave: 'sueldo_bs_100', etiqueta: 'Sueldo 100% (Bs · tasa día)', categoria: 'remuneracion', anchoPdf: 26, anchoExcel: 17, alineacion: 'right', formato: 'moneda_bs', descripcion: 'Sueldo mensual completo convertido a Bs con la tasa BCV del día.' },
    { clave: 'datos_pago', etiqueta: 'Método / Datos de Pago', categoria: 'remuneracion', anchoPdf: 44, anchoExcel: 32, alineacion: 'left', formato: 'texto' },
    { clave: 'binance_nombre', etiqueta: 'Nombre (Binance)', categoria: 'remuneracion', anchoPdf: 34, anchoExcel: 24, alineacion: 'left', formato: 'texto' },
    { clave: 'binance_correo', etiqueta: 'Correo (Binance)', categoria: 'remuneracion', anchoPdf: 40, anchoExcel: 28, alineacion: 'left', formato: 'texto' },
    { clave: 'binance_alias', etiqueta: 'Alias (Binance)', categoria: 'remuneracion', anchoPdf: 26, anchoExcel: 18, alineacion: 'left', formato: 'texto' },
    { clave: 'binance_id', etiqueta: 'ID (Binance)', categoria: 'remuneracion', anchoPdf: 24, anchoExcel: 16, alineacion: 'center', formato: 'texto' },
    { clave: 'binance_trc20', etiqueta: 'TRC20', categoria: 'remuneracion', anchoPdf: 48, anchoExcel: 38, alineacion: 'left', formato: 'texto' },
    { clave: 'hijos_texto', etiqueta: 'Hijos / Carga', categoria: 'familia', anchoPdf: 24, anchoExcel: 15, alineacion: 'center', formato: 'texto' },
    { clave: 'cantidad_hijos', etiqueta: 'Cant. Hijos', categoria: 'familia', anchoPdf: 18, anchoExcel: 12, alineacion: 'right', formato: 'numero' },
    { clave: 'carga_familiar_total', etiqueta: 'Carga Familiar Total', categoria: 'familia', anchoPdf: 20, anchoExcel: 14, alineacion: 'right', formato: 'numero' },
    { clave: 'nombres_hijos', etiqueta: 'Detalle Hijos', categoria: 'familia', anchoPdf: 40, anchoExcel: 30, alineacion: 'left', formato: 'texto' },
    { clave: 'detalle_familiares', etiqueta: 'Detalle Carga Familiar', categoria: 'familia', anchoPdf: 44, anchoExcel: 32, alineacion: 'left', formato: 'texto' },
    { clave: 'fecha_nacimiento', etiqueta: 'Fecha de Nacimiento', categoria: 'demografia', anchoPdf: 22, anchoExcel: 14, alineacion: 'center', formato: 'fecha' },
    { clave: 'edad', etiqueta: 'Edad', categoria: 'demografia', anchoPdf: 14, anchoExcel: 8, alineacion: 'right', formato: 'numero' },
    { clave: 'genero_texto', etiqueta: 'Género', categoria: 'demografia', anchoPdf: 18, anchoExcel: 12, alineacion: 'center', formato: 'texto' },
    { clave: 'estado_civil_texto', etiqueta: 'Estado Civil', categoria: 'demografia', anchoPdf: 22, anchoExcel: 14, alineacion: 'center', formato: 'texto' },
    { clave: 'grado_instruccion_texto', etiqueta: 'Grado Instrucción', categoria: 'demografia', anchoPdf: 26, anchoExcel: 18, alineacion: 'left', formato: 'texto' },
    { clave: 'titulo_obtenido', etiqueta: 'Título / Especialidad', categoria: 'demografia', anchoPdf: 32, anchoExcel: 22, alineacion: 'left', formato: 'texto' },
    { clave: 'trabajo_anterior', etiqueta: 'Trabajo Anterior', categoria: 'demografia', anchoPdf: 40, anchoExcel: 28, alineacion: 'left', formato: 'texto' },
    { clave: 'grupo_sanguineo', etiqueta: 'Grupo Sangre', categoria: 'demografia', anchoPdf: 16, anchoExcel: 10, alineacion: 'center', formato: 'texto' },
    { clave: 'alergias', etiqueta: 'Alergias', categoria: 'demografia', anchoPdf: 28, anchoExcel: 20, alineacion: 'left', formato: 'texto' },
    { clave: 'enfermedades', etiqueta: 'Enfermedad / Condición', categoria: 'demografia', anchoPdf: 30, anchoExcel: 22, alineacion: 'left', formato: 'texto' },
    { clave: 'condicion_salud', etiqueta: 'Condición Médica', categoria: 'demografia', anchoPdf: 30, anchoExcel: 20, alineacion: 'left', formato: 'texto' },
    { clave: 'telefono', etiqueta: 'Teléfono', categoria: 'contacto', anchoPdf: 24, anchoExcel: 15, alineacion: 'center', formato: 'texto' },
    { clave: 'correo', etiqueta: 'Correo', categoria: 'contacto', anchoPdf: 36, anchoExcel: 25, alineacion: 'left', formato: 'texto' },
    { clave: 'direccion', etiqueta: 'Dirección', categoria: 'contacto', anchoPdf: 44, anchoExcel: 30, alineacion: 'left', formato: 'texto' },
    { clave: 'contacto_emergencia', etiqueta: 'Contacto Emergencia', categoria: 'contacto', anchoPdf: 32, anchoExcel: 22, alineacion: 'left', formato: 'texto' },
    { clave: 'parentesco_emergencia', etiqueta: 'Parentesco Emergencia', categoria: 'contacto', anchoPdf: 24, anchoExcel: 16, alineacion: 'center', formato: 'texto' },
    { clave: 'telefono_emergencia', etiqueta: 'Tlf. Emergencia', categoria: 'contacto', anchoPdf: 24, anchoExcel: 15, alineacion: 'center', formato: 'texto' },
    { clave: 'sueldo_anterior', etiqueta: 'Sueldo Anterior ($)', categoria: 'historico', anchoPdf: 24, anchoExcel: 16, alineacion: 'right', formato: 'moneda' },
    { clave: 'fecha_ultimo_aumento', etiqueta: 'Fecha Cambio Sueldo', categoria: 'historico', anchoPdf: 22, anchoExcel: 14, alineacion: 'center', formato: 'fecha' },
    { clave: 'variacion_sueldo_usd', etiqueta: 'Diferencia Sueldo ($)', categoria: 'historico', anchoPdf: 22, anchoExcel: 15, alineacion: 'right', formato: 'moneda' },
    { clave: 'variacion_sueldo_pct', etiqueta: 'Variación Sueldo (%)', categoria: 'historico', anchoPdf: 20, anchoExcel: 14, alineacion: 'right', formato: 'numero' },
    { clave: 'motivo_ultimo_aumento', etiqueta: 'Motivo Cambio Sueldo', categoria: 'historico', anchoPdf: 34, anchoExcel: 24, alineacion: 'left', formato: 'texto' },
    { clave: 'cargo_anterior', etiqueta: 'Cargo Anterior', categoria: 'historico', anchoPdf: 32, anchoExcel: 22, alineacion: 'left', formato: 'texto' },
    { clave: 'departamento_anterior', etiqueta: 'Depto. Anterior', categoria: 'historico', anchoPdf: 30, anchoExcel: 20, alineacion: 'left', formato: 'texto' },
    { clave: 'fecha_cambio_cargo', etiqueta: 'Fecha Cambio Cargo', categoria: 'historico', anchoPdf: 22, anchoExcel: 14, alineacion: 'center', formato: 'fecha' },
    { clave: 'motivo_cambio_cargo', etiqueta: 'Motivo Cambio Cargo', categoria: 'historico', anchoPdf: 34, anchoExcel: 24, alineacion: 'left', formato: 'texto' },
    { clave: 'actor_name', etiqueta: 'Registrado Por', categoria: 'historico', anchoPdf: 26, anchoExcel: 18, alineacion: 'left', formato: 'texto' },
];
export const CAMPOS_POR_DEFECTO_POR_MODO = {
    departamento: ['nombre_completo', 'cedula', 'cargo', 'sueldo_base', 'antiguedad_texto', 'hijos_texto', 'estado_texto'],
    cargo: ['nombre_completo', 'cedula', 'departamento', 'sueldo_base', 'antiguedad_texto', 'hijos_texto', 'estado_texto'],
    empresa: ['nombre_completo', 'cedula', 'departamento', 'cargo', 'sueldo_base', 'antiguedad_texto', 'estado_texto'],
    estado: ['nombre_completo', 'cedula', 'departamento', 'cargo', 'empresa', 'sueldo_base', 'fecha_ingreso'],
    genero: ['nombre_completo', 'cedula', 'departamento', 'cargo', 'edad', 'hijos_texto', 'sueldo_base'],
    hijos: ['nombre_completo', 'cedula', 'departamento', 'cargo', 'cantidad_hijos', 'nombres_hijos', 'sueldo_base'],
    antiguedad: ['nombre_completo', 'cedula', 'departamento', 'cargo', 'fecha_ingreso', 'antiguedad_texto', 'sueldo_base'],
    grado_instruccion: ['nombre_completo', 'cedula', 'departamento', 'cargo', 'titulo_obtenido', 'sueldo_base'],
    detallado: ['ficha_nro', 'nombre_completo', 'cedula', 'rif', 'departamento', 'cargo', 'empresa', 'sueldo_base', 'antiguedad_texto', 'hijos_texto', 'telefono', 'estado_texto'],
};
export const CAMPOS_BINANCE_PERSONAL = [
    'binance_nombre',
    'binance_correo',
    'binance_alias',
    'binance_id',
    'binance_trc20',
];
export const CAMPOS_DISPONIBLES_BINANCE = [
    ...CAMPOS_BINANCE_PERSONAL,
    'nombre_completo',
    'cedula',
    'empresa',
];
export const CAMPOS_POR_DEFECTO_POR_AMBITO = {
    directorio: ['nombre_completo', 'cedula', 'rif', 'cargo', 'departamento', 'empresa', 'sueldo_base', 'antiguedad_texto', 'hijos_texto', 'estado_texto'],
    datos_binance: [...CAMPOS_BINANCE_PERSONAL],
    historico_salarial: ['nombre_completo', 'cargo', 'departamento', 'sueldo_anterior', 'sueldo_base', 'variacion_sueldo_usd', 'variacion_sueldo_pct', 'fecha_ultimo_aumento', 'motivo_ultimo_aumento', 'empresa'],
    historico_cargos: ['nombre_completo', 'cargo_anterior', 'cargo', 'departamento', 'fecha_cambio_cargo', 'motivo_cambio_cargo', 'actor_name', 'empresa'],
};
export const CAMPOS_PRINCIPALES_PERSONAL = [
    'nombre_completo',
    'cedula',
    'cargo',
    'departamento',
    'empresa',
    'sueldo_base',
    'antiguedad_texto',
    'hijos_texto',
    'estado_texto',
];
const txt = (v) => (v ?? '').replace(/\s+/g, ' ').trim();
const fmtFecha = (f) => {
    const d = String(f ?? '').slice(0, 10);
    return d.length === 10 ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '';
};
export function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
}
export function formatearUsd(monto) {
    return `$ ${Number(monto || 0).toLocaleString('es-VE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}
export function formatearBs(monto) {
    return `Bs ${Number(monto || 0).toLocaleString('es-VE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}
export function sueldosEnBs(sueldoUsd, tasaBs) {
    const tasa = Math.max(0, Number(tasaBs) || 0);
    const total = round2((Number(sueldoUsd) || 0) * tasa);
    return {
        p20: round2(total * 0.2),
        p80: round2(total * 0.8),
        p100: total,
    };
}
export function formatearDatosPagoPersonal(datosPago) {
    if (!datosPago)
        return '';
    if (typeof datosPago === 'string') {
        const limpio = datosPago.trim();
        return limpio && limpio !== '{}' ? limpio : '';
    }
    const cuentas = leerCuentas(datosPago);
    if (cuentas.length > 0) {
        const ordenadas = [...cuentas].sort((a, b) => Number(!!b.principal) - Number(!!a.principal));
        return ordenadas
            .map((c) => {
            const info = infoTipo(c.tipo);
            const marca = ordenadas.length > 1 && c.principal ? ' (Principal)' : '';
            const detalle = datosDeCuenta(c)
                .map((d) => `${d.etiqueta}: ${d.valor}`)
                .join(' · ');
            return detalle ? `${info.label} (${info.moneda})${marca}: ${detalle}` : `${info.label} (${info.moneda})${marca}`;
        })
            .join(' | ');
    }
    if (typeof datosPago === 'object') {
        const entradas = Object.entries(datosPago)
            .filter(([k, v]) => k !== 'cuentas' && v != null && v !== '' && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'))
            .map(([k, v]) => `${k}: ${String(v).trim()}`);
        return entradas.join(' · ');
    }
    return '';
}
export function normalizarPersonal(p, familiaresMap, ambito = 'directorio') {
    const fam = familiaresMap?.get(p.id) ?? [];
    const hijos = hijosDe(fam);
    const tieneHijos = hijos.length > 0;
    const antig = antiguedad(p.fecha_ingreso);
    const antigAnios = antig?.anios ?? 0;
    const antigMeses = antig?.meses ?? 0;
    const antigTexto = antig?.texto ?? 'Recién ingresado';
    const edadCalculada = edad(p.fecha_nacimiento);
    const sueldo = round2(Number(p.sueldo_base) || 0);
    const nombres = txt(p.nombre);
    const apellidos = txt(p.apellido);
    const nombreCompleto = [nombres, apellidos].filter(Boolean).join(' ') || txt(p.cedula) || 'Sin nombre';
    const nombresHijos = hijos
        .map((h) => {
        const e = edad(h.fecha_nacimiento);
        return e !== null ? `${txt(h.nombre)} (${e}a)` : txt(h.nombre);
    })
        .filter(Boolean)
        .join(' · ');
    const detalleFamiliares = fam
        .map((f) => {
        const nom = txt(f.nombre);
        const par = labelParentesco(f.parentesco);
        const e = edad(f.fecha_nacimiento);
        const sufijo = e !== null ? `${par}, ${e}a` : par;
        return nom ? `${nom} (${sufijo})` : sufijo;
    })
        .filter(Boolean)
        .join(' · ');
    const claveInst = txt(p.grado_instruccion);
    const gInst = GRADOS.find((g) => g.value === claveInst)?.label ?? claveInst;
    const trabNorm = normalizarTrabajo({
        empresa: p.trabajo_anterior_empresa,
        cargo: p.trabajo_anterior_cargo,
        duracion: p.trabajo_anterior_duracion,
        sueldo: p.trabajo_anterior_sueldo,
    });
    const baseTrab = resumenTrabajo(trabNorm);
    const sueldoTrabTxt = trabNorm.sueldo != null && trabNorm.sueldo > 0
        ? `$ ${Number.isInteger(trabNorm.sueldo) ? String(trabNorm.sueldo) : trabNorm.sueldo.toFixed(2).replace('.', ',')}`
        : '';
    const trabajoAnterior = [baseTrab, sueldoTrabTxt].filter(Boolean).join(' · ');
    const alergiasTxt = p.tiene_alergias == null ? '' : textoCondicion(p.tiene_alergias, p.alergias_detalle);
    const enfermedadesTxt = p.tiene_enfermedad == null ? '' : textoCondicion(p.tiene_enfermedad, p.enfermedad_detalle);
    const salud = [
        p.tiene_alergias ? `Alergia: ${txt(p.alergias_detalle) || 'Sí'}` : null,
        p.tiene_enfermedad ? `Condición: ${txt(p.enfermedad_detalle) || 'Sí'}` : null,
    ].filter(Boolean).join(' · ') || (p.tiene_alergias === false && p.tiene_enfermedad === false ? 'Sin alergias ni enfermedades' : '');
    const parentescoRaw = txt(p.contacto_emergencia_parentesco);
    const parentescoEmergencia = parentescoRaw
        ? (PARENTESCOS.find((x) => x.valor === parentescoRaw)?.label ?? parentescoRaw)
        : '';
    const binance = extraerDatosBinance(p.datos_pago);
    return {
        id: p.id,
        ambito,
        ficha_nro: txt(p.ficha_nro),
        nombre: nombres,
        apellido: apellidos,
        nombre_completo: nombreCompleto,
        cedula: txt(p.cedula),
        rif: txt(p.rif),
        nacionalidad: txt(p.nacionalidad),
        foto_url: p.foto_path || null,
        empresa: p.empresa || 'SD',
        empresa_nombre: labelEmpresa(p.empresa),
        cargo: txt(p.cargo) || 'Sin cargo asignado',
        departamento: txt(p.departamento) || 'Sin departamento',
        activo: !!p.activo,
        estado_texto: p.activo ? 'Activo' : 'Inactivo',
        fecha_ingreso: fmtFecha(p.fecha_ingreso),
        antiguedad_anos: antigAnios,
        antiguedad_meses: antigMeses,
        antiguedad_texto: antigTexto,
        carnet_vence: fmtFecha(p.carnet_vence),
        sueldo_base: sueldo,
        sueldo_base_formato: formatearUsd(sueldo),
        datos_pago: formatearDatosPagoPersonal(p.datos_pago),
        binance_nombre: binance.nombre,
        binance_correo: binance.correo,
        binance_alias: binance.alias,
        binance_id: binance.id,
        binance_trc20: binance.trc20,
        tiene_binance: tieneDatosBinance(p.datos_pago),
        tiene_hijos: tieneHijos,
        hijos_texto: tieneHijos ? `${hijos.length} hijo(s)` : 'Sin hijos',
        cantidad_hijos: hijos.length,
        carga_familiar_total: fam.length,
        nombres_hijos: nombresHijos,
        detalle_familiares: detalleFamiliares,
        fecha_nacimiento: fmtFecha(p.fecha_nacimiento),
        edad: edadCalculada,
        genero: p.genero || '',
        genero_texto: labelGenero(p.genero) || 'No especificado',
        estado_civil: p.estado_civil || '',
        estado_civil_texto: labelEstadoCivil(p.estado_civil) || 'No especificado',
        grado_instruccion: claveInst,
        grado_instruccion_texto: gInst || 'No especificado',
        titulo_obtenido: txt(p.titulo_obtenido),
        trabajo_anterior: trabajoAnterior,
        grupo_sanguineo: txt(p.grupo_sanguineo),
        alergias: alergiasTxt,
        enfermedades: enfermedadesTxt,
        condicion_salud: salud,
        telefono: txt(p.telefono),
        correo: txt(p.correo),
        direccion: txt(p.direccion),
        contacto_emergencia: txt(p.contacto_emergencia),
        parentesco_emergencia: parentescoEmergencia,
        telefono_emergencia: txt(p.telefono_emergencia),
        sueldo_anterior: null,
        fecha_ultimo_aumento: null,
        variacion_sueldo_usd: null,
        variacion_sueldo_pct: null,
        motivo_ultimo_aumento: null,
        total_aumentos: 0,
        cargo_anterior: null,
        departamento_anterior: null,
        fecha_cambio_cargo: null,
        motivo_cambio_cargo: null,
        tiempo_en_cargo_actual: null,
        actor_name: null,
    };
}
export function normalizarHistoricoSalarial(cambios, personasMap, familiaresMap) {
    return cambios.map((c) => {
        const p = personasMap.get(c.personal_id) ?? {
            id: c.personal_id,
            nombre: 'Trabajador',
            apellido: 'Registrado',
            empresa: 'SD',
            activo: true,
            sueldo_base: c.sueldo_nuevo,
            created_at: c.created_at,
        };
        const filaBase = normalizarPersonal(p, familiaresMap, 'historico_salarial');
        const ant = c.sueldo_anterior != null ? Number(c.sueldo_anterior) : null;
        const nvo = Number(c.sueldo_nuevo) || 0;
        const delta = ant != null ? round2(nvo - ant) : null;
        const pct = ant != null && ant > 0 ? round2(((nvo - ant) / ant) * 100) : null;
        return {
            ...filaBase,
            id: c.id,
            sueldo_base: nvo,
            sueldo_base_formato: formatearUsd(nvo),
            sueldo_anterior: ant,
            fecha_ultimo_aumento: fmtFecha(c.fecha),
            variacion_sueldo_usd: delta,
            variacion_sueldo_pct: pct,
            motivo_ultimo_aumento: txt(c.motivo) || (c.historico ? 'Registro histórico' : 'Cambio de sueldo'),
        };
    });
}
export function normalizarHistoricoCargos(cambios, personasMap, familiaresMap) {
    return cambios.map((c) => {
        const p = personasMap.get(c.personal_id) ?? {
            id: c.personal_id,
            nombre: 'Trabajador',
            apellido: 'Registrado',
            empresa: 'SD',
            activo: true,
            sueldo_base: 0,
            created_at: c.created_at,
        };
        const filaBase = normalizarPersonal(p, familiaresMap, 'historico_cargos');
        return {
            ...filaBase,
            id: c.id,
            cargo: txt(c.cargo_nuevo) || filaBase.cargo,
            cargo_anterior: txt(c.cargo_anterior) || 'Sin cargo previo',
            departamento: txt(c.departamento_nuevo) || filaBase.departamento,
            departamento_anterior: txt(c.departamento_anterior) || null,
            fecha_cambio_cargo: fmtFecha(c.fecha),
            motivo_cambio_cargo: txt(c.motivo) || 'Cambio de cargo registrado',
            actor_name: txt(c.actor_name) || null,
        };
    });
}
export function filtrarFilasPersonal(filas, opciones) {
    const empSet = opciones.empresasSel && opciones.empresasSel.length > 0 ? new Set(opciones.empresasSel) : null;
    const depSet = opciones.departamentosSel && opciones.departamentosSel.length > 0 ? new Set(opciones.departamentosSel) : null;
    const carSet = opciones.cargosSel && opciones.cargosSel.length > 0 ? new Set(opciones.cargosSel) : null;
    const genSet = opciones.generosSel && opciones.generosSel.length > 0 ? new Set(opciones.generosSel) : null;
    const estSet = opciones.estadosSel && opciones.estadosSel.length > 0 ? new Set(opciones.estadosSel) : null;
    const hijosFiltro = opciones.hijosFiltro ?? 'todos';
    return filas.filter((f) => {
        if (empSet?.has('__ninguno__') || depSet?.has('__ninguno__') || carSet?.has('__ninguno__')) {
            return false;
        }
        if (empSet && !empSet.has(f.empresa))
            return false;
        if (depSet && !depSet.has(f.departamento))
            return false;
        if (carSet && !carSet.has(f.cargo))
            return false;
        if (genSet && !genSet.has(f.genero || 'sin_genero'))
            return false;
        if (estSet) {
            const estadoClave = f.activo ? 'activos' : 'inactivos';
            if (!estSet.has(estadoClave))
                return false;
        }
        if (hijosFiltro === 'si' && !f.tiene_hijos)
            return false;
        if (hijosFiltro === 'no' && f.tiene_hijos)
            return false;
        if (opciones.soloConBinance && !f.tiene_binance)
            return false;
        return true;
    });
}
export function ordenarFilasPersonal(filas, orden) {
    const copia = [...filas];
    switch (orden) {
        case 'sueldo_desc':
            return copia.sort((a, b) => b.sueldo_base - a.sueldo_base || a.nombre_completo.localeCompare(b.nombre_completo, 'es'));
        case 'sueldo_asc':
            return copia.sort((a, b) => a.sueldo_base - b.sueldo_base || a.nombre_completo.localeCompare(b.nombre_completo, 'es'));
        case 'antiguedad_desc':
            return copia.sort((a, b) => {
                const delta = (b.antiguedad_anos * 12 + b.antiguedad_meses) - (a.antiguedad_anos * 12 + a.antiguedad_meses);
                return delta !== 0 ? delta : a.nombre_completo.localeCompare(b.nombre_completo, 'es');
            });
        case 'cedula':
            return copia.sort((a, b) => a.cedula.localeCompare(b.cedula, 'es', { numeric: true }));
        case 'alfabetico':
        default:
            return copia.sort((a, b) => a.nombre_completo.localeCompare(b.nombre_completo, 'es', { sensitivity: 'base' }));
    }
}
export function procesarFilasReportePersonal(filasFiltradas, agrupacion, orden = 'alfabetico') {
    const totalPersonal = filasFiltradas.length;
    let totalActivos = 0;
    let totalInactivos = 0;
    let masaSalarialTotalUsd = 0;
    let sumaEdades = 0;
    let cantConEdad = 0;
    let sumaMesesAntig = 0;
    let conHijos = 0;
    let sinHijos = 0;
    let totalHijosRegistrados = 0;
    let totalHombres = 0;
    let totalMujeres = 0;
    let totalOtroGenero = 0;
    let totalSinGenero = 0;
    const deptoMap = new Map();
    const empresasSet = new Set();
    for (const f of filasFiltradas) {
        if (f.activo)
            totalActivos++;
        else
            totalInactivos++;
        masaSalarialTotalUsd += f.sueldo_base;
        sumaMesesAntig += f.antiguedad_anos * 12 + f.antiguedad_meses;
        if (f.edad !== null) {
            sumaEdades += f.edad;
            cantConEdad++;
        }
        if (f.tiene_hijos) {
            conHijos++;
            totalHijosRegistrados += f.cantidad_hijos;
        }
        else {
            sinHijos++;
        }
        if (f.genero === 'M')
            totalHombres++;
        else if (f.genero === 'F')
            totalMujeres++;
        else if (f.genero)
            totalOtroGenero++;
        else
            totalSinGenero++;
        empresasSet.add(f.empresa);
        const d = f.departamento || 'Sin departamento';
        const regDepto = deptoMap.get(d) ?? { personal: 0, masa: 0 };
        regDepto.personal++;
        regDepto.masa += f.sueldo_base;
        deptoMap.set(d, regDepto);
    }
    const sueldoPromedioUsd = totalActivos > 0
        ? round2(masaSalarialTotalUsd / totalActivos)
        : (totalPersonal > 0 ? round2(masaSalarialTotalUsd / totalPersonal) : 0);
    const antiguedadPromedioAnos = totalPersonal > 0
        ? round2(sumaMesesAntig / totalPersonal / 12)
        : 0;
    const edadPromedio = cantConEdad > 0
        ? Math.round(sumaEdades / cantConEdad)
        : null;
    const topDepartamentos = Array.from(deptoMap.entries())
        .map(([nombre, stat]) => ({
        nombre,
        personal: stat.personal,
        masaSalarialUsd: round2(stat.masa),
        porcentajePersonal: totalPersonal > 0 ? round2((stat.personal / totalPersonal) * 100) : 0,
    }))
        .sort((a, b) => b.personal - a.personal || b.masaSalarialUsd - a.masaSalarialUsd);
    const resumen = {
        totalPersonal,
        totalActivos,
        totalInactivos,
        masaSalarialTotalUsd: round2(masaSalarialTotalUsd),
        sueldoPromedioUsd,
        antiguedadPromedioAnos,
        edadPromedio,
        conHijos,
        sinHijos,
        totalHijosRegistrados,
        totalHombres,
        totalMujeres,
        totalOtroGenero,
        totalSinGenero,
        topDepartamentos,
        totalDepartamentos: deptoMap.size,
        totalEmpresas: empresasSet.size,
    };
    const mapaGrupos = new Map();
    const resolverClaveYEtiqueta = (f) => {
        switch (agrupacion) {
            case 'departamento':
                return { clave: f.departamento, titulo: f.departamento.toUpperCase() };
            case 'cargo':
                return { clave: f.cargo, titulo: f.cargo.toUpperCase() };
            case 'empresa':
                return { clave: f.empresa, titulo: f.empresa_nombre.toUpperCase(), subtitulo: `Nómina ${f.empresa}` };
            case 'estado':
                return { clave: f.estado_texto, titulo: f.activo ? 'PERSONAL ACTIVO' : 'PERSONAL INACTIVO' };
            case 'genero':
                return { clave: f.genero || 'sin_genero', titulo: f.genero_texto.toUpperCase() };
            case 'hijos':
                return { clave: f.tiene_hijos ? 'con_hijos' : 'sin_hijos', titulo: f.tiene_hijos ? 'CON HIJOS A CARGO' : 'SIN HIJOS A CARGO' };
            case 'antiguedad': {
                const anos = f.antiguedad_anos;
                if (anos < 1)
                    return { clave: 'menos_1', titulo: 'MENOS DE 1 AÑO DE ANTIGÜEDAD' };
                if (anos <= 3)
                    return { clave: '1_a_3', titulo: 'DE 1 A 3 AÑOS DE ANTIGÜEDAD' };
                if (anos <= 5)
                    return { clave: '3_a_5', titulo: 'DE 3 A 5 AÑOS DE ANTIGÜEDAD' };
                return { clave: 'mas_5', titulo: 'MÁS DE 5 AÑOS DE ANTIGÜEDAD' };
            }
            case 'grado_instruccion':
                return { clave: f.grado_instruccion || 'sin_grado', titulo: f.grado_instruccion_texto.toUpperCase() };
            case 'detallado':
            default:
                return { clave: 'general', titulo: 'REGISTROS DETALLADOS' };
        }
    };
    for (const f of filasFiltradas) {
        const { clave, titulo, subtitulo } = resolverClaveYEtiqueta(f);
        const g = mapaGrupos.get(clave) ?? { titulo, subtitulo, filas: [] };
        g.filas.push(f);
        mapaGrupos.set(clave, g);
    }
    const grupos = Array.from(mapaGrupos.entries()).map(([clave, g]) => {
        const filasOrdenadas = ordenarFilasPersonal(g.filas, orden);
        let grupoMasa = 0;
        let grupoActivos = 0;
        let grupoInactivos = 0;
        for (const f of filasOrdenadas) {
            grupoMasa += f.sueldo_base;
            if (f.activo)
                grupoActivos++;
            else
                grupoInactivos++;
        }
        const pctPersonal = totalPersonal > 0 ? round2((filasOrdenadas.length / totalPersonal) * 100) : 0;
        const pctMasa = masaSalarialTotalUsd > 0 ? round2((grupoMasa / masaSalarialTotalUsd) * 100) : 0;
        for (const f of filasOrdenadas) {
            f.total_personas = filasOrdenadas.length;
            f.pct_personal_total = pctPersonal;
            f.pct_masa_salarial = pctMasa;
        }
        return {
            clave,
            titulo: g.titulo,
            subtitulo: g.subtitulo,
            filas: filasOrdenadas,
            totalPersonas: filasOrdenadas.length,
            totalActivos: grupoActivos,
            totalInactivos: grupoInactivos,
            masaSalarialUsd: round2(grupoMasa),
            sueldoPromedioUsd: grupoActivos > 0 ? round2(grupoMasa / grupoActivos) : (filasOrdenadas.length > 0 ? round2(grupoMasa / filasOrdenadas.length) : 0),
            pctPersonalTotal: pctPersonal,
            pctMasaSalarial: pctMasa,
        };
    });
    grupos.sort((a, b) => b.totalPersonas - a.totalPersonas || a.titulo.localeCompare(b.titulo, 'es'));
    const filasPlanasyOrdenadas = grupos.flatMap((g) => g.filas);
    return {
        filasPlanasyOrdenadas,
        grupos,
        resumen,
    };
}
export function obtenerMetricasFichaPersonal(f, columnasSeleccionadas) {
    const metricas = [];
    const cols = new Set(columnasSeleccionadas);
    if (cols.has('sueldo_base')) {
        metricas.push({
            clave: 'sueldo_base',
            etiqueta: 'SUELDO ($)',
            valor: f.sueldo_base > 0 ? f.sueldo_base_formato : 'No asignado',
            sub: f.activo ? 'Vigente mensual' : 'Inactivo',
            colorHex: f.sueldo_base > 0 ? '#22c55e' : '#94a3b8',
            colorRgb: f.sueldo_base > 0 ? [34, 197, 94] : [148, 163, 184],
        });
    }
    const columnasBs = [
        { clave: 'sueldo_bs_20', pct: '20', valor: f.sueldo_bs_20 ?? 0 },
        { clave: 'sueldo_bs_80', pct: '80', valor: f.sueldo_bs_80 ?? 0 },
        { clave: 'sueldo_bs_100', pct: '100', valor: f.sueldo_bs_100 ?? 0 },
    ].filter((c) => cols.has(c.clave));
    if (columnasBs.length) {
        const tasaTxt = f.tasa_bs && f.tasa_bs > 0
            ? `Tasa BCV ${f.tasa_bs_fecha ? `(${f.tasa_bs_fecha}) ` : ''}Bs ${Number(f.tasa_bs).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/$`
            : 'Sin tasa del día disponible';
        metricas.push({
            clave: 'sueldo_bs',
            etiqueta: `SUELDO ${columnasBs.map((c) => `${c.pct}%`).join(' / ')} (BS)`,
            valor: formatearBs(columnasBs[0].valor),
            sub: `${columnasBs.map((c) => `${c.pct}%: ${formatearBs(c.valor)}`).join(' · ')} · ${tasaTxt}`,
            colorHex: '#0ea5e9',
            colorRgb: [14, 165, 233],
        });
    }
    if ((cols.has('variacion_sueldo_usd') || cols.has('variacion_sueldo_pct') || cols.has('sueldo_anterior'))) {
        const delta = f.variacion_sueldo_usd;
        const txtValor = delta != null
            ? (delta >= 0 ? `+$ ${delta.toLocaleString('es-VE')}` : `-$ ${Math.abs(delta).toLocaleString('es-VE')}`)
            : (f.sueldo_anterior != null ? `$ ${f.sueldo_anterior.toLocaleString('es-VE')}` : 'Sin ajuste previo');
        const txtSub = f.variacion_sueldo_pct != null
            ? `${f.variacion_sueldo_pct >= 0 ? '+' : ''}${f.variacion_sueldo_pct.toFixed(1)}% (${f.motivo_ultimo_aumento || 'Ajuste'})`
            : (f.motivo_ultimo_aumento || 'Histórico');
        metricas.push({
            clave: 'variacion_sueldo',
            etiqueta: cols.has('variacion_sueldo_usd') ? 'VARIACIÓN ($)' : 'SUELDO ANT.',
            valor: txtValor,
            sub: txtSub,
            colorHex: delta != null && delta >= 0 ? '#10b981' : (delta != null ? '#ef4444' : '#94a3b8'),
            colorRgb: delta != null && delta >= 0 ? [16, 185, 129] : [148, 163, 184],
        });
    }
    if ((cols.has('cargo_anterior') || cols.has('motivo_cambio_cargo') || cols.has('fecha_cambio_cargo'))) {
        metricas.push({
            clave: 'cargo_anterior',
            etiqueta: 'CARGO PREVIO',
            valor: f.cargo_anterior || 'Sin cargo previo',
            sub: f.fecha_cambio_cargo ? `Rige: ${f.fecha_cambio_cargo}` : (f.motivo_cambio_cargo || 'Histórico'),
            colorHex: '#f97316',
            colorRgb: [249, 115, 22],
        });
    }
    if ((cols.has('antiguedad_texto') || cols.has('fecha_ingreso'))) {
        metricas.push({
            clave: 'antiguedad',
            etiqueta: 'ANTIGÜEDAD',
            valor: f.antiguedad_texto || 'Sin calcular',
            sub: f.fecha_ingreso ? `Ingreso: ${f.fecha_ingreso}` : 'Sin fecha registrada',
            colorHex: '#f59e0b',
            colorRgb: [245, 158, 11],
        });
    }
    if ((cols.has('hijos_texto') || cols.has('cantidad_hijos') || cols.has('nombres_hijos'))) {
        metricas.push({
            clave: 'hijos',
            etiqueta: 'CARGA FAMILIAR',
            valor: f.tiene_hijos ? `${f.cantidad_hijos} hijo(s)` : 'Sin hijos',
            sub: f.carga_familiar_total > f.cantidad_hijos
                ? `${f.carga_familiar_total} dependientes`
                : (f.tiene_hijos ? 'Padre / Madre' : 'Sin dependientes'),
            colorHex: '#a855f7',
            colorRgb: [168, 85, 247],
        });
    }
    if ((cols.has('edad') || cols.has('fecha_nacimiento') || cols.has('genero_texto'))) {
        metricas.push({
            clave: 'edad',
            etiqueta: 'EDAD / GÉNERO',
            valor: f.edad !== null ? `${f.edad} años` : 'Sin registrar',
            sub: `${f.genero_texto} · ${f.estado_civil_texto}`,
            colorHex: f.edad !== null ? '#06b6d4' : '#94a3b8',
            colorRgb: f.edad !== null ? [6, 182, 212] : [148, 163, 184],
        });
    }
    if ((cols.has('telefono') || cols.has('correo'))) {
        metricas.push({
            clave: 'contacto',
            etiqueta: 'CONTACTO',
            valor: f.telefono || 'Sin teléfono',
            sub: f.correo || 'Sin correo registrado',
            colorHex: f.telefono ? '#3b82f6' : '#94a3b8',
            colorRgb: f.telefono ? [59, 130, 246] : [148, 163, 184],
        });
    }
    if ((cols.has('grado_instruccion_texto') || cols.has('titulo_obtenido'))) {
        metricas.push({
            clave: 'instruccion',
            etiqueta: 'INSTRUCCIÓN',
            valor: f.grado_instruccion_texto || 'No especificado',
            sub: f.titulo_obtenido || 'Sin título asentado',
            colorHex: '#8b5cf6',
            colorRgb: [139, 92, 246],
        });
    }
    if (cols.has('rif') || cols.has('nacionalidad')) {
        metricas.push({
            clave: 'rif',
            etiqueta: 'RIF / NACIONALIDAD',
            valor: f.rif || 'Sin RIF',
            sub: f.nacionalidad || 'Sin nacionalidad',
            colorHex: f.rif ? '#0ea5e9' : '#94a3b8',
            colorRgb: f.rif ? [14, 165, 233] : [148, 163, 184],
        });
    }
    if (cols.has('contacto_emergencia') || cols.has('telefono_emergencia') || cols.has('parentesco_emergencia')) {
        const subEmerg = [f.parentesco_emergencia, f.telefono_emergencia].filter(Boolean).join(' · ') || 'Sin teléfono emergencia';
        metricas.push({
            clave: 'emergencia',
            etiqueta: 'EMERGENCIA',
            valor: f.contacto_emergencia || 'Sin contacto',
            sub: subEmerg,
            colorHex: f.contacto_emergencia ? '#f43f5e' : '#94a3b8',
            colorRgb: f.contacto_emergencia ? [244, 63, 94] : [148, 163, 184],
        });
    }
    if (cols.has('grupo_sanguineo') || cols.has('alergias') || cols.has('enfermedades') || cols.has('condicion_salud')) {
        metricas.push({
            clave: 'salud',
            etiqueta: 'SALUD / SANGRE',
            valor: f.grupo_sanguineo ? `Sangre ${f.grupo_sanguineo}` : (f.condicion_salud || 'Sin novedad'),
            sub: f.condicion_salud || 'Sin condiciones registradas',
            colorHex: '#14b8a6',
            colorRgb: [20, 184, 166],
        });
    }
    if (cols.has('datos_pago')) {
        metricas.push({
            clave: 'datos_pago',
            etiqueta: 'DATOS DE PAGO',
            valor: f.datos_pago || 'Sin cuentas registradas',
            sub: 'Método bancario',
            colorHex: f.datos_pago ? '#10b981' : '#94a3b8',
            colorRgb: f.datos_pago ? [16, 185, 129] : [148, 163, 184],
        });
    }
    if (cols.has('binance_nombre') || cols.has('binance_correo') || cols.has('binance_alias') || cols.has('binance_id') || cols.has('binance_trc20')) {
        metricas.push({
            clave: 'binance',
            etiqueta: 'DATOS BINANCE',
            valor: f.binance_correo || f.binance_id || f.binance_alias || f.binance_nombre || 'Sin registro',
            sub: f.binance_trc20 ? `TRC20: ${f.binance_trc20}` : (f.binance_id ? `ID: ${f.binance_id}` : 'Cuenta USDT'),
            colorHex: f.tiene_binance ? '#eab308' : '#94a3b8',
            colorRgb: f.tiene_binance ? [234, 179, 8] : [148, 163, 184],
        });
    }
    if (cols.has('trabajo_anterior')) {
        metricas.push({
            clave: 'trabajo_anterior',
            etiqueta: 'TRABAJO ANTERIOR',
            valor: f.trabajo_anterior || 'Sin experiencia previa',
            sub: 'Referencia laboral',
            colorHex: '#64748b',
            colorRgb: [100, 116, 139],
        });
    }
    if (metricas.length === 0) {
        metricas.push({
            clave: 'estado',
            etiqueta: 'ESTATUS',
            valor: cols.has('estado_texto') ? f.estado_texto : '—',
            sub: cols.has('estado_texto') ? f.empresa_nombre : 'Columna no seleccionada',
            colorHex: f.activo ? '#10b981' : '#ef4444',
            colorRgb: f.activo ? [16, 185, 129] : [239, 68, 68],
        });
    }
    return metricas;
}
export function calcularKpisCabeceraDinamicos(filas, resumen, columnasMarcadas, ambito) {
    const cols = new Set(columnasMarcadas);
    const tarjetas = [];
    if (ambito === 'datos_binance') {
        const conTrc = filas.filter((f) => !!f.binance_trc20).length;
        const conId = filas.filter((f) => !!f.binance_id).length;
        const conCorreo = filas.filter((f) => !!f.binance_correo).length;
        return [
            {
                id: 'total_binance',
                titulo: 'REGISTROS BINANCE',
                valor: `${filas.length} pers.`,
                sub: `${filas.filter((f) => f.tiene_binance).length} con datos cargados`,
                colorHex: '#eab308',
                colorRgb: [234, 179, 8],
            },
            {
                id: 'con_correo',
                titulo: 'CON CORREO',
                valor: `${conCorreo}`,
                sub: 'Correos Binance',
                colorHex: '#0ea5e9',
                colorRgb: [14, 165, 233],
            },
            {
                id: 'con_id',
                titulo: 'CON ID BINANCE',
                valor: `${conId}`,
                sub: 'IDs registrados',
                colorHex: '#22c55e',
                colorRgb: [34, 197, 94],
            },
            {
                id: 'con_trc20',
                titulo: 'CON TRC20',
                valor: `${conTrc}`,
                sub: 'Billeteras TRON',
                colorHex: '#a855f7',
                colorRgb: [168, 85, 247],
            },
        ];
    }
    if (ambito === 'historico_cargos') {
        tarjetas.push({
            id: 'total_cargos',
            titulo: 'CAMBIOS DE CARGO',
            valor: `${filas.length} reg.`,
            sub: `${new Set(filas.map((f) => f.nombre_completo)).size} personas alcanzadas`,
            colorHex: '#ff8a00',
            colorRgb: [255, 138, 0],
        });
    }
    else if (ambito === 'historico_salarial') {
        tarjetas.push({
            id: 'total_sueldos',
            titulo: 'AJUSTES SALARIALES',
            valor: `${filas.length} reg.`,
            sub: `${new Set(filas.map((f) => f.nombre_completo)).size} trabajadores con historial`,
            colorHex: '#ff8a00',
            colorRgb: [255, 138, 0],
        });
    }
    else {
        tarjetas.push({
            id: 'total_personal',
            titulo: 'TOTAL PERSONAL',
            valor: `${resumen.totalPersonal} pers.`,
            sub: cols.has('estado_texto')
                ? `${resumen.totalActivos} activos · ${resumen.totalInactivos} inactivos`
                : 'Plantilla de nómina',
            colorHex: '#ff8a00',
            colorRgb: [255, 138, 0],
        });
    }
    if (cols.has('sueldo_base') || cols.has('sueldo_anterior') || cols.has('variacion_sueldo_usd')) {
        tarjetas.push({
            id: 'masa_salarial',
            titulo: ambito === 'directorio' ? 'MASA SALARIAL ($)' : 'MONTO TOTAL ($)',
            valor: `$ ${resumen.masaSalarialTotalUsd.toLocaleString('es-VE', { minimumFractionDigits: 2 })}`,
            sub: `Promedio: $ ${resumen.sueldoPromedioUsd.toFixed(2)} USD`,
            colorHex: '#22c55e',
            colorRgb: [34, 197, 94],
        });
    }
    if (ambito === 'historico_salarial' && (cols.has('variacion_sueldo_pct') || cols.has('variacion_sueldo_usd'))) {
        const aumentosValidos = filas.filter((f) => f.variacion_sueldo_pct != null && f.variacion_sueldo_pct > 0);
        const promPct = aumentosValidos.length > 0
            ? aumentosValidos.reduce((acc, f) => acc + (f.variacion_sueldo_pct || 0), 0) / aumentosValidos.length
            : 0;
        tarjetas.push({
            id: 'variacion_promedio',
            titulo: 'AUMENTO PROMEDIO',
            valor: `+${promPct.toFixed(1)}%`,
            sub: `${aumentosValidos.length} aumentos con incremento`,
            colorHex: '#10b981',
            colorRgb: [16, 185, 129],
        });
    }
    if (cols.has('antiguedad_texto') || cols.has('fecha_ingreso')) {
        tarjetas.push({
            id: 'antiguedad',
            titulo: 'ANTIGÜEDAD PROMEDIO',
            valor: `${resumen.antiguedadPromedioAnos.toFixed(1)} años`,
            sub: 'Permanencia media',
            colorHex: '#f59e0b',
            colorRgb: [245, 158, 11],
        });
    }
    if (cols.has('hijos_texto') || cols.has('cantidad_hijos') || cols.has('nombres_hijos')) {
        tarjetas.push({
            id: 'carga_familiar',
            titulo: 'CARGA FAMILIAR',
            valor: `${resumen.conHijos} con hijos`,
            sub: `${resumen.totalHijosRegistrados} hijo(s) registrados`,
            colorHex: '#a855f7',
            colorRgb: [168, 85, 247],
        });
    }
    if ((cols.has('edad') || cols.has('fecha_nacimiento')) && tarjetas.length < 4) {
        tarjetas.push({
            id: 'edad',
            titulo: 'EDAD PROMEDIO',
            valor: resumen.edadPromedio !== null ? `${resumen.edadPromedio} años` : 'Sin registrar',
            sub: 'Demografía media',
            colorHex: '#06b6d4',
            colorRgb: [6, 182, 212],
        });
    }
    if (cols.has('departamento') && tarjetas.length < 4) {
        tarjetas.push({
            id: 'departamentos',
            titulo: 'DEPARTAMENTOS',
            valor: `${resumen.totalDepartamentos} áreas`,
            sub: resumen.topDepartamentos[0]?.nombre ? `Mayor: ${resumen.topDepartamentos[0].nombre}` : 'Áreas de trabajo',
            colorHex: '#3b82f6',
            colorRgb: [59, 130, 246],
        });
    }
    if (cols.has('genero_texto') && tarjetas.length < 4) {
        tarjetas.push({
            id: 'genero',
            titulo: 'GÉNERO',
            valor: `${resumen.totalHombres} H · ${resumen.totalMujeres} M`,
            sub: resumen.totalSinGenero > 0 ? `${resumen.totalSinGenero} sin indicar` : '100% clasificado',
            colorHex: '#ec4899',
            colorRgb: [236, 72, 153],
        });
    }
    if (cols.has('empresa') && tarjetas.length < 4) {
        tarjetas.push({
            id: 'empresa',
            titulo: 'NÓMINAS',
            valor: `${resumen.totalEmpresas} empresas`,
            sub: 'Grupo SD-BIZ',
            colorHex: '#6366f1',
            colorRgb: [99, 102, 241],
        });
    }
    if (tarjetas.length < 4 && !cols.has('sueldo_base') && ambito === 'directorio') {
        tarjetas.push({
            id: 'no_sueldo',
            titulo: 'SUELDOS ($)',
            valor: '—',
            sub: 'Columna no seleccionada',
            colorHex: '#64748b',
            colorRgb: [100, 116, 139],
        });
    }
    if (tarjetas.length < 4 && !cols.has('antiguedad_texto') && !cols.has('fecha_ingreso')) {
        tarjetas.push({
            id: 'no_antiguedad',
            titulo: 'ANTIGÜEDAD',
            valor: '—',
            sub: 'Columna no seleccionada',
            colorHex: '#64748b',
            colorRgb: [100, 116, 139],
        });
    }
    if (tarjetas.length < 4 && !cols.has('hijos_texto') && !cols.has('cantidad_hijos')) {
        tarjetas.push({
            id: 'no_familia',
            titulo: 'CARGA FAMILIAR',
            valor: '—',
            sub: 'Columna no seleccionada',
            colorHex: '#64748b',
            colorRgb: [100, 116, 139],
        });
    }
    return tarjetas.slice(0, 4);
}
