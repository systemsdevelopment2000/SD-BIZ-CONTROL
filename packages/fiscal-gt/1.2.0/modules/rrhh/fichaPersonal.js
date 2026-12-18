export const GENEROS = [
    { valor: 'M', label: 'Masculino' },
    { valor: 'F', label: 'Femenino' },
    { valor: 'O', label: 'Otro' },
];
export const ESTADOS_CIVILES = [
    { valor: 'soltero', label: 'Soltero/a' },
    { valor: 'casado', label: 'Casado/a' },
    { valor: 'concubinato', label: 'Concubinato' },
    { valor: 'divorciado', label: 'Divorciado/a' },
    { valor: 'viudo', label: 'Viudo/a' },
];
export const PARENTESCOS = [
    { valor: 'hijo', label: 'Hijo/a' },
    { valor: 'conyuge', label: 'Cónyuge' },
    { valor: 'padre', label: 'Padre' },
    { valor: 'madre', label: 'Madre' },
    { valor: 'hermano', label: 'Hermano/a' },
    { valor: 'otro', label: 'Otro' },
];
export const GRUPOS_SANGUINEOS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const label = (lista, v) => {
    const x = lista.find((i) => i.valor === v);
    return x ? x.label : '—';
};
export const labelGenero = (v) => label(GENEROS, v);
export const labelEstadoCivil = (v) => label(ESTADOS_CIVILES, v);
export const labelParentesco = (v) => label(PARENTESCOS, v);
export const labelEmpresa = (v) => `Nómina ${v || 'SD'}`;
function partes(f) {
    const s = String(f ?? '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s))
        return null;
    const [a, m, d] = s.split('-').map(Number);
    if (!a || !m || !d)
        return null;
    return [a, m, d];
}
const hoyISO = () => new Date().toISOString().slice(0, 10);
function mesesEntre(desde, hasta) {
    const a = partes(desde);
    const b = partes(hasta);
    if (!a || !b)
        return null;
    let meses = (b[0] - a[0]) * 12 + (b[1] - a[1]);
    if (b[2] < a[2])
        meses -= 1;
    return meses;
}
export function edad(fechaNacimiento, hasta) {
    const m = mesesEntre(String(fechaNacimiento ?? ''), hasta ?? hoyISO());
    if (m === null || m < 0)
        return null;
    return Math.floor(m / 12);
}
export function antiguedad(fechaIngreso, hasta) {
    const m = mesesEntre(String(fechaIngreso ?? ''), hasta ?? hoyISO());
    if (m === null || m < 0)
        return null;
    const anios = Math.floor(m / 12);
    const meses = m % 12;
    const p = (n, sing, plur) => `${n} ${n === 1 ? sing : plur}`;
    const texto = anios === 0
        ? p(meses, 'mes', 'meses')
        : meses === 0
            ? p(anios, 'año', 'años')
            : `${p(anios, 'año', 'años')} y ${p(meses, 'mes', 'meses')}`;
    return { anios, meses, texto };
}
export function esCumpleanosHoy(fechaNacimiento, fechaReferencia) {
    const nac = partes(fechaNacimiento);
    if (!nac)
        return false;
    const ref = partes(fechaReferencia) ?? partes(hoyISO());
    if (!ref)
        return false;
    return nac[1] === ref[1] && nac[2] === ref[2];
}
export function cumpleanerosHoy(personal, fechaReferencia) {
    return personal.filter((p) => (p.activo !== false) && esCumpleanosHoy(p.fecha_nacimiento, fechaReferencia));
}
export const hijosDe = (fam) => (fam ?? []).filter((f) => f.parentesco === 'hijo');
export const esPadre = (fam) => hijosDe(fam).length > 0;
export function resumenPersonal(lista, familiares) {
    const r = {
        total: lista.length, activos: 0, inactivos: 0,
        hombres: 0, mujeres: 0, otroGenero: 0, sinGenero: 0,
        conHijos: 0, solteros: 0,
    };
    for (const p of lista) {
        if (p.activo)
            r.activos += 1;
        else
            r.inactivos += 1;
        if (p.genero === 'M')
            r.hombres += 1;
        else if (p.genero === 'F')
            r.mujeres += 1;
        else if (p.genero === 'O')
            r.otroGenero += 1;
        else
            r.sinGenero += 1;
        if (p.estado_civil === 'soltero')
            r.solteros += 1;
        if (esPadre(familiares?.get(p.id)))
            r.conHijos += 1;
    }
    return r;
}
export const FILTROS_VACIOS = {
    texto: '', departamento: '', cargo: '', estado: 'todos', genero: '', estadoCivil: '',
    conHijos: 'todos', conFoto: 'todos', edadMin: null, edadMax: null,
};
const norm = (v) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const cumpleTri = (f, valor) => !f || f === 'todos' ? true : f === 'si' ? valor : !valor;
export function hayFiltros(f) {
    return !!(f.texto?.trim() || f.departamento || f.cargo || f.genero || f.estadoCivil
        || (f.estado && f.estado !== 'todos')
        || (f.conHijos && f.conHijos !== 'todos')
        || (f.conFoto && f.conFoto !== 'todos')
        || f.edadMin != null || f.edadMax != null);
}
export function filtrarPersonal(lista, f, familiares, hoy) {
    const q = norm(f.texto).trim();
    return lista.filter((p) => {
        if (f.estado === 'activos' && !p.activo)
            return false;
        if (f.estado === 'inactivos' && p.activo)
            return false;
        if (f.departamento && (p.departamento ?? '') !== f.departamento)
            return false;
        if (f.cargo && (p.cargo ?? '') !== f.cargo)
            return false;
        if (f.genero && (p.genero ?? '') !== f.genero)
            return false;
        if (f.estadoCivil && (p.estado_civil ?? '') !== f.estadoCivil)
            return false;
        if (!cumpleTri(f.conHijos, esPadre(familiares?.get(p.id))))
            return false;
        if (!cumpleTri(f.conFoto, !!p.foto_path))
            return false;
        if (f.edadMin != null || f.edadMax != null) {
            const e = edad(p.fecha_nacimiento, hoy);
            if (e === null)
                return false;
            if (f.edadMin != null && e < f.edadMin)
                return false;
            if (f.edadMax != null && e > f.edadMax)
                return false;
        }
        if (q) {
            const heno = norm([
                p.nombre, p.apellido, p.cedula, p.rif, p.cargo, p.departamento,
                p.telefono, p.direccion, p.ficha_nro,
            ].filter(Boolean).join(' '));
            if (!heno.includes(q))
                return false;
        }
        return true;
    });
}
export const CRITERIOS_GRUPO = [
    { valor: 'ninguno', label: 'Sin agrupar' },
    { valor: 'departamento', label: 'Por departamento' },
    { valor: 'cargo', label: 'Por cargo' },
    { valor: 'genero', label: 'Por género' },
    { valor: 'estado_civil', label: 'Por estado civil' },
    { valor: 'paternidad', label: 'Por padres / sin hijos' },
];
export function agruparPersonal(lista, criterio, familiares) {
    if (criterio === 'ninguno')
        return [{ clave: 'todos', titulo: '', gente: lista }];
    const titulo = (p) => {
        switch (criterio) {
            case 'departamento': return p.departamento?.trim() || 'Sin departamento';
            case 'cargo': return p.cargo?.trim() || 'Sin cargo';
            case 'genero': return p.genero ? labelGenero(p.genero) : 'Sin género cargado';
            case 'estado_civil': return p.estado_civil ? labelEstadoCivil(p.estado_civil) : 'Sin estado civil';
            case 'paternidad': return esPadre(familiares?.get(p.id)) ? 'Con hijos' : 'Sin hijos';
            default: return '';
        }
    };
    const mapa = new Map();
    for (const p of lista) {
        const t = titulo(p);
        const g = mapa.get(t);
        if (g)
            g.push(p);
        else
            mapa.set(t, [p]);
    }
    const sinDato = (t) => /^sin /i.test(t);
    return [...mapa.entries()]
        .map(([t, gente]) => ({ clave: t, titulo: t, gente }))
        .sort((a, b) => {
        if (sinDato(a.titulo) !== sinDato(b.titulo))
            return sinDato(a.titulo) ? 1 : -1;
        return a.titulo.localeCompare(b.titulo, 'es-VE');
    });
}
export function opcionesDe(lista, campo) {
    const s = new Set();
    for (const p of lista) {
        const v = (p[campo] ?? '').trim();
        if (v)
            s.add(v);
    }
    return [...s].sort((a, b) => a.localeCompare(b, 'es-VE'));
}
