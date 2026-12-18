import { date, money } from './../../shared/lib/format.js';
export const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const FILTROS_VACIOS = {
    texto: '', personalId: '', tipo: 'todos', estado: 'activos', origen: 'todos',
    departamento: '', desde: '', hasta: '', montoMin: '', montoMax: '',
};
export function filtrosActivos(f) {
    return Object.keys(FILTROS_VACIOS)
        .filter((k) => k !== 'estado' && String(f[k] ?? '').trim() !== String(FILTROS_VACIOS[k]))
        .length + (f.estado !== FILTROS_VACIOS.estado ? 1 : 0);
}
export function normalizarTexto(s) {
    return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
export function nombreCompleto(p) {
    return p ? `${p.nombre} ${p.apellido ?? ''}`.trim() : '—';
}
const numOrNull = (s) => {
    const t = String(s ?? '').trim().replace(',', '.');
    if (!t)
        return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
};
export function filtrarAnticipos(lista, f, personas) {
    const q = normalizarTexto(f.texto);
    const min = numOrNull(f.montoMin);
    const max = numOrNull(f.montoMax);
    return lista.filter((a) => {
        const p = personas.get(a.personal_id);
        if (!p)
            return false;
        if (f.personalId && a.personal_id !== f.personalId)
            return false;
        if (f.tipo !== 'todos' && a.tipo !== f.tipo)
            return false;
        if (f.estado === 'activos' && a.estado !== 'activo')
            return false;
        if (f.estado === 'saldados' && a.estado !== 'saldado')
            return false;
        if (f.origen === 'historico' && !a.historico)
            return false;
        if (f.origen === 'sistema' && a.historico)
            return false;
        if (f.departamento && (p.departamento ?? '') !== f.departamento)
            return false;
        const fecha = String(a.fecha ?? a.created_at ?? '').slice(0, 10);
        if (f.desde && fecha < f.desde)
            return false;
        if (f.hasta && fecha > f.hasta)
            return false;
        const total = Number(a.monto_total) || 0;
        if (min != null && total < min)
            return false;
        if (max != null && total > max)
            return false;
        if (q) {
            const pajar = normalizarTexto([p.nombre, p.apellido, p.cedula, p.ficha_nro, p.cargo, p.departamento, a.motivo].join(' '));
            if (!pajar.includes(q))
                return false;
        }
        return true;
    });
}
export const pagadoDe = (a) => r2((Number(a.monto_total) || 0) - (Number(a.saldo) || 0));
export const pendiente = (a) => (Number(a.saldo) || 0) > 0;
export function resumenAnticipos(lista) {
    let totalPrestado = 0, totalPagado = 0, totalPendiente = 0, pendientes = 0;
    const personas = new Set();
    for (const a of lista) {
        totalPrestado += Number(a.monto_total) || 0;
        totalPagado += pagadoDe(a);
        if (pendiente(a)) {
            totalPendiente += Number(a.saldo) || 0;
            pendientes++;
            personas.add(a.personal_id);
        }
    }
    return {
        totalPrestado: r2(totalPrestado), totalPagado: r2(totalPagado), totalPendiente: r2(totalPendiente),
        pendientes, trabajadoresConPendiente: personas.size,
    };
}
export function agruparPorTrabajador(lista, personas) {
    const grupos = new Map();
    for (const a of lista) {
        const persona = personas.get(a.personal_id);
        if (!persona)
            continue;
        let g = grupos.get(a.personal_id);
        if (!g) {
            g = { persona, anticipos: [], totalPrestado: 0, totalPagado: 0, saldo: 0, pendientes: 0 };
            grupos.set(a.personal_id, g);
        }
        g.anticipos.push(a);
        g.totalPrestado = r2(g.totalPrestado + (Number(a.monto_total) || 0));
        g.totalPagado = r2(g.totalPagado + pagadoDe(a));
        g.saldo = r2(g.saldo + (Number(a.saldo) || 0));
        if (pendiente(a))
            g.pendientes++;
    }
    return [...grupos.values()]
        .map((g) => ({ ...g, anticipos: [...g.anticipos].sort((x, y) => String(y.fecha).localeCompare(String(x.fecha))) }))
        .sort((x, y) => y.saldo - x.saldo || nombreCompleto(x.persona).localeCompare(nombreCompleto(y.persona)));
}
export function trabajadoresConPendiente(lista, personas) {
    return agruparPorTrabajador(lista.filter(pendiente), personas);
}
export function buscarTrabajadores(grupos, texto) {
    const q = normalizarTexto(texto);
    if (!q)
        return grupos;
    return grupos.filter((g) => {
        const p = g.persona;
        return normalizarTexto([p.nombre, p.apellido, p.cedula, p.ficha_nro, p.cargo, p.departamento].join(' ')).includes(q);
    });
}
const HOY = () => new Date().toISOString().slice(0, 10);
export const ALTA_VACIA = {
    personal_id: '', tipo: 'prestamo', fecha: HOY(), monto_total: null, cuota_sugerida: null, motivo: '',
    historico: false, abonado: null, fecha_abono: HOY(),
};
const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
export function errorAlta(a) {
    if (!a.personal_id)
        return 'Elige el trabajador.';
    if (!esFecha(a.fecha))
        return 'Indica la fecha del préstamo.';
    if (a.monto_total == null || !(a.monto_total > 0))
        return 'Indica el monto.';
    if (a.cuota_sugerida != null && a.cuota_sugerida < 0)
        return 'La cuota no puede ser negativa.';
    if (a.cuota_sugerida != null && a.cuota_sugerida > a.monto_total)
        return 'La cuota no puede superar el monto del préstamo.';
    if (a.historico) {
        if (a.abonado != null && a.abonado < 0)
            return 'Lo abonado no puede ser negativo.';
        if (a.abonado != null && r2(a.abonado) > r2(a.monto_total))
            return 'Lo abonado no puede superar el monto del préstamo.';
        if (a.abonado != null && a.abonado > 0 && !esFecha(a.fecha_abono))
            return 'Indica hasta qué fecha va lo abonado.';
        if (a.abonado != null && a.abonado > 0 && a.fecha_abono < a.fecha)
            return 'Lo abonado no puede ser anterior al préstamo.';
    }
    return null;
}
export function errorAbono(saldo, monto, fecha, fechaPrestamo) {
    if (monto == null || !(monto > 0))
        return 'Indica el monto del abono.';
    if (r2(monto) > r2(saldo))
        return `El abono supera lo que falta por pagar (${r2(saldo).toFixed(2)} $).`;
    if (!esFecha(fecha))
        return 'Indica la fecha del abono.';
    if (fechaPrestamo && fecha < String(fechaPrestamo).slice(0, 10))
        return 'El abono no puede ser anterior al préstamo.';
    return null;
}
export function errorEdicionAbono(montoTotalPrestamo, otrosAbonos, monto, fecha, fechaPrestamo) {
    if (monto == null || !(monto > 0))
        return 'Indica el monto del abono (debe ser mayor que 0).';
    const maxPermitido = Math.max(0, r2(montoTotalPrestamo - otrosAbonos));
    if (r2(monto) > maxPermitido) {
        return `El monto supera el total disponible del préstamo (máximo posible para este abono: ${maxPermitido.toFixed(2)} $).`;
    }
    if (!esFecha(fecha))
        return 'Indica la fecha del abono.';
    if (fechaPrestamo && fecha < String(fechaPrestamo).slice(0, 10)) {
        return 'El abono no puede ser anterior a la fecha del préstamo.';
    }
    return null;
}
export const ETIQUETA_TIPO = { anticipo: 'Anticipo', prestamo: 'Préstamo' };
export const ETIQUETA_ORIGEN = {
    nomina: 'Nómina', manual: 'Abono manual', historico: 'Histórico',
};
export function ordenarPagos(pagos) {
    return [...pagos].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || String(a.created_at).localeCompare(String(b.created_at)));
}
export function normalizarFechaIso(f) {
    const s = f.trim();
    if (/^\d{4}[-/]\d{2}[-/]\d{2}$/.test(s))
        return s.replace(/\//g, '-');
    const m = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
    if (m)
        return `${m[3]}-${m[2]}-${m[1]}`;
    return s;
}
export function parsearMontoTexto(s) {
    if (!s)
        return 0;
    const limpio = s.replace(/[$USDT\s]/gi, '').trim();
    if (limpio.includes(',') && limpio.includes('.')) {
        if (limpio.indexOf('.') < limpio.indexOf(',')) {
            return Number(limpio.replace(/\./g, '').replace(',', '.')) || 0;
        }
        else {
            return Number(limpio.replace(/,/g, '')) || 0;
        }
    }
    if (limpio.includes(',')) {
        return Number(limpio.replace(',', '.')) || 0;
    }
    return Number(limpio) || 0;
}
export function extraerEntregasPrestamo(anticipo) {
    const texto = (anticipo.motivo ?? '').trim();
    if (!texto) {
        return [{
                fecha: String(anticipo.fecha ?? '').slice(0, 10),
                monto: Number(anticipo.monto_total) || 0,
                motivo: null,
            }];
    }
    const patron = /\[(?:Entrega\s+)?(\d{2}[-/]\d{2}[-/]\d{4}|\d{4}[-/]\d{2}[-/]\d{2})(?:\s*·\s*\$?\s*([\d.,]+))?\](?::\s*|\s*-\s*)([^\n\r]*)/gi;
    const entregas = [];
    let match;
    while ((match = patron.exec(texto)) !== null) {
        const rawFecha = match[1];
        const rawMonto = match[2];
        const rawMotivo = match[3]?.trim() || null;
        const fecha = normalizarFechaIso(rawFecha);
        const monto = rawMonto ? parsearMontoTexto(rawMonto) : 0;
        entregas.push({ fecha, monto: r2(monto), motivo: rawMotivo });
    }
    if (!entregas.length) {
        return [{
                fecha: String(anticipo.fecha ?? '').slice(0, 10),
                monto: Number(anticipo.monto_total) || 0,
                motivo: anticipo.motivo ?? null,
            }];
    }
    entregas.sort((a, b) => a.fecha.localeCompare(b.fecha));
    const totalCalculado = entregas.reduce((acc, e) => acc + e.monto, 0);
    if (totalCalculado <= 0 && anticipo.monto_total) {
        entregas[0].monto = Number(anticipo.monto_total) || 0;
    }
    return entregas;
}
export function agregarEntregaAMotivo(motivoActual, fechaBase, montoBase, nuevaEntrega) {
    const actual = (motivoActual ?? '').trim();
    const lineaNueva = `[Entrega ${date(nuevaEntrega.fecha)} · ${money(nuevaEntrega.monto)}]: ${nuevaEntrega.motivo?.trim() || 'Préstamo adicional'}`;
    if (/\[(?:Entrega\s+)?(?:\d{2}[-/]\d{2}[-/]\d{4}|\d{4}[-/]\d{2}[-/]\d{2})/i.test(actual)) {
        return `${actual}\n${lineaNueva}`;
    }
    const lineaInicial = `[Entrega ${date(fechaBase)} · ${money(montoBase)}]: ${actual || 'Préstamo inicial'}`;
    return `${lineaInicial}\n${lineaNueva}`;
}
export function detectarPrestamosMultiples(lista, personas) {
    const activos = lista.filter((a) => a.estado === 'activo' && Number(a.saldo) > 0);
    const grupos = new Map();
    for (const a of activos) {
        const clave = `${a.personal_id}__${a.tipo}`;
        const arr = grupos.get(clave) ?? [];
        arr.push(a);
        grupos.set(clave, arr);
    }
    const resultado = [];
    for (const [clave, items] of grupos.entries()) {
        if (items.length > 1) {
            const [personalId, tipo] = clave.split('__');
            const persona = personas.get(personalId);
            const total = r2(items.reduce((acc, a) => acc + (Number(a.monto_total) || 0), 0));
            const saldo = r2(items.reduce((acc, a) => acc + (Number(a.saldo) || 0), 0));
            resultado.push({
                personalId,
                tipo,
                nombre: nombreCompleto(persona),
                cantidad: items.length,
                total,
                saldo,
                ids: items.map((a) => a.id),
            });
        }
    }
    return resultado;
}
export function unificarAnticipos(lista) {
    const grupos = new Map();
    for (const a of lista) {
        const clave = `${a.personal_id}__${a.tipo}`;
        const arr = grupos.get(clave) ?? [];
        arr.push(a);
        grupos.set(clave, arr);
    }
    const resultado = [];
    for (const [, items] of grupos.entries()) {
        if (items.length === 1) {
            const a = items[0];
            const rawEntregas = extraerEntregasPrestamo(a);
            const entregas = rawEntregas.map((e, idx) => ({
                numero: idx + 1,
                fecha: e.fecha,
                monto: e.monto,
                motivo: e.motivo,
            }));
            const fechaInicial = entregas[0]?.fecha || String(a.fecha ?? '').slice(0, 10);
            const fechaReciente = entregas[entregas.length - 1]?.fecha || String(a.fecha ?? '').slice(0, 10);
            const todasLasFechas = [...new Set(entregas.map((e) => e.fecha))].sort();
            resultado.push({
                ...a,
                ids: [a.id],
                fecha: fechaReciente,
                fechaInicial,
                todasLasFechas,
                pagado: pagadoDe(a),
                entregas,
            });
            continue;
        }
        const ordenados = [...items].sort((x, y) => String(x.fecha).localeCompare(String(y.fecha)) || String(x.created_at).localeCompare(String(y.created_at)));
        const entregas = [];
        let montoTotal = 0;
        let saldoTotal = 0;
        let cuotaTotal = 0;
        let tieneCuota = false;
        const ids = [];
        for (const item of ordenados) {
            ids.push(item.id);
            const rawEntregas = extraerEntregasPrestamo(item);
            for (const e of rawEntregas) {
                entregas.push({
                    numero: entregas.length + 1,
                    fecha: e.fecha,
                    monto: e.monto,
                    motivo: e.motivo,
                });
            }
            montoTotal = r2(montoTotal + (Number(item.monto_total) || 0));
            saldoTotal = r2(saldoTotal + (Number(item.saldo) || 0));
            if (item.cuota_sugerida != null && Number(item.cuota_sugerida) > 0) {
                cuotaTotal = r2(cuotaTotal + Number(item.cuota_sugerida));
                tieneCuota = true;
            }
        }
        const fechaInicial = entregas[0]?.fecha || ordenados[0].fecha;
        const fechaReciente = entregas[entregas.length - 1]?.fecha || ordenados[ordenados.length - 1].fecha;
        const todasLasFechas = [...new Set(entregas.map((e) => e.fecha))].sort();
        const pagadoTotal = Math.max(0, r2(montoTotal - saldoTotal));
        const lineasMotivo = entregas.map((e) => {
            const desc = e.motivo ? ` · ${e.motivo}` : '';
            return `Préstamo ${e.numero}: ${money(e.monto)} (Día ${date(e.fecha)})${desc}`;
        });
        const principal = ordenados[ordenados.length - 1];
        resultado.push({
            id: principal.id,
            ids,
            personal_id: principal.personal_id,
            tipo: principal.tipo,
            fecha: fechaReciente,
            fechaInicial,
            todasLasFechas,
            monto_total: montoTotal,
            saldo: saldoTotal,
            pagado: pagadoTotal,
            cuota_sugerida: tieneCuota ? cuotaTotal : principal.cuota_sugerida,
            estado: saldoTotal <= 0 ? 'saldado' : 'activo',
            motivo: lineasMotivo.join('\n'),
            historico: ordenados.some((x) => x.historico),
            creado_por: principal.creado_por,
            actor_name: principal.actor_name,
            created_at: principal.created_at,
            entregas,
        });
    }
    return resultado.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}
