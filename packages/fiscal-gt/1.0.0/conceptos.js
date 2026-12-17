const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const texto = (v) => (v == null || v === '' ? null : String(v));
const SUJETO_DE_GT = {
    PJD: 'pj_domiciliada', PJND: 'pj_no_domiciliada', PNR: 'pn_residente', PNNR: 'pn_no_residente',
};
const COLUMNA_SUJETO = {
    PJD: 'pjd', PJND: 'pjnd', PNR: 'pnr', PNNR: 'pnnr',
};
export function conceptosDeFilaGt(r) {
    const out = [];
    for (const s of ['PJD', 'PJND', 'PNR', 'PNNR']) {
        const pct = r[COLUMNA_SUJETO[s]];
        if (pct == null)
            continue;
        out.push({
            id: `${r.codigo}:${s}`, tipo: 'islr', codigo: texto(r.codigo), nombre: String(r.concepto ?? ''),
            sujeto: SUJETO_DE_GT[s], porcentaje: n(pct), basePct: n(r.base_pct) || 100,
            aplicaSustraendo: s === 'PNR', baseMinimaUt: s === 'PNR' ? 83.3334 : 0,
            fundamento: texto(r.nota), activo: r.activo !== false, orden: n(r.orden),
        });
    }
    return out;
}
