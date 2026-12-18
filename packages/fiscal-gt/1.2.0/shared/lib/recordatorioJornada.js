export const DESTINATARIOS_DEFECTO_JORNADA = {
    retenciones: { departamentos: ['ARCHIVO E IMPUESTOS'], incluirAdmins: true },
    administracion: { departamentos: ['ARCHIVO E IMPUESTOS'], incluirAdmins: true },
    acopio: { departamentos: ['LABORATORIO'], incluirAdmins: true },
};
export function normalizarTextoDepto(s) {
    return (s ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ');
}
export function puedeConfigurarRecordatorioJornada({ isAdmin, departamento, }) {
    if (isAdmin)
        return true;
    const depNorm = normalizarTextoDepto(departamento);
    return depNorm === 'sistemas' || depNorm === 'departamento de sistemas';
}
function clonarDefectoModulo(m) {
    return {
        departamentos: [...DESTINATARIOS_DEFECTO_JORNADA[m].departamentos],
        incluirAdmins: DESTINATARIOS_DEFECTO_JORNADA[m].incluirAdmins,
    };
}
export function normalizarDestinatariosMapa(raw) {
    const base = {
        retenciones: clonarDefectoModulo('retenciones'),
        administracion: clonarDefectoModulo('administracion'),
        acopio: clonarDefectoModulo('acopio'),
    };
    if (!raw || typeof raw !== 'object')
        return base;
    const obj = raw;
    for (const mod of ['retenciones', 'administracion', 'acopio']) {
        const val = obj[mod];
        if (!val || typeof val !== 'object')
            continue;
        const item = val;
        const deptos = Array.isArray(item.departamentos)
            ? item.departamentos
                .filter((d) => typeof d === 'string' && d.trim().length > 0)
                .map((d) => d.trim())
            : base[mod].departamentos;
        base[mod] = {
            departamentos: Array.from(new Set(deptos)),
            incluirAdmins: typeof item.incluirAdmins === 'boolean' ? item.incluirAdmins : true,
        };
    }
    return base;
}
export function reemplazarDepartamentoEnMapa(mapa, oldNombre, newNombre) {
    const oldNorm = normalizarTextoDepto(oldNombre);
    const newClean = newNombre.trim();
    if (!oldNorm || !newClean)
        return { mapa, cambio: false };
    let cambio = false;
    const out = { ...mapa };
    for (const mod of ['retenciones', 'administracion', 'acopio']) {
        const lista = mapa[mod].departamentos;
        const nuevaLista = [];
        let modCambio = false;
        for (const d of lista) {
            if (normalizarTextoDepto(d) === oldNorm) {
                if (!nuevaLista.some((x) => normalizarTextoDepto(x) === normalizarTextoDepto(newClean))) {
                    nuevaLista.push(newClean);
                }
                modCambio = true;
            }
            else {
                nuevaLista.push(d);
            }
        }
        if (modCambio) {
            cambio = true;
            out[mod] = { ...mapa[mod], departamentos: nuevaLista };
        }
    }
    return { mapa: out, cambio };
}
export function esDestinatarioReporteJornada({ modulo = 'retenciones', tieneEscritura, isAdmin, departamento, destinatarios = DESTINATARIOS_DEFECTO_JORNADA, }) {
    if (!tieneEscritura)
        return false;
    const regla = destinatarios[modulo] ?? DESTINATARIOS_DEFECTO_JORNADA[modulo];
    if (regla.incluirAdmins && isAdmin)
        return true;
    const depNorm = normalizarTextoDepto(departamento);
    if (!depNorm)
        return false;
    return regla.departamentos.some((d) => normalizarTextoDepto(d) === depNorm);
}
export const CONFIG_DEFECTO_JORNADA = {
    hora1: '16:00',
    hora2: '16:30',
    incluirDomingo: false,
};
export const ESTADO_VACIO_DIA = {
    hito1Notificado: false,
    hito2Notificado: false,
    enviado: false,
    pospuestoHito: null,
};
const KEY_CONFIG = (m) => `gt.reporte_diario.config.${m}`;
const KEY_DIA = (m, fechaVe) => `gt.reporte_diario.dia.${m}.${fechaVe}`;
export const EVENTO_RECORDATORIO_JORNADA = 'gt:recordatorio-jornada';
function notificarCambioRecordatorio(modulo) {
    if (typeof window === 'undefined')
        return;
    try {
        window.dispatchEvent(new CustomEvent(EVENTO_RECORDATORIO_JORNADA, { detail: { modulo } }));
    }
    catch { }
}
export function fechaEnCaracas(valor = new Date()) {
    const d = typeof valor === 'string' ? new Date(valor) : valor;
    if (Number.isNaN(d.getTime()))
        return '';
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Caracas',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(d);
}
export function formatoFechaCorta(isoDate) {
    const [y, m, d] = isoDate.slice(0, 10).split('-');
    return y && m && d ? `${d}/${m}/${y}` : isoDate;
}
export function instanteEnCaracas(ahora = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Caracas',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        weekday: 'short',
    }).formatToParts(ahora);
    const map = new Map(parts.map((p) => [p.type, p.value]));
    const year = map.get('year') ?? '2026';
    const month = map.get('month') ?? '01';
    const day = map.get('day') ?? '01';
    let hour = Number(map.get('hour') ?? '0');
    if (hour === 24)
        hour = 0;
    const minute = Number(map.get('minute') ?? '0');
    const wd = (map.get('weekday') ?? 'Mon').toLowerCase();
    const dias = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    return {
        fechaVe: `${year}-${month}-${day}`,
        hora: hour,
        minuto: minute,
        minutosActuales: hour * 60 + minute,
        diaSemana: dias[wd] ?? 1,
    };
}
export function parseHoraAMinutos(hhmm, fallbackMinutos) {
    const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm ?? '').trim());
    if (!m)
        return fallbackMinutos;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) {
        return fallbackMinutos;
    }
    return h * 60 + min;
}
export function evaluarRecordatorioJornada(ahora, config, estadoDia) {
    const inst = instanteEnCaracas(ahora);
    const esDiaHabil = config.incluirDomingo ? true : inst.diaSemana >= 1 && inst.diaSemana <= 6;
    const m1 = parseHoraAMinutos(config.hora1, 16 * 60);
    const m2Raw = parseHoraAMinutos(config.hora2, 16 * 60 + 30);
    const m2 = Math.max(m1, m2Raw);
    let hitoAlcanzado = 0;
    if (esDiaHabil) {
        if (inst.minutosActuales >= m2)
            hitoAlcanzado = 2;
        else if (inst.minutosActuales >= m1)
            hitoAlcanzado = 1;
    }
    const avisoActivo = esDiaHabil && hitoAlcanzado > 0 && !estadoDia.enviado;
    const pospuestoEsteHito = estadoDia.pospuestoHito != null && estadoDia.pospuestoHito >= hitoAlcanzado;
    const mostrarBanner = avisoActivo && !pospuestoEsteHito;
    let hitoANotificar = null;
    if (avisoActivo) {
        if (hitoAlcanzado === 2 && !estadoDia.hito2Notificado)
            hitoANotificar = 2;
        else if (hitoAlcanzado >= 1 && !estadoDia.hito1Notificado)
            hitoANotificar = 1;
    }
    return {
        fechaVe: inst.fechaVe,
        diaSemana: inst.diaSemana,
        minutosActuales: inst.minutosActuales,
        esDiaHabil,
        hitoAlcanzado,
        avisoActivo,
        mostrarBanner,
        hitoANotificar,
    };
}
export function leerConfigRecordatorio(modulo) {
    if (typeof window === 'undefined')
        return { ...CONFIG_DEFECTO_JORNADA };
    try {
        const raw = localStorage.getItem(KEY_CONFIG(modulo));
        if (!raw)
            return { ...CONFIG_DEFECTO_JORNADA };
        const parsed = JSON.parse(raw);
        return {
            hora1: typeof parsed.hora1 === 'string' && parsed.hora1 ? parsed.hora1 : CONFIG_DEFECTO_JORNADA.hora1,
            hora2: typeof parsed.hora2 === 'string' && parsed.hora2 ? parsed.hora2 : CONFIG_DEFECTO_JORNADA.hora2,
            incluirDomingo: Boolean(parsed.incluirDomingo),
        };
    }
    catch {
        return { ...CONFIG_DEFECTO_JORNADA };
    }
}
export function guardarConfigRecordatorio(modulo, cfg) {
    if (typeof window === 'undefined')
        return;
    try {
        localStorage.setItem(KEY_CONFIG(modulo), JSON.stringify(cfg));
        notificarCambioRecordatorio(modulo);
    }
    catch { }
}
export function leerEstadoDia(modulo, fechaVe) {
    if (typeof window === 'undefined')
        return { ...ESTADO_VACIO_DIA };
    try {
        const raw = localStorage.getItem(KEY_DIA(modulo, fechaVe));
        if (!raw)
            return { ...ESTADO_VACIO_DIA };
        const parsed = JSON.parse(raw);
        return {
            hito1Notificado: Boolean(parsed.hito1Notificado),
            hito2Notificado: Boolean(parsed.hito2Notificado),
            enviado: Boolean(parsed.enviado),
            pospuestoHito: parsed.pospuestoHito === 1 || parsed.pospuestoHito === 2 ? parsed.pospuestoHito : null,
        };
    }
    catch {
        return { ...ESTADO_VACIO_DIA };
    }
}
export function guardarEstadoDia(modulo, fechaVe, estado) {
    if (typeof window === 'undefined')
        return;
    try {
        localStorage.setItem(KEY_DIA(modulo, fechaVe), JSON.stringify(estado));
        notificarCambioRecordatorio(modulo);
    }
    catch { }
}
export function limpiarEstadoDia(modulo, fechaVe) {
    if (typeof window === 'undefined')
        return;
    try {
        localStorage.removeItem(KEY_DIA(modulo, fechaVe));
        notificarCambioRecordatorio(modulo);
    }
    catch { }
}
export function formatearHora12(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm ?? '').trim());
    if (!m)
        return hhmm;
    const h = Number(m[1]);
    const min = m[2];
    const sufijo = h >= 12 ? 'p. m.' : 'a. m.';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${min} ${sufijo}`;
}
