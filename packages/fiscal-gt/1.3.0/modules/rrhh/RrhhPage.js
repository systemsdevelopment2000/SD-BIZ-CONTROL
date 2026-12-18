import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { contarPersonalPorEmpresa } from './empresas.repository.js';
import { identidadEmpresa } from '#fiscal-producto';
import { cargarEmpresasRrhh, useEmpresasRrhh } from './../../shared/lib/empresasRrhh.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { EmpresasModal } from './EmpresasModal.js';
import { useRealtime } from '#fiscal-producto';
import { useSession } from '#fiscal-producto';
import { usePermissions } from '#fiscal-producto';
import { listPersonal } from './personal.repository.js';
import { CumpleaneroAlerta } from './CumpleaneroAlerta.js';
import { PersonalTab } from './PersonalTab.js';
import { AnticiposTab } from './AnticiposTab.js';
import { NominaTab } from './NominaTab.js';
import { VacacionesTab } from './VacacionesTab.js';
import { DescansosTab } from './DescansosTab.js';
import { AdministrativoTab } from './AdministrativoTab.js';
import { MinutasTab } from './MinutasTab.js';
import { CatalogosOficialesPanel } from './CatalogosOficialesPanel.js';
import { OrganigramaTab } from './OrganigramaTab.js';
const TABS = [
    { key: 'personal', label: 'Personal', icon: '👥' },
    { key: 'anticipos', label: 'Anticipos / Préstamos', icon: '💵' },
    { key: 'nomina', label: 'Nómina', icon: '📋' },
    { key: 'vacaciones', label: 'Vacaciones', icon: '🏖' },
    { key: 'descansos', label: 'Descansos', icon: '🏠' },
    { key: 'administrativo', label: 'Administrativo', icon: '🗂' },
    { key: 'minutas', label: 'Minutas', icon: '📝' },
    { key: 'organigrama', label: 'Organigrama', icon: '🏛' },
    { key: 'catalogos', label: 'Catálogos', icon: '📚' },
];
const CLAVE_EMPRESA = 'sd.rrhh.empresa';
function empresaGuardada() {
    try {
        return localStorage.getItem(CLAVE_EMPRESA) || 'SD';
    }
    catch {
        return 'SD';
    }
}
export function RrhhPage() {
    const { user } = useSession();
    const { can, appUser } = usePermissions();
    const canWrite = can('rrhh', 'escritura');
    const actor = user?.email ?? 'sistema';
    const actorName = appUser?.nombre ?? null;
    const [vista, setVista] = useState('personal');
    const [empresa, setEmpresa] = useState(empresaGuardada);
    useEffect(() => {
        try {
            localStorage.setItem(CLAVE_EMPRESA, empresa);
        }
        catch { }
    }, [empresa]);
    const [conteo, setConteo] = useState(null);
    const cargarConteo = useCallback(() => {
        contarPersonalPorEmpresa()
            .then(setConteo)
            .catch(() => setConteo(null));
    }, []);
    useEffect(() => { cargarConteo(); }, [cargarConteo]);
    useRealtime(['personal'], cargarConteo);
    const empresas = useEmpresasRrhh();
    useRealtime(['rrhh_empresas'], () => { void cargarEmpresasRrhh(true).catch(() => undefined); });
    const visibles = empresas.filter((e) => e.activa || e.clave === empresa);
    const emp = identidadEmpresa(empresa);
    const [verEmpresas, setVerEmpresas] = useState(false);
    const [personalActivo, setPersonalActivo] = useState([]);
    const cargarCumpleaneros = useCallback(() => {
        listPersonal(true)
            .then(setPersonalActivo)
            .catch(() => setPersonalActivo([]));
    }, []);
    useEffect(() => { cargarCumpleaneros(); }, [cargarCumpleaneros]);
    useRealtime(['personal'], cargarCumpleaneros);
    return (_jsxs("div", { children: [_jsxs("header", { className: "rrhh-cabecera", children: [_jsxs("div", { className: "rrhh-cabecera-fila", children: [_jsxs("h1", { className: "rrhh-titulo", children: [_jsx("span", { "aria-hidden": "true", children: "\uD83D\uDC65" }), ' RRHH · ', _jsxs("span", { className: "rrhh-titulo-nomina", children: ["N\u00F3mina ", empresa] })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap' }, children: [visibles.length <= 2 ? (_jsx("div", { className: "rrhh-nominas", role: "group", "aria-label": "N\u00F3mina", children: visibles.map((e) => {
                                            const activa = empresa === e.clave;
                                            const cuantos = conteo ? (conteo[e.clave] ?? 0) : null;
                                            return (_jsxs("button", { type: "button", className: `rrhh-nomina-btn${activa ? ' activa' : ''}`, "aria-pressed": activa, title: `Personal y nómina de ${e.nombre}`, onClick: () => setEmpresa(e.clave), children: [_jsx("span", { "aria-hidden": "true", children: e.icono }), _jsxs("span", { children: ["N\u00F3mina ", e.clave] }), cuantos != null && _jsxs("span", { className: "rrhh-nomina-cuenta", children: ["(", cuantos, ")"] })] }, e.clave));
                                        }) })) : (_jsx("div", { className: "rrhh-nominas-lista", children: _jsx(SearchSelect, { id: "rrhh-empresa", value: empresa, onChange: (v) => { if (v)
                                                setEmpresa(v); }, placeholder: "\uD83D\uDD0D Buscar empresa\u2026", options: visibles.map((e) => ({ value: e.clave, label: `${e.icono} Nómina ${e.clave} · ${e.nombre}${conteo ? ` (${conteo[e.clave] ?? 0})` : ''}` })) }) })), canWrite && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setVerEmpresas(true), title: "Crear o editar empresas", children: "\uD83C\uDFE2 Empresas" })] })] }), _jsx("p", { className: "muted rrhh-cabecera-nota", children: empresa === 'SD'
                            ? 'Personal, nómina quincenal y administrativo. La nómina se paga desde Registrar pagos de nómina.'
                            : `Nómina de ${emp.clave === empresa ? emp.nombre : empresa}: personal propio, independiente de las demás. La paga Tesorería desde RRHH.` })] }), verEmpresas && _jsx(EmpresasModal, { conteo: conteo, actor: actor, onClose: () => setVerEmpresas(false), onElegir: (c) => setEmpresa(c) }), _jsx(CumpleaneroAlerta, { personal: personalActivo }), _jsx("div", { className: "view-toggle", role: "tablist", "aria-label": "Vista de RRHH", style: { marginBottom: '1rem', flexWrap: 'wrap' }, children: TABS.map((t) => (_jsxs("button", { className: vista === t.key ? 'active' : '', onClick: () => setVista(t.key), children: [t.icon, " ", t.label] }, t.key))) }), vista === 'personal' && _jsx(PersonalTab, { empresa: empresa, canWrite: canWrite, actor: actor }, empresa), vista === 'anticipos' && _jsx(AnticiposTab, { empresa: empresa, canWrite: canWrite, actor: actor, actorName: actorName }, empresa), vista === 'nomina' && _jsx(NominaTab, { empresa: empresa, canWrite: canWrite, actor: actor, actorName: actorName }, empresa), vista === 'vacaciones' && _jsx(VacacionesTab, { empresa: empresa, canWrite: canWrite, actor: actor, actorName: actorName }, empresa), vista === 'descansos' && _jsx(DescansosTab, { empresa: empresa, canWrite: canWrite, actor: actor, actorName: actorName }, empresa), vista === 'administrativo' && _jsx(AdministrativoTab, { empresa: empresa, canWrite: canWrite, actor: actor, actorName: actorName }, empresa), vista === 'minutas' && _jsx(MinutasTab, { canWrite: canWrite, actor: actor }), vista === 'organigrama' && _jsx(OrganigramaTab, { empresa: empresa, empresaNombre: emp.nombre, canWrite: canWrite, actor: actor, actorName: actorName }, empresa), vista === 'catalogos' && _jsx(CatalogosOficialesPanel, {})] }));
}
