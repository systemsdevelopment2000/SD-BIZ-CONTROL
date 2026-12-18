export const MOTIVO_HISTORICO = 'Registro histórico';
export function topeHistorico(filas) {
    let tope = null;
    for (const f of filas) {
        if (f.historico)
            continue;
        const d = String(f.fecha).slice(0, 10);
        if (!tope || d > tope)
            tope = d;
    }
    return tope;
}
export function errorSueldoHistorico(sueldo, fecha, motivo, tope, hoy, fechasUsadas = []) {
    if (sueldo === null || sueldo === undefined || !Number.isFinite(Number(sueldo)))
        return 'Escribe el sueldo que ganaba.';
    if (Number(sueldo) < 0)
        return 'El sueldo no puede ser negativo.';
    const f = String(fecha ?? '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f))
        return 'Indica desde qué fecha regía ese sueldo.';
    if (f > hoy)
        return 'Un sueldo histórico no puede tener fecha futura.';
    if (tope && f >= tope)
        return `Tiene que ser anterior al sueldo vigente (desde ${dmy(tope)}). Para un cambio de hoy en adelante usa «Cambiar sueldo».`;
    if (fechasUsadas.some((u) => String(u).slice(0, 10) === f))
        return `Ya hay un sueldo registrado con fecha ${dmy(f)}.`;
    if (!String(motivo ?? '').trim())
        return 'Indica el motivo.';
    return null;
}
const dmy = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
export function normCedula(v) {
    return String(v ?? '').replace(/\D/g, '').replace(/^0+/, '');
}
export function parseFechaExcel(v) {
    if (v == null || v === '')
        return null;
    if (v instanceof Date && !Number.isNaN(v.getTime())) {
        return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
        if (v >= 1900 && v <= 2200 && Number.isInteger(v))
            return `${v}-01-01`;
        const d = new Date(Math.round((v - 25569) * 86400000));
        if (Number.isNaN(d.getTime()))
            return null;
        return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    }
    const s = String(v).trim();
    let m = s.match(/^(\d{4})$/);
    if (m)
        return `${m[1]}-01-01`;
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m)
        return valida(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
    if (m)
        return valida(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
    m = s.match(/^(\d{1,2})[/.-](\d{4})$/);
    if (m)
        return valida(+m[2], +m[1], 1);
    return null;
}
const pad = (n) => String(n).padStart(2, '0');
function valida(a, m, d) {
    const dt = new Date(Date.UTC(a, m - 1, d));
    if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d)
        return null;
    return `${a}-${pad(m)}-${pad(d)}`;
}
export function parseMontoExcel(v) {
    if (v == null || v === '')
        return null;
    if (typeof v === 'number')
        return Number.isFinite(v) ? v : null;
    let s = String(v).replace(/[^\d,.-]/g, '');
    if (!s)
        return null;
    if (s.includes(',') && s.includes('.')) {
        s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    }
    else if (s.includes(',')) {
        s = s.replace(',', '.');
    }
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}
function col(row, ...nombres) {
    const clave = (k) => k.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
    const buscadas = nombres.map(clave);
    for (const k of Object.keys(row))
        if (buscadas.includes(clave(k)))
            return row[k];
    return undefined;
}
export function analizarFilasHistorico(rows, personas, hoy) {
    const porCedula = new Map(personas.filter((p) => normCedula(p.cedula)).map((p) => [normCedula(p.cedula), p]));
    const vistas = new Set();
    const out = [];
    rows.forEach((row, i) => {
        const cedRaw = col(row, 'cedula', 'ci', 'c.i.', 'cedula de identidad');
        const fechaRaw = col(row, 'fecha', 'desde', 'ano', 'año', 'anio');
        const sueldoRaw = col(row, 'sueldo', 'monto', 'salario', 'sueldo usd', 'sueldo mensual');
        if ([cedRaw, fechaRaw, sueldoRaw].every((v) => v == null || String(v).trim() === ''))
            return;
        const cedula = normCedula(cedRaw);
        const persona = porCedula.get(cedula) ?? null;
        const fecha = parseFechaExcel(fechaRaw);
        const sueldo = parseMontoExcel(sueldoRaw);
        const motivo = String(col(row, 'motivo') ?? '').trim() || MOTIVO_HISTORICO;
        const nota = String(col(row, 'nota', 'observacion', 'observaciones') ?? '').trim();
        let error = null;
        if (!cedula)
            error = 'Falta la cédula.';
        else if (!persona)
            error = `No hay nadie en el personal con la cédula ${cedula}.`;
        else if (!fecha)
            error = 'La fecha no se entiende (usa dd/mm/aaaa o el año).';
        else if (fecha > hoy)
            error = 'La fecha es futura.';
        else if (sueldo == null)
            error = 'Falta el sueldo o no es un número.';
        else if (sueldo < 0)
            error = 'El sueldo no puede ser negativo.';
        else {
            const k = `${persona.id}|${fecha}`;
            if (vistas.has(k))
                error = 'Fecha repetida para la misma persona en el archivo.';
            vistas.add(k);
        }
        out.push({ fila: i + 2, cedula, persona, fecha, sueldo, motivo, nota, error });
    });
    return out;
}
