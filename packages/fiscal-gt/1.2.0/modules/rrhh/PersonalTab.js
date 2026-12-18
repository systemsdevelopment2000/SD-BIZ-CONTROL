import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TransferirEmpresaModal } from './TransferirEmpresaModal.js';
import { Modal, ConfirmDialog } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { FechaInput } from './../../shared/ui/FechaInput.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { money, date, dateTime } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { formatearRif, normalizarRif, rifValido } from './../../shared/lib/rif.js';
import { listPersonal, crearPersonal, actualizarPersonal, eliminarPersonal, subirFotoPersonal, borrarFotoPersonal, fotoPersonalDataUrl, guardarEncuadreFoto, resumenBorradoPersonal, } from './personal.repository.js';
import { DocumentacionPersona } from './DocumentacionPersona.js';
import { listDocumentosDeTodos, subirDocumentoPersonal, TIPOS_DOCUMENTO } from './documentos.repository.js';
import { asegurarConductorDesdePersonal, esCargoDeChofer, sincronizarEstadoConductor } from '#fiscal-producto';
import { CargaFamiliarPersona } from './CargaFamiliarPersona.js';
import { FichaTecnicaPersonal } from './FichaTecnicaPersonal.js';
import { agregarFamiliar, listFamiliaresDeTodos } from './familiares.repository.js';
import { CRITERIOS_GRUPO, ESTADOS_CIVILES, FILTROS_VACIOS, GENEROS, GRUPOS_SANGUINEOS, PARENTESCOS, labelParentesco, agruparPersonal, antiguedad, edad, filtrarPersonal, hayFiltros, labelEmpresa, opcionesDe, resumenPersonal, } from './fichaPersonal.js';
import { listHistoricoPersona } from './nomina.repository.js';
import { listCargos, listDepartamentos, listNacionalidades, addCargo, addDepartamento, addNacionalidad, } from './catalogos.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { generarCarnetPersonalDataUrl, generarCarnetReversoDataUrl, nombreArchivoCarnet, TEMAS_CARNET, } from './carnetPersonal.js';
import { descargarConstanciaTrabajoPdf } from './constanciaTrabajoPdf.js';
import { HistorialSueldoModal } from './HistorialSueldoModal.js';
import { HistorialCargoModal } from './HistorialCargoModal.js';
import { errorFicha, errorFichaEdicion, etiquetaFicha, fichaCambia, mismaFicha, FICHA_MIN } from './fichaNro.js';
import { errorCorreo } from './correoPersonal.js';
import { descargarHojaIngresoPdf } from './hojaIngresoPdf.js';
import { GRADOS } from './instruccionYTrabajo.js';
import { AjustarFoto } from './AjustarFoto.js';
import { usePermissions } from '#fiscal-producto';
import { ExportarPersonalModal } from './ExportarPersonalModal.js';
import { DirectorioFotosModal } from './DirectorioFotosModal.js';
import { descargarCarnetPdf } from './carnetPdf.js';
import { VigenciaCarnetCampo } from './VigenciaCarnetCampo.js';
import { CARNET_VENCE_POR_DEFECTO } from './vigenciaCarnet.js';
import { identidadEmpresa } from '#fiscal-producto';
import { EstadoPersonalModal } from './EstadoPersonalModal.js';
import { DatosBancariosPersona } from './DatosBancariosPersona.js';
import { CamposFichaNominaBancaria } from './CamposFichaNominaBancaria.js';
import { FICHA_NOMINA_VACIA, leerFichaNominaPersonal, } from './cargaMasivaNomina.js';
const VACIO = {
    nombre: '', apellido: '', cedula: '', rif: '', cargo: '', departamento: '', sueldo_base: 0,
    fecha_ingreso: '', telefono: '', correo: '', contacto_emergencia: '', telefono_emergencia: '',
    tiene_alergias: null, alergias_detalle: '', tiene_enfermedad: null, enfermedad_detalle: '',
    fecha_nacimiento: '', genero: null, estado_civil: null, grupo_sanguineo: null,
    nacionalidad: '', direccion: '', contacto_emergencia_parentesco: null,
    grado_instruccion: null, titulo_obtenido: '',
    trabajo_anterior_empresa: '', trabajo_anterior_cargo: '', trabajo_anterior_duracion: '',
    trabajo_anterior_sueldo: null,
    ficha_nro: '',
    carnet_vence: CARNET_VENCE_POR_DEFECTO,
};
const OPCIONES_SI_NO = [
    { valor: '', label: 'Sin indicar' },
    { valor: 'si', label: 'Sí' },
    { valor: 'no', label: 'No' },
];
const siNoValor = (v) => (v === true ? 'si' : v === false ? 'no' : '');
const siNoDesde = (v) => (v === 'si' ? true : v === 'no' ? false : null);
function sanitizarCedula(v) {
    const limpio = (v || '').toUpperCase().replace(/[^VEJGP0-9]/g, '');
    const letra = /^[VEJGP]/.test(limpio) ? limpio[0] : '';
    const digitos = limpio.replace(/[^0-9]/g, '').slice(0, 8);
    return letra && digitos ? `${letra}-${digitos}` : letra + digitos;
}
function sanitizarRif(v) {
    const limpio = normalizarRif(v).replace(/[^VEJGPC0-9]/g, '');
    const letra = /^[VEJGPC]/.test(limpio) ? limpio[0] : '';
    const digitos = limpio.replace(/[^0-9]/g, '').slice(0, 9);
    if (!letra)
        return digitos;
    if (digitos.length <= 8)
        return digitos ? `${letra}-${digitos}` : letra;
    return `${letra}-${digitos.slice(0, 8)}-${digitos.slice(8)}`;
}
const claveCedula = (v) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function detalleCascada(r) {
    const linea = (n, uno, varios) => (n > 0 ? `${n} ${n === 1 ? uno : varios}` : null);
    return [
        linea(r.documentos, 'documento', 'documentos'),
        linea(r.familiares, 'familiar de la carga familiar', 'familiares de la carga familiar'),
        linea(r.sueldos, 'renglón del historial de sueldo', 'renglones del historial de sueldo'),
        linea(r.anticipos, 'anticipo/préstamo', 'anticipos/préstamos'),
        linea(r.eventos, 'registro administrativo (vacaciones, permisos, utilidades, notas)', 'registros administrativos (vacaciones, permisos, utilidades, notas)'),
    ].filter((x) => x !== null);
}
export function PersonalTab({ empresa, canWrite, actor }) {
    const { can, appUser } = usePermissions();
    const isAdmin = can('rrhh', 'full');
    const [lista, setLista] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState(VACIO);
    const [fichaNomina, setFichaNomina] = useState(FICHA_NOMINA_VACIA);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const [histPersona, setHistPersona] = useState(null);
    const [sueldoPersona, setSueldoPersona] = useState(null);
    const [cargoPersona, setCargoPersona] = useState(null);
    const [generandoCargos, setGenerandoCargos] = useState(false);
    const [carnetPersona, setCarnetPersona] = useState(null);
    const [constanciaPersona, setConstanciaPersona] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [cargos, setCargos] = useState([]);
    const [departamentos, setDepartamentos] = useState([]);
    const [nacionalidades, setNacionalidades] = useState([]);
    const [contactoLibre, setContactoLibre] = useState(false);
    const [fotoPath, setFotoPath] = useState(null);
    const [fotoEncuadre, setFotoEncuadre] = useState(null);
    const [ajustando, setAjustando] = useState(false);
    const [fotoPreview, setFotoPreview] = useState(null);
    const [fotoPendiente, setFotoPendiente] = useState(null);
    const [fotoOcupada, setFotoOcupada] = useState(false);
    const [confirmarQuitarFoto, setConfirmarQuitarFoto] = useState(false);
    const [porBorrar, setPorBorrar] = useState(null);
    const [estadoPersona, setEstadoPersona] = useState(null);
    const [transferir, setTransferir] = useState(null);
    const [resumenBorrado, setResumenBorrado] = useState(null);
    const [estadoResumen, setEstadoResumen] = useState('cargando');
    const [fotoPorBorrar, setFotoPorBorrar] = useState(null);
    const [cedula, setCedula] = useState('');
    const [ficha, setFicha] = useState('');
    const [fichaActual, setFichaActual] = useState(null);
    const [rif, setRif] = useState('');
    const [docsPendientes, setDocsPendientes] = useState({});
    const [docsTodos, setDocsTodos] = useState([]);
    const [docsPersona, setDocsPersona] = useState(null);
    const [fichaPersona, setFichaPersona] = useState(null);
    const [familiares, setFamiliares] = useState(new Map());
    const [famPendientes, setFamPendientes] = useState([]);
    const [filtros, setFiltros] = useState(FILTROS_VACIOS);
    const [grupo, setGrupo] = useState('ninguno');
    const [exportando, setExportando] = useState(false);
    const [directorio, setDirectorio] = useState(false);
    const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
    const formRef = useRef(null);
    const recargar = useCallback(async () => {
        setLoading(true);
        try {
            setLista(await listPersonal(false, empresa));
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cargar el personal', 'error');
        }
        finally {
            setLoading(false);
        }
    }, [empresa]);
    const cargarCatalogos = useCallback(() => {
        listCargos().then(setCargos).catch(() => { });
        listNacionalidades().then(setNacionalidades).catch(() => { });
        listDepartamentos().then(setDepartamentos).catch(() => { });
    }, []);
    useEffect(() => { void recargar(); }, [recargar]);
    const cargarFamiliares = useCallback(() => {
        listFamiliaresDeTodos().then(setFamiliares).catch(() => setFamiliares(new Map()));
    }, []);
    useEffect(() => { cargarFamiliares(); }, [cargarFamiliares]);
    useRealtime(['personal_familiares'], () => { cargarFamiliares(); });
    const cargarDocs = useCallback(() => {
        listDocumentosDeTodos().then(setDocsTodos).catch(() => setDocsTodos([]));
    }, []);
    useEffect(() => { cargarDocs(); }, [cargarDocs]);
    useEffect(() => { cargarCatalogos(); }, [cargarCatalogos]);
    useRealtime(['personal'], () => { void recargar(); });
    useRealtime(['personal_documentos'], () => { cargarDocs(); });
    const docsPorPersona = useMemo(() => {
        const m = new Map();
        for (const d of docsTodos)
            m.set(d.personal_id, (m.get(d.personal_id) ?? 0) + 1);
        return m;
    }, [docsTodos]);
    function limpiarFoto() {
        setFotoPath(null);
        setFotoPreview(null);
        setFotoPendiente(null);
        setFotoOcupada(false);
        setFotoEncuadre(null);
        setAjustando(false);
    }
    function limpiarDocs() { setDocsPendientes({}); setFamPendientes([]); }
    const visibles = useMemo(() => filtrarPersonal(lista, filtros, familiares), [lista, filtros, familiares]);
    const resumen = useMemo(() => resumenPersonal(visibles, familiares), [visibles, familiares]);
    const grupos = useMemo(() => agruparPersonal(visibles, grupo, familiares), [visibles, grupo, familiares]);
    const deptos = useMemo(() => opcionesDe(lista, 'departamento'), [lista]);
    const cargosLista = useMemo(() => opcionesDe(lista, 'cargo'), [lista]);
    const filtrando = hayFiltros(filtros);
    const cedulaRepetida = useMemo(() => {
        const c = claveCedula(cedula);
        if (!c)
            return null;
        return lista.find((p) => p.id !== editId && claveCedula(p.cedula) === c) ?? null;
    }, [cedula, lista, editId]);
    const fichaRepetida = useMemo(() => lista.find((p) => p.id !== editId && p.empresa === empresa && mismaFicha(p.ficha_nro, ficha)) ?? null, [ficha, lista, editId, empresa]);
    const rifMalEscrito = !!rif.trim() && !rifValido(rif);
    const familiaDeEste = useMemo(() => [
        ...(editId ? familiares.get(editId) ?? [] : []).map((x) => ({ nombre: x.nombre, parentesco: x.parentesco })),
        ...famPendientes.map((x) => ({ nombre: x.nombre, parentesco: x.parentesco })),
    ], [editId, familiares, famPendientes]);
    const opcionesContacto = useMemo(() => {
        const opts = familiaDeEste
            .filter((x) => x.nombre.trim())
            .map((x) => ({ value: x.nombre, label: `${x.nombre} · ${labelParentesco(x.parentesco)}` }));
        const actual = (form.contacto_emergencia ?? '').trim();
        if (actual && !opts.some((o) => o.value === actual)) {
            opts.unshift({ value: actual, label: `${actual} · fuera de la carga familiar` });
        }
        return opts;
    }, [familiaDeEste, form.contacto_emergencia]);
    const parentescoDe = (nombre) => familiaDeEste.find((x) => x.nombre === nombre)?.parentesco ?? null;
    async function guardarAjuste(e) {
        if (!editId)
            return;
        setFotoOcupada(true);
        setError(null);
        try {
            await guardarEncuadreFoto(editId, e);
            setFotoEncuadre(e);
            setAjustando(false);
            await recargar();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo guardar el encuadre de la foto');
        }
        finally {
            setFotoOcupada(false);
        }
    }
    function abrirNuevo() { setEditId(null); setForm(VACIO); setFichaNomina(FICHA_NOMINA_VACIA); setCedula(''); setFicha(''); setFichaActual(null); setRif(''); setError(null); limpiarFoto(); limpiarDocs(); setFormOpen(true); }
    function editar(p) {
        setEditId(p.id);
        setForm({
            nombre: p.nombre, apellido: p.apellido, cedula: p.cedula ?? '', rif: p.rif ?? '',
            cargo: p.cargo ?? '', departamento: p.departamento ?? '', sueldo_base: Number(p.sueldo_base) || 0,
            fecha_ingreso: p.fecha_ingreso ?? '', telefono: p.telefono ?? '', correo: p.correo ?? '',
            contacto_emergencia: p.contacto_emergencia ?? '', telefono_emergencia: p.telefono_emergencia ?? '',
            fecha_nacimiento: p.fecha_nacimiento ?? '', genero: p.genero ?? null,
            estado_civil: p.estado_civil ?? null, grupo_sanguineo: p.grupo_sanguineo ?? null,
            nacionalidad: p.nacionalidad ?? '', direccion: p.direccion ?? '',
            contacto_emergencia_parentesco: p.contacto_emergencia_parentesco ?? null,
            tiene_alergias: p.tiene_alergias ?? null,
            alergias_detalle: p.alergias_detalle ?? '',
            tiene_enfermedad: p.tiene_enfermedad ?? null,
            enfermedad_detalle: p.enfermedad_detalle ?? '',
            grado_instruccion: p.grado_instruccion ?? null,
            titulo_obtenido: p.titulo_obtenido ?? '',
            trabajo_anterior_empresa: p.trabajo_anterior_empresa ?? '',
            trabajo_anterior_cargo: p.trabajo_anterior_cargo ?? '',
            trabajo_anterior_duracion: p.trabajo_anterior_duracion ?? '',
            trabajo_anterior_sueldo: p.trabajo_anterior_sueldo ?? null,
            carnet_vence: p.carnet_vence ?? '',
        });
        setFichaNomina(leerFichaNominaPersonal(p.datos_pago));
        setCedula(p.cedula ?? '');
        setFicha(p.ficha_nro ?? '');
        setFichaActual(p.ficha_nro ?? null);
        setRif(p.rif ?? '');
        limpiarFoto();
        limpiarDocs();
        setFotoPath(p.foto_path ?? null);
        setFotoEncuadre(p.foto_encuadre ?? null);
        setError(null);
        setFormOpen(true);
    }
    function cerrarForm() { setEditId(null); setForm(VACIO); setFichaNomina(FICHA_NOMINA_VACIA); setCedula(''); setFicha(''); setFichaActual(null); setRif(''); setError(null); limpiarFoto(); limpiarDocs(); setFormOpen(false); }
    function elegirDocPendiente(tipo, file) {
        setDocsPendientes((d) => {
            const copia = { ...d };
            if (file)
                copia[tipo] = file;
            else
                delete copia[tipo];
            return copia;
        });
    }
    useEffect(() => {
        if (!formOpen || !fotoPath || fotoPreview)
            return;
        let cancel = false;
        fotoPersonalDataUrl(fotoPath)
            .then((d) => { if (!cancel)
            setFotoPreview(d); })
            .catch(() => { });
        return () => { cancel = true; };
    }, [formOpen, fotoPath, fotoPreview]);
    function leerPreview(file) {
        return new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = reject;
            r.readAsDataURL(file);
        });
    }
    async function elegirFotoForm(file) {
        setError(null);
        if (!file.type.startsWith('image/')) {
            setError('La foto debe ser una imagen.');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError('La foto no puede superar 5 MB.');
            return;
        }
        setFotoOcupada(true);
        try {
            const preview = await leerPreview(file);
            if (editId) {
                const nuevo = await subirFotoPersonal(editId, file, fotoPath);
                setFotoEncuadre(null);
                setFotoPath(nuevo);
                setFotoPendiente(null);
                setFotoPreview(preview);
                await recargar();
            }
            else {
                setFotoPendiente(file);
                setFotoPreview(preview);
            }
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar la foto');
        }
        finally {
            setFotoOcupada(false);
        }
    }
    function pedirQuitarFoto() {
        setError(null);
        if (!editId || !fotoPath) {
            setFotoPendiente(null);
            setFotoPreview(null);
            return;
        }
        setConfirmarQuitarFoto(true);
    }
    async function quitarFotoForm() {
        setConfirmarQuitarFoto(false);
        setError(null);
        if (!editId || !fotoPath) {
            setFotoPendiente(null);
            setFotoPreview(null);
            return;
        }
        setFotoOcupada(true);
        try {
            await borrarFotoPersonal(editId, fotoPath);
            setFotoPath(null);
            setFotoPreview(null);
            setFotoPendiente(null);
            await recargar();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo quitar la foto');
        }
        finally {
            setFotoOcupada(false);
        }
    }
    const fichaMal = () => {
        const mal = editId ? errorFichaEdicion(ficha, fichaActual) : errorFicha(ficha);
        if (mal)
            return mal;
        if (!fichaRepetida)
            return null;
        const quien = `${fichaRepetida.nombre} ${fichaRepetida.apellido ?? ''}`.trim();
        return `La ficha ${fichaRepetida.ficha_nro} ya es de ${quien}${fichaRepetida.activo ? '' : ' (inactiva)'}. No se puede repetir en la misma nómina.`;
    };
    async function guardar(e) {
        e.preventDefault();
        setError(null);
        const root = formRef.current;
        const faltantes = [];
        const val = (name) => {
            const el = root?.querySelector(`[name="${name}"]`);
            if (!el) {
                faltantes.push(name);
                return '';
            }
            return el.value;
        };
        const datos = {
            ...form,
            nombre: val('p-nombre').trim(),
            apellido: val('p-apellido').trim(),
            cedula: sanitizarCedula(cedula),
            ficha_nro: ficha,
            rif: rif.trim() ? sanitizarRif(rif) : null,
            sueldo_base: Number(val('p-sueldo')) || 0,
            nacionalidad: (form.nacionalidad ?? '').trim().toUpperCase() || null,
            direccion: val('p-direccion').trim().toUpperCase() || null,
            telefono: val('p-telefono').trim(),
            correo: val('p-correo').trim(),
            contacto_emergencia: (form.contacto_emergencia ?? '').trim(),
            telefono_emergencia: val('p-telefono-emergencia').trim(),
            ficha_nomina: fichaNomina,
        };
        if (faltantes.length) {
            setError(`No se pudo leer ${faltantes.join(', ')} del formulario. No se guardó nada; avisa al equipo del sistema.`);
            return;
        }
        if (!datos.nombre) {
            setError('Indica el nombre.');
            return;
        }
        const malaFicha = fichaMal();
        if (malaFicha) {
            setError(malaFicha);
            return;
        }
        const malCorreo = errorCorreo(datos.correo);
        if (malCorreo) {
            setError(malCorreo);
            return;
        }
        if (cedulaRepetida) {
            setError(`${cedulaRepetida.nombre} ${cedulaRepetida.apellido ?? ''} ya está registrada con esa cédula.`.trim());
            return;
        }
        setGuardando(true);
        try {
            if (editId) {
                await actualizarPersonal(editId, datos);
                if (esCargoDeChofer(datos)) {
                    const actual = lista.find((p) => p.id === editId);
                    if (!actual || actual.activo) {
                        await asegurarConductorDesdePersonal(editId, actor, appUser?.nombre ?? null).catch(() => { });
                    }
                    else {
                        await sincronizarEstadoConductor(editId, false).catch(() => { });
                    }
                }
            }
            else {
                const creada = await crearPersonal({ ...datos, empresa }, actor);
                if (esCargoDeChofer(datos)) {
                    await asegurarConductorDesdePersonal(creada.id, actor, appUser?.nombre ?? null).catch(() => { });
                }
                if (fotoPendiente) {
                    try {
                        await subirFotoPersonal(creada.id, fotoPendiente);
                    }
                    catch {
                        toast('Se guardó el registro, pero la foto no se pudo subir. Cárgala con ✎ Editar.', 'error');
                    }
                }
                for (const { tipo, label } of TIPOS_DOCUMENTO) {
                    const file = docsPendientes[tipo];
                    if (!file)
                        continue;
                    try {
                        await subirDocumentoPersonal(creada.id, tipo, file);
                    }
                    catch {
                        toast(`Se guardó el registro, pero el ${label} no se pudo subir. Cárgalo con 📎.`, 'error');
                    }
                }
                cargarDocs();
                for (const fam of famPendientes) {
                    try {
                        await agregarFamiliar(creada.id, fam, actor);
                    }
                    catch {
                        toast(`Se guardó el registro, pero ${fam.nombre} no se pudo agregar a la carga familiar.`, 'error');
                    }
                }
                cargarFamiliares();
            }
            const cargo = (datos.cargo ?? '').trim();
            const depto = (datos.departamento ?? '').trim();
            const nac = (datos.nacionalidad ?? '').trim();
            if (nac && !nacionalidades.includes(nac))
                await addNacionalidad(nac, actor).catch(() => { });
            if (cargo && !cargos.includes(cargo))
                await addCargo(cargo, actor).catch(() => { });
            if (depto && !departamentos.includes(depto))
                await addDepartamento(depto, actor).catch(() => { });
            cargarCatalogos();
            toast(editId ? 'Personal actualizado' : 'Personal agregado', 'success');
            cerrarForm();
            await recargar();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo guardar');
        }
        finally {
            setGuardando(false);
        }
    }
    async function borrar(p) {
        setPorBorrar(null);
        try {
            await eliminarPersonal(p.id);
            await recargar();
            toast('Eliminado', 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo eliminar', 'error');
        }
    }
    const textoParaBorrar = porBorrar
        ? (porBorrar.apellido ?? '').trim() || `${porBorrar.nombre} ${porBorrar.apellido ?? ''}`.trim()
        : '';
    const cascada = resumenBorrado ? detalleCascada(resumenBorrado) : [];
    useEffect(() => {
        if (!porBorrar)
            return;
        let cancel = false;
        setResumenBorrado(null);
        setEstadoResumen('cargando');
        setFotoPorBorrar(null);
        resumenBorradoPersonal(porBorrar.id).then((r) => {
            if (cancel)
                return;
            if (r) {
                setResumenBorrado(r);
                setEstadoResumen('listo');
            }
            else
                setEstadoResumen('error');
        });
        if (porBorrar.foto_path) {
            fotoPersonalDataUrl(porBorrar.foto_path)
                .then((d) => { if (!cancel)
                setFotoPorBorrar(d); })
                .catch(() => { });
        }
        return () => { cancel = true; };
    }, [porBorrar]);
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsxs("div", { className: "card-title", style: { margin: 0 }, children: [labelEmpresa(empresa), _jsxs("span", { className: "muted", style: { fontWeight: 400, textTransform: 'none', letterSpacing: 0 }, children: [' ', "\u00B7 ", filtrando ? `${visibles.length} de ${lista.length}` : `${lista.length}`, " persona(s)"] })] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsx("button", { className: "btn btn-ghost", onClick: () => { void descargarHojaIngresoPdf(empresa); }, title: "Planilla en blanco para que la complete quien ingresa", children: "\uD83D\uDCCB Hoja de ingreso (PDF)" }), _jsx("button", { className: "btn btn-ghost", onClick: () => setExportando(true), disabled: !visibles.length, title: "Descargar en Excel o PDF los datos que elijas (p. ej. solo nombre y c\u00E9dula)", children: "\u2B07 Descargar datos" }), _jsx("button", { className: "btn btn-ghost", onClick: () => setDirectorio(true), disabled: !visibles.length, title: "Fotos con nombre y cargo de la gente de la lista (con sus filtros); se imprime una debajo de la otra", children: "\uD83D\uDCF8 Directorio de fotos" }), _jsx("button", { className: "btn btn-ghost", disabled: !visibles.length || generandoCargos, title: "Todos los cambios de cargo del personal de la lista, con su fecha y su motivo, en PDF", onClick: () => {
                                    setGenerandoCargos(true);
                                    void Promise.all([import('./cargos.repository.js'), import('./historialCargoPdf.js')])
                                        .then(async ([r, pdf]) => pdf.verHistoricoCargosTodosPdf(visibles, await r.listTodosCambiosCargo()))
                                        .catch((e) => toast(e instanceof Error ? e.message : 'No se pudo armar el PDF', 'error'))
                                        .finally(() => setGenerandoCargos(false));
                                }, children: generandoCargos ? 'Generando…' : '🔁 Histórico de cargos' }), canWrite && _jsx("button", { className: "btn btn-primary", onClick: abrirNuevo, children: "+ Ingresar Registro de Personal" })] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '.5rem', marginBottom: '.7rem' }, children: [_jsx(TarjetaRrhh, { titulo: "Personal", valor: resumen.total, marcada: !filtrando, onClick: () => setFiltros(FILTROS_VACIOS), ayuda: "Ver todo el personal" }), _jsx(TarjetaRrhh, { titulo: "\uD83D\uDC68 Hombres", valor: resumen.hombres, marcada: filtros.genero === 'M', onClick: () => setFiltros((x) => ({ ...x, genero: x.genero === 'M' ? '' : 'M' })), ayuda: "Ver solo los hombres" }), _jsx(TarjetaRrhh, { titulo: "\uD83D\uDC69 Mujeres", valor: resumen.mujeres, marcada: filtros.genero === 'F', onClick: () => setFiltros((x) => ({ ...x, genero: x.genero === 'F' ? '' : 'F' })), ayuda: "Ver solo las mujeres" }), _jsx(TarjetaRrhh, { titulo: "\u2705 Activos", valor: resumen.activos, tono: resumen.activos ? 'ok' : undefined, marcada: filtros.estado === 'activos', onClick: () => setFiltros((x) => ({ ...x, estado: x.estado === 'activos' ? 'todos' : 'activos' })), ayuda: "Ver solo los activos" }), _jsx(TarjetaRrhh, { titulo: "\u23F8 Inactivos", valor: resumen.inactivos, tono: resumen.inactivos ? 'alerta' : undefined, marcada: filtros.estado === 'inactivos', onClick: () => setFiltros((x) => ({ ...x, estado: x.estado === 'inactivos' ? 'todos' : 'inactivos' })), ayuda: "Ver solo los inactivos" }), _jsx(TarjetaRrhh, { titulo: "\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC66 Con hijos", valor: resumen.conHijos, marcada: filtros.conHijos === 'si', onClick: () => setFiltros((x) => ({ ...x, conHijos: x.conHijos === 'si' ? 'todos' : 'si' })), ayuda: "Ver solo quienes tienen hijos cargados" }), _jsx(TarjetaRrhh, { titulo: "Solteros", valor: resumen.solteros, marcada: filtros.estadoCivil === 'soltero', onClick: () => setFiltros((x) => ({ ...x, estadoCivil: x.estadoCivil === 'soltero' ? '' : 'soltero' })), ayuda: "Ver solo los solteros" }), _jsx(TarjetaRrhh, { titulo: "Sin g\u00E9nero cargado", valor: resumen.sinGenero, ayuda: "A esta gente le falta el dato de g\u00E9nero en su ficha" })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '.5rem' }, children: [_jsx("input", { className: "input", style: { maxWidth: 260 }, placeholder: "Buscar por nombre, c\u00E9dula, cargo, ficha\u2026", value: filtros.texto ?? '', onChange: (e) => setFiltros((x) => ({ ...x, texto: e.target.value })) }), _jsx("select", { className: "input", style: { maxWidth: 200 }, value: grupo, onChange: (e) => setGrupo(e.target.value), title: "Agrupar la lista", children: CRITERIOS_GRUPO.map((c) => _jsx("option", { value: c.valor, children: c.label }, c.valor)) }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setFiltrosAbiertos((v) => !v), children: filtrosAbiertos ? '▴ Menos filtros' : '▾ Más filtros' }), filtrando && (_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setFiltros(FILTROS_VACIOS), title: "Sacar todos los filtros", children: "\u2715 Limpiar" }))] }), filtrosAbiertos && (_jsx("div", { className: "card", style: { padding: '.7rem', marginBottom: '.6rem' }, children: _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '.5rem' }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Departamento" }), _jsxs("select", { className: "input", value: filtros.departamento ?? '', onChange: (e) => setFiltros((x) => ({ ...x, departamento: e.target.value })), children: [_jsx("option", { value: "", children: "Todos" }), deptos.map((d) => _jsx("option", { value: d, children: d }, d))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Cargo" }), _jsxs("select", { className: "input", value: filtros.cargo ?? '', onChange: (e) => setFiltros((x) => ({ ...x, cargo: e.target.value })), children: [_jsx("option", { value: "", children: "Todos" }), cargosLista.map((c) => _jsx("option", { value: c, children: c }, c))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "G\u00E9nero" }), _jsxs("select", { className: "input", value: filtros.genero ?? '', onChange: (e) => setFiltros((x) => ({ ...x, genero: e.target.value })), children: [_jsx("option", { value: "", children: "Todos" }), GENEROS.map((g) => _jsx("option", { value: g.valor, children: g.label }, g.valor))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Estado civil" }), _jsxs("select", { className: "input", value: filtros.estadoCivil ?? '', onChange: (e) => setFiltros((x) => ({ ...x, estadoCivil: e.target.value })), children: [_jsx("option", { value: "", children: "Todos" }), ESTADOS_CIVILES.map((c) => _jsx("option", { value: c.valor, children: c.label }, c.valor))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Estado" }), _jsxs("select", { className: "input", value: filtros.estado ?? 'todos', onChange: (e) => setFiltros((x) => ({ ...x, estado: e.target.value })), children: [_jsx("option", { value: "todos", children: "Todos" }), _jsx("option", { value: "activos", children: "Activos" }), _jsx("option", { value: "inactivos", children: "Inactivos" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Hijos" }), _jsxs("select", { className: "input", value: filtros.conHijos ?? 'todos', onChange: (e) => setFiltros((x) => ({ ...x, conHijos: e.target.value })), children: [_jsx("option", { value: "todos", children: "Todos" }), _jsx("option", { value: "si", children: "Con hijos" }), _jsx("option", { value: "no", children: "Sin hijos" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Foto" }), _jsxs("select", { className: "input", value: filtros.conFoto ?? 'todos', onChange: (e) => setFiltros((x) => ({ ...x, conFoto: e.target.value })), children: [_jsx("option", { value: "todos", children: "Todos" }), _jsx("option", { value: "si", children: "Con foto" }), _jsx("option", { value: "no", children: "Sin foto" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Edad (a\u00F1os)" }), _jsxs("div", { style: { display: 'flex', gap: '.35rem' }, children: [_jsx("input", { className: "input mono", type: "number", min: 0, max: 110, placeholder: "desde", value: filtros.edadMin ?? '', style: { width: '50%' }, onChange: (e) => setFiltros((x) => ({ ...x, edadMin: e.target.value === '' ? null : Number(e.target.value) })) }), _jsx("input", { className: "input mono", type: "number", min: 0, max: 110, placeholder: "hasta", value: filtros.edadMax ?? '', style: { width: '50%' }, onChange: (e) => setFiltros((x) => ({ ...x, edadMax: e.target.value === '' ? null : Number(e.target.value) })) })] }), _jsx("small", { className: "muted", children: "Quien no tenga fecha de nacimiento queda afuera del rango." })] })] }) })), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Persona" }), _jsx("th", { children: "Departamento" }), _jsx("th", { children: "Cargo" }), _jsx("th", { style: { textAlign: 'right' }, children: "Edad" }), _jsx("th", { style: { textAlign: 'right' }, children: "Sueldo base" }), _jsx("th", { style: { textAlign: 'center' }, children: "Estado" }), _jsx("th", { style: { textAlign: 'center' }, children: "Acciones" })] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 7, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && !lista.length && _jsx("tr", { children: _jsx("td", { colSpan: 7, children: _jsx(EmptyState, { message: `Sin personal en ${labelEmpresa(empresa)}. Usa “+ Ingresar Registro de Personal”.`, icon: "\uD83D\uDC65" }) }) }), !loading && !!lista.length && !visibles.length && (_jsx("tr", { children: _jsx("td", { colSpan: 7, children: _jsx(EmptyState, { message: "Ninguna persona entra en ese recorte.", icon: "\uD83D\uDD0D" }) }) })), !loading && grupos.map((g) => (_jsxs(Fragment, { children: [g.titulo && (_jsx("tr", { children: _jsxs("td", { colSpan: 7, style: {
                                                    background: 'var(--surface-2)', fontWeight: 700, fontSize: '.78rem',
                                                    textTransform: 'uppercase', letterSpacing: '.05em',
                                                }, children: [g.titulo, " ", _jsxs("span", { className: "muted", style: { fontWeight: 400 }, children: ["\u00B7 ", g.gente.length] })] }) })), g.gente.map((p) => (_jsxs("tr", { style: { opacity: p.activo ? 1 : 0.55 }, children: [_jsxs("td", { children: [_jsxs("button", { className: "btn-link", title: canWrite ? 'Editar esta ficha' : 'Ver la ficha técnica', onClick: () => (canWrite ? editar(p) : setFichaPersona(p)), children: [p.nombre, " ", p.apellido] }), p.cedula ? _jsxs("span", { className: "muted", children: [" \u00B7 ", p.cedula] }) : null, _jsxs("div", { className: "muted mono", style: { fontSize: '.72rem' }, children: [etiquetaFicha(p.ficha_nro), p.rif ? `${p.ficha_nro ? ' · ' : ''}RIF ${formatearRif(p.rif)}` : ''] })] }), _jsx("td", { className: "muted", children: p.departamento || '—' }), _jsx("td", { className: "muted", children: p.cargo || '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, title: antiguedad(p.fecha_ingreso)?.texto ? `${antiguedad(p.fecha_ingreso)?.texto} en la empresa` : undefined, children: edad(p.fecha_nacimiento) ?? '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: Number(p.sueldo_base) > 0 ? money(p.sueldo_base) : '—' }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("span", { className: "badge", style: { color: p.activo ? 'var(--success)' : 'var(--muted)' }, children: p.activo ? 'Activo' : 'Inactivo' }) }), _jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, children: [_jsxs("button", { className: "btn btn-sm btn-ghost", onClick: () => setDocsPersona(p), title: "Documentaci\u00F3n: RIF, c\u00E9dula y CV", style: (docsPorPersona.get(p.id) ?? 0) === TIPOS_DOCUMENTO.length ? { color: 'var(--success)' } : undefined, children: ["\uD83D\uDCCE ", docsPorPersona.get(p.id) ?? 0, "/", TIPOS_DOCUMENTO.length] }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setFichaPersona(p), title: "Ficha t\u00E9cnica (con PDF)", children: "\uD83D\uDDC2" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setSueldoPersona(p), title: "Historial de sueldo: de cu\u00E1nto a cu\u00E1nto, cu\u00E1ndo y por qu\u00E9", children: "\uD83D\uDCB5" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setCargoPersona(p), title: "Hist\u00F3rico de cargos: de cu\u00E1l a cu\u00E1l, la fecha del cambio y el motivo (con PDF)", children: "\uD83E\uDDED" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setHistPersona(p), title: "Hist\u00F3rico de pagos", children: "\uD83E\uDDFE" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setCarnetPersona(p), title: "Generar carnet con QR", children: "\uD83E\uDEAA" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setConstanciaPersona(p), title: "Constancia de trabajo (PDF)", children: "\uD83D\uDCC4" }), canWrite && _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => editar(p), title: "Editar", children: "\u270E" }), p.activo
                                                                    ? _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setEstadoPersona(p), title: "Desactivar (renuncia, despido, fin de contrato\u2026)", children: "\u23F8" })
                                                                    : _jsx("button", { className: "btn btn-sm btn-success", onClick: () => setEstadoPersona(p), title: "Reactivar: vuelve a la empresa o la baja fue por error", children: "\u21A9 Reactivar" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setTransferir(p), title: "Transferir a otra empresa (pasa a la otra n\u00F3mina)", children: "\uD83D\uDD01" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setPorBorrar(p), title: "Eliminar", style: { color: 'var(--danger)' }, children: "\uD83D\uDDD1" })] })] })] }, p.id)))] }, g.clave)))] })] }) }), formOpen && (_jsx(Modal, { title: editId ? 'Editar registro de personal' : 'Ingresar registro de personal', size: "lg", onClose: () => { if (!guardando)
                    cerrarForm(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: cerrarForm, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "submit", form: "rrhh-personal-form", className: "btn btn-primary", disabled: guardando, children: guardando ? 'Guardando…' : editId ? 'Guardar cambios' : '+ Agregar' })] }), children: _jsxs("form", { id: "rrhh-personal-form", ref: formRef, onSubmit: guardar, children: [error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] }), _jsx(FotoPersonaCard, { preview: fotoPreview, tieneFoto: !!fotoPath || !!fotoPendiente, ocupada: fotoOcupada, pendiente: !editId && !!fotoPendiente, onElegir: elegirFotoForm, onQuitar: pedirQuitarFoto, onAjustar: editId && fotoPath && fotoPreview ? () => setAjustando(true) : undefined }), ajustando && fotoPreview && (_jsx(AjustarFoto, { fotoDataUrl: fotoPreview, encuadreInicial: fotoEncuadre, guardando: fotoOcupada, onGuardar: (e) => { void guardarAjuste(e); }, onCerrar: () => setAjustando(false) })), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nombre *" }), _jsx("input", { className: "input", name: "p-nombre", autoFocus: true, defaultValue: form.nombre, required: true })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Apellido" }), _jsx("input", { className: "input", name: "p-apellido", defaultValue: form.apellido ?? '' })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "N\u00B0 de ficha" }), _jsx("input", { className: "input", name: "p-ficha", value: ficha, onChange: (e) => setFicha(e.target.value), maxLength: 12, placeholder: editId ? '' : 'se asigna solo si lo dejas vacío', style: fichaMal() ? { borderColor: 'var(--danger)' } : undefined }), fichaMal()
                                            ? _jsx("small", { style: { color: 'var(--danger)' }, children: fichaMal() })
                                            : editId && fichaCambia(ficha, fichaActual)
                                                ? (_jsxs("small", { style: { color: 'var(--warning)' }, children: ["Le est\u00E1s cambiando la ficha (ten\u00EDa la ", _jsx("strong", { children: fichaActual }), "). Los carnets, recibos y planillas ya impresos quedan con el n\u00FAmero anterior: hay que volver a imprimirlos."] }))
                                                : (_jsxs("small", { className: "muted", children: ["M\u00EDnimo ", FICHA_MIN, " caracteres (ej. 001).", ' ', editId
                                                            ? 'Se puede corregir; no se puede repetir dentro de la misma nómina.'
                                                            : 'Si lo dejas vacío, el sistema le asigna el siguiente.'] }))] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "C\u00E9dula" }), _jsx("input", { className: "input", name: "p-cedula", value: cedula, onChange: (e) => setCedula(sanitizarCedula(e.target.value)), placeholder: "V-12345678", maxLength: 11, inputMode: "numeric", style: cedulaRepetida ? { borderColor: 'var(--danger)' } : undefined }), cedulaRepetida
                                            ? _jsxs("small", { style: { color: 'var(--danger)' }, children: ["Esa c\u00E9dula ya es de ", _jsxs("strong", { children: [cedulaRepetida.nombre, " ", cedulaRepetida.apellido] }), cedulaRepetida.activo ? '' : ' (inactiva)', ". No se puede repetir."] })
                                            : _jsx("small", { className: "muted", children: "No se puede repetir: identifica a la persona." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "RIF" }), _jsx("input", { className: "input mono", name: "p-rif", value: rif, onChange: (e) => setRif(sanitizarRif(e.target.value)), placeholder: "V-12345678-9", maxLength: 13, style: rifMalEscrito ? { borderColor: 'var(--warning)' } : undefined }), rifMalEscrito
                                            ? _jsx("small", { style: { color: 'var(--warning)' }, children: "Ese RIF no pasa el d\u00EDgito verificador: rev\u00EDsalo. Igual se guarda." })
                                            : _jsx("small", { className: "muted", children: "Es otro dato que la c\u00E9dula. Va en la constancia y en la n\u00F3mina." })] }), editId ? (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Cargo" }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("input", { className: "input", readOnly: true, tabIndex: -1, value: form.cargo ?? '', style: { maxWidth: 240, opacity: .75 } }), canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => { const p = lista.find((x) => x.id === editId); if (p) {
                                                        cerrarForm();
                                                        setCargoPersona(p);
                                                    } }, children: "\uD83E\uDDED Cambiar cargo" }))] }), _jsx("small", { className: "muted", children: "Se cambia desde \uD83E\uDDED, con fecha y motivo, y queda en el historial de cargos." })] })) : (_jsx(ComboConAgregar, { label: "Cargo", valor: form.cargo ?? '', opciones: cargos, onChange: (v) => setForm((f) => ({ ...f, cargo: v })), hint: "Elige de la lista o agrega uno nuevo (queda guardado)." })), _jsx(ComboConAgregar, { label: "Departamento", valor: form.departamento ?? '', opciones: departamentos, onChange: (v) => setForm((f) => ({ ...f, departamento: v })), hint: "Toma los de Usuarios; puedes agregar uno nuevo." }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Sueldo base mensual (USD)" }), editId ? (_jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("input", { className: "input mono", name: "p-sueldo", readOnly: true, tabIndex: -1, value: Number(form.sueldo_base) || 0, style: { maxWidth: 140, opacity: .75 } }), canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => { const p = lista.find((x) => x.id === editId); if (p) {
                                                        cerrarForm();
                                                        setSueldoPersona(p);
                                                    } }, children: "\uD83D\uDCB5 Cambiar sueldo" }))] })) : (_jsx("input", { className: "input mono", name: "p-sueldo", type: "number", min: 0, step: "any", defaultValue: form.sueldo_base ?? 0, placeholder: "0,00" })), _jsx("small", { className: "muted", children: editId
                                                ? 'Se cambia desde 💵, con motivo, y queda en el historial.'
                                                : 'Es el sueldo de alta: abre el historial de esta persona.' })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha de ingreso" }), _jsx(FechaInput, { value: form.fecha_ingreso ?? '', onChange: (iso) => setForm((f) => ({ ...f, fecha_ingreso: iso })) })] }), _jsx(VigenciaCarnetCampo, { value: form.carnet_vence ?? '', onChange: (iso) => setForm((f) => ({ ...f, carnet_vence: iso })) }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha de nacimiento" }), _jsx(FechaInput, { value: form.fecha_nacimiento ?? '', max: new Date().toISOString().slice(0, 10), onChange: (iso) => setForm((f) => ({ ...f, fecha_nacimiento: iso })) }), _jsx("small", { className: "muted", children: form.fecha_nacimiento && edad(form.fecha_nacimiento) !== null
                                                ? `${edad(form.fecha_nacimiento)} años. La edad se calcula: no se guarda un número que envejece.`
                                                : 'Se escribe DD-MM-AAAA o se elige con 📅. De aquí sale la edad en la ficha y en los filtros.' })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "G\u00E9nero" }), _jsxs("select", { className: "input", value: form.genero ?? '', onChange: (e) => setForm((f) => ({ ...f, genero: (e.target.value || null) })), children: [_jsx("option", { value: "", children: "Sin indicar" }), GENEROS.map((g) => _jsx("option", { value: g.valor, children: g.label }, g.valor))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Estado civil" }), _jsxs("select", { className: "input", value: form.estado_civil ?? '', onChange: (e) => setForm((f) => ({ ...f, estado_civil: (e.target.value || null) })), children: [_jsx("option", { value: "", children: "Sin indicar" }), ESTADOS_CIVILES.map((c) => _jsx("option", { value: c.valor, children: c.label }, c.valor))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Grupo sangu\u00EDneo" }), _jsxs("select", { className: "input", value: form.grupo_sanguineo ?? '', onChange: (e) => setForm((f) => ({ ...f, grupo_sanguineo: e.target.value || null })), children: [_jsx("option", { value: "", children: "Sin indicar" }), GRUPOS_SANGUINEOS.map((g) => _jsx("option", { value: g, children: g }, g))] }), _jsx("small", { className: "muted", children: "Va en la ficha y sirve en una emergencia." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00BFPadece alguna alergia?" }), _jsx("select", { className: "input", value: siNoValor(form.tiene_alergias), onChange: (e) => setForm((f) => {
                                                const tiene = siNoDesde(e.target.value);
                                                return { ...f, tiene_alergias: tiene, alergias_detalle: tiene === true ? f.alergias_detalle : '' };
                                            }), children: OPCIONES_SI_NO.map((o) => _jsx("option", { value: o.valor, children: o.label }, o.valor)) }), _jsx("input", { className: "input", style: { marginTop: '.3rem' }, value: form.alergias_detalle ?? '', disabled: form.tiene_alergias !== true, placeholder: "\u00BFA qu\u00E9? Medicamentos, alimentos, picaduras\u2026", onChange: (e) => setForm((f) => ({ ...f, alergias_detalle: e.target.value })) }), _jsx("small", { className: "muted", children: "Sale en la ficha t\u00E9cnica y en el QR del carnet." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00BFPadece alguna enfermedad?" }), _jsx("select", { className: "input", value: siNoValor(form.tiene_enfermedad), onChange: (e) => setForm((f) => {
                                                const tiene = siNoDesde(e.target.value);
                                                return { ...f, tiene_enfermedad: tiene, enfermedad_detalle: tiene === true ? f.enfermedad_detalle : '' };
                                            }), children: OPCIONES_SI_NO.map((o) => _jsx("option", { value: o.valor, children: o.label }, o.valor)) }), _jsx("input", { className: "input", style: { marginTop: '.3rem' }, value: form.enfermedad_detalle ?? '', disabled: form.tiene_enfermedad !== true, placeholder: "\u00BFCu\u00E1l? Indica tratamiento o medicaci\u00F3n", onChange: (e) => setForm((f) => ({ ...f, enfermedad_detalle: e.target.value })) }), _jsx("small", { className: "muted", children: "Sale en la ficha t\u00E9cnica y en el QR del carnet." })] }), _jsx(ComboConAgregar, { label: "Nacionalidad", valor: form.nacionalidad ?? '', opciones: nacionalidades, onChange: (v) => setForm((f) => ({ ...f, nacionalidad: v.toUpperCase() })), hint: "Elige de la lista o agrega una nueva: queda guardada para la pr\u00F3xima." }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Tel\u00E9fono" }), _jsx("input", { className: "input", name: "p-telefono", defaultValue: form.telefono ?? '', placeholder: "0412-1234567", inputMode: "tel" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Correo electr\u00F3nico" }), _jsx("input", { className: "input", name: "p-correo", type: "email", defaultValue: form.correo ?? '', placeholder: "nombre@gmail.com", inputMode: "email", autoCapitalize: "none", autoCorrect: "off", spellCheck: false }), _jsx("small", { className: "muted", children: "Es el correo del trabajador. Queda en la ficha; no es obligatorio." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Contacto de emergencia (nombre)" }), contactoLibre || !opcionesContacto.length ? (_jsx("input", { className: "input", value: form.contacto_emergencia ?? '', onChange: (e) => setForm((f) => ({ ...f, contacto_emergencia: e.target.value.toUpperCase() })), placeholder: "Ej. MAR\u00CDA P\u00C9REZ" })) : (_jsx(SearchSelect, { options: opcionesContacto, value: form.contacto_emergencia ?? '', onChange: (v) => setForm((f) => ({
                                                ...f,
                                                contacto_emergencia: v,
                                                contacto_emergencia_parentesco: parentescoDe(v) ?? f.contacto_emergencia_parentesco ?? null,
                                            })), placeholder: "Buscar en la carga familiar\u2026", emptyText: "No est\u00E1 en la carga familiar" })), !!opcionesContacto.length && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { marginTop: '.3rem' }, onClick: () => setContactoLibre((v) => !v), children: contactoLibre ? '↩ Elegir de la carga familiar' : '✎ Es alguien de afuera' })), _jsx("small", { className: "muted", children: opcionesContacto.length
                                                ? 'Se busca en la carga familiar de esta persona.'
                                                : 'Carga la carga familiar más abajo y aparecen aquí para elegir.' })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Parentesco del contacto" }), _jsxs("select", { className: "input", value: form.contacto_emergencia_parentesco ?? '', onChange: (e) => setForm((f) => ({
                                                ...f,
                                                contacto_emergencia_parentesco: (e.target.value || null),
                                            })), children: [_jsx("option", { value: "", children: "Sin indicar" }), PARENTESCOS.map((p) => _jsx("option", { value: p.valor, children: p.label }, p.valor))] }), _jsx("small", { className: "muted", children: "Se completa solo al elegir a alguien de la carga familiar." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Tel\u00E9fono de emergencia" }), _jsx("input", { className: "input", name: "p-telefono-emergencia", defaultValue: form.telefono_emergencia ?? '', placeholder: "0414-7654321", inputMode: "tel" })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Direcci\u00F3n general (resumen)" }), _jsx("input", { className: "input", name: "p-direccion", defaultValue: form.direccion ?? '', placeholder: "Ciudad, sector, calle\u2026 (si la dejas vac\u00EDa se arma sola con el domicilio detallado de abajo)" })] })] }), _jsx(CamposFichaNominaBancaria, { value: fichaNomina, onChange: (parcial) => setFichaNomina((prev) => ({ ...prev, ...parcial })) }), _jsx("div", { className: "divider" }), _jsx("div", { className: "card-title", style: { marginBottom: '.5rem' }, children: "\uD83C\uDF93 Instrucci\u00F3n y experiencia" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Grado de instrucci\u00F3n" }), _jsx("div", { style: { display: 'flex', gap: '.8rem', flexWrap: 'wrap', padding: '.35rem 0' }, children: GRADOS.map((g) => (_jsxs("label", { style: { display: 'inline-flex', alignItems: 'center', gap: '.35rem', cursor: 'pointer', fontWeight: 400 }, children: [_jsx("input", { type: "checkbox", checked: form.grado_instruccion === g.value, onChange: (e) => setForm((f) => ({
                                                            ...f,
                                                            grado_instruccion: e.target.checked ? g.value : null,
                                                            titulo_obtenido: e.target.checked ? f.titulo_obtenido : '',
                                                        })) }), _jsx("span", { className: "mono muted", children: g.codigo }), " ", g.label] }, g.value))) }), _jsx("small", { className: "muted", children: "Es una sola: marcar otra desmarca la anterior. El n\u00FAmero es el c\u00F3digo oficial del banco (01 Primaria, 02 Bachiller, 05 Universitario); los 7 niveles completos est\u00E1n en Cat\u00E1logos." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "T\u00EDtulo obtenido" }), _jsx("input", { className: "input", value: form.titulo_obtenido ?? '', disabled: !form.grado_instruccion, placeholder: "Ej. T.S.U. EN ELECTRICIDAD", onChange: (e) => setForm((f) => ({ ...f, titulo_obtenido: e.target.value.toUpperCase() })) }), _jsx("small", { className: "muted", children: "Se habilita al marcar un grado." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00DAltimo trabajo (empresa)" }), _jsx("input", { className: "input", value: form.trabajo_anterior_empresa ?? '', placeholder: "D\u00F3nde estuvo antes", onChange: (e) => setForm((f) => ({ ...f, trabajo_anterior_empresa: e.target.value.toUpperCase() })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Cargo que ocupaba" }), _jsx("input", { className: "input", value: form.trabajo_anterior_cargo ?? '', placeholder: "Ej. OPERADOR DE MAQUINARIA", onChange: (e) => setForm((f) => ({ ...f, trabajo_anterior_cargo: e.target.value.toUpperCase() })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00BFCu\u00E1nto dur\u00F3?" }), _jsx("input", { className: "input", value: form.trabajo_anterior_duracion ?? '', placeholder: "Ej. 2 A\u00D1OS Y 3 MESES", onChange: (e) => setForm((f) => ({ ...f, trabajo_anterior_duracion: e.target.value.toUpperCase() })) }), _jsx("small", { className: "muted", children: "En palabras: es lo que la persona recuerda." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00DAltimo sueldo (USD)" }), _jsx("input", { className: "input", type: "number", min: 0, step: "0.01", value: form.trabajo_anterior_sueldo ?? '', placeholder: "0,00", onChange: (e) => setForm((f) => ({
                                                ...f,
                                                trabajo_anterior_sueldo: e.target.value === '' ? null : Number(e.target.value),
                                            })) }), _jsx("small", { className: "muted", children: "Vac\u00EDo no es lo mismo que cero: d\u00E9jalo vac\u00EDo si no lo dijo." })] })] }), _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.35rem' }, children: ["\uD83D\uDCC7 El ", _jsx("strong", { children: "tel\u00E9fono" }), " y el ", _jsx("strong", { children: "contacto de emergencia" }), " se incluyen en el ", _jsx("strong", { children: "QR del carnet" }), " (bot\u00F3n \uD83E\uDEAA en la lista)."] }), _jsx("div", { className: "divider" }), _jsx("div", { className: "card-title", style: { marginBottom: '.5rem' }, children: "\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC66 Carga familiar" }), _jsx(CargaFamiliarPersona, { personalId: editId, canWrite: canWrite, pendientes: editId ? undefined : famPendientes, onPendientes: setFamPendientes, onCambio: cargarFamiliares }), _jsx("div", { className: "divider" }), _jsx("div", { className: "card-title", style: { marginBottom: '.5rem' }, children: "\uD83C\uDFE6 Datos bancarios" }), _jsx(DatosBancariosPersona, { personalId: editId, canWrite: canWrite }), _jsx("div", { className: "divider" }), _jsx("div", { className: "card-title", style: { marginBottom: '.5rem' }, children: "\uD83D\uDCCE Documentaci\u00F3n" }), _jsx(DocumentacionPersona, { personalId: editId, canWrite: canWrite, pendientes: docsPendientes, onPendiente: elegirDocPendiente, onCambio: cargarDocs, compacto: true, esChofer: esCargoDeChofer(form) }), _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.5rem' }, children: ["El sueldo base es ", _jsx("strong", { children: "mensual" }), "; la quincena = 15 d\u00EDas (mitad). Queda guardado para precargar la n\u00F3mina. Cada cambio posterior ", _jsx("strong", { children: "lleva motivo" }), " y queda en el ", _jsx("strong", { children: "historial de sueldo" }), " (bot\u00F3n \uD83D\uDCB5 en la lista)."] })] }) })), fichaPersona && (_jsx(FichaTecnicaPersonal, { persona: fichaPersona, onClose: () => setFichaPersona(null), onEditar: canWrite ? () => { const p = fichaPersona; setFichaPersona(null); editar(p); } : undefined })), docsPersona && (_jsx(Modal, { title: `Documentación · ${docsPersona.nombre} ${docsPersona.apellido ?? ''}`.trim(), size: "md", onClose: () => setDocsPersona(null), footer: _jsx("button", { className: "btn btn-ghost", onClick: () => setDocsPersona(null), children: "Cerrar" }), children: _jsx(DocumentacionPersona, { personalId: docsPersona.id, canWrite: canWrite, onCambio: cargarDocs, esChofer: esCargoDeChofer(docsPersona) }) })), sueldoPersona && (_jsx(HistorialSueldoModal, { persona: sueldoPersona, canWrite: canWrite, isAdmin: isAdmin, onClose: () => setSueldoPersona(null), onCambio: () => { void recargar(); } })), cargoPersona && (_jsx(HistorialCargoModal, { persona: cargoPersona, canWrite: canWrite, isAdmin: isAdmin, cargos: cargos, departamentos: departamentos, actorName: appUser?.nombre ?? null, onClose: () => setCargoPersona(null), onCambio: () => { void recargar(); } })), exportando && (_jsx(ExportarPersonalModal, { personas: visibles, total: lista.length, empresa: empresa, familiaresMap: familiares, titulo: `Personal · ${labelEmpresa(empresa)}`, onClose: () => setExportando(false) })), directorio && (_jsx(DirectorioFotosModal, { personas: visibles, empresa: empresa, filtro: filtrando ? `con filtros (${visibles.length} de ${lista.length})` : null, onClose: () => setDirectorio(false) })), histPersona && _jsx(HistoricoPersonaModal, { persona: histPersona, onClose: () => setHistPersona(null) }), carnetPersona && _jsx(CarnetModal, { persona: carnetPersona, canWrite: canWrite, onClose: () => setCarnetPersona(null), onFotoCambio: () => void recargar() }), constanciaPersona && _jsx(ConstanciaModal, { persona: constanciaPersona, onClose: () => setConstanciaPersona(null) }), confirmarQuitarFoto && (_jsx(ConfirmDialog, { title: "Quitar la foto", danger: true, confirmText: "S\u00ED, quitar la foto", message: _jsxs(_Fragment, { children: ["La foto se ", _jsx("strong", { children: "borra del servidor" }), ". Si despu\u00E9s hace falta para el carnet o la ficha, hay que volver a subirla."] }), preview: _jsx(VistaPrevia, { titulo: "Se va a borrar esta foto", foto: fotoPreview ? _jsx("img", { className: "confirm-preview-foto", src: fotoPreview, alt: "Foto que se va a borrar" }) : undefined, children: _jsx(Dato, { label: "Persona", children: `${form.nombre} ${form.apellido ?? ''}`.trim() || undefined }) }), onConfirm: () => { void quitarFotoForm(); }, onCancel: () => setConfirmarQuitarFoto(false) })), transferir && _jsx(TransferirEmpresaModal, { persona: transferir, onClose: () => setTransferir(null), onHecho: () => void recargar() }), estadoPersona && (_jsx(EstadoPersonalModal, { persona: estadoPersona, actor: actor, onClose: () => setEstadoPersona(null), onHecho: () => void recargar() })), porBorrar && (_jsx(ConfirmDialog, { title: "Eliminar a esta persona", danger: true, confirmText: "Eliminar definitivamente", requireText: textoParaBorrar, message: _jsxs(_Fragment, { children: ["Esto ", _jsx("strong", { children: "no se puede deshacer" }), ": la ficha se borra de la base junto con todo lo que cuelga de ella. Si lo que quieres es que deje de aparecer en la n\u00F3mina, ", _jsx("strong", { children: "desactivala" }), " (bot\u00F3n \u23F8) en vez de borrarla."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a eliminar", foto: fotoPorBorrar ? _jsx("img", { className: "confirm-preview-foto", src: fotoPorBorrar, alt: `Foto de ${porBorrar.nombre}` }) : undefined, pie: _jsxs("div", { className: "aviso danger", style: { marginTop: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsxs("div", { children: [estadoResumen === 'cargando' && _jsx(_Fragment, { children: "Calculando\u2026" }), estadoResumen === 'error' && (_jsxs(_Fragment, { children: ["No se pudo contar el detalle. De todos modos, junto con la persona se borran ", _jsx("strong", { children: "sus documentos, su carga familiar, su historial de sueldo, sus anticipos y sus registros administrativos" }), "."] })), estadoResumen === 'listo' && (cascada.length > 0 ? (_jsxs(_Fragment, { children: [_jsx("strong", { children: "Se borra tambi\u00E9n:" }), _jsx("ul", { style: { margin: '.25rem 0 0', paddingLeft: '1.1rem' }, children: cascada.map((t) => _jsx("li", { children: t }, t)) })] })) : (_jsx(_Fragment, { children: "No tiene documentos, carga familiar, historial de sueldo, anticipos ni registros administrativos: se borra solo la ficha." }))), _jsxs("div", { style: { marginTop: '.4rem' }, children: ["Los ", _jsx("strong", { children: "renglones de n\u00F3mina no se borran" }), resumenBorrado && resumenBorrado.renglones_nomina > 0 ? ` (${resumenBorrado.renglones_nomina})` : '', ":", ' ', "los pagos ya hechos quedan, solo dejan de estar ligados a la persona."] })] })] }), children: [_jsx(Dato, { label: "Nombre", children: `${porBorrar.nombre} ${porBorrar.apellido ?? ''}`.trim() || undefined }), _jsx(Dato, { label: "C\u00E9dula", children: porBorrar.cedula || undefined }), _jsx(Dato, { label: "Cargo", children: porBorrar.cargo || undefined }), _jsx(Dato, { label: "Departamento", children: porBorrar.departamento || undefined }), _jsx(Dato, { label: "Fecha de ingreso", children: porBorrar.fecha_ingreso ? date(porBorrar.fecha_ingreso) : undefined }), _jsx(Dato, { label: "Sueldo base", children: Number(porBorrar.sueldo_base) > 0 ? _jsx("strong", { className: "mono", children: money(porBorrar.sueldo_base) }) : undefined })] }), onConfirm: () => { void borrar(porBorrar); }, onCancel: () => setPorBorrar(null) }))] }));
}
function TarjetaRrhh({ titulo, valor, tono, marcada, onClick, ayuda }) {
    const clase = `tira${tono === 'alerta' ? ' warning' : ''}${marcada ? ' marcada' : ''}`;
    const cuerpo = (_jsxs(_Fragment, { children: [_jsx("div", { className: "tira-titulo", children: titulo }), _jsx("div", { className: "tira-valor mono", style: tono === 'ok' ? { color: 'var(--success)' } : undefined, children: valor })] }));
    if (!onClick)
        return _jsx("div", { className: clase, title: ayuda, children: cuerpo });
    return (_jsx("button", { type: "button", className: clase, "aria-pressed": !!marcada, title: ayuda, onClick: onClick, children: cuerpo }));
}
function ConstanciaModal({ persona, onClose }) {
    const [dirigidoA, setDirigidoA] = useState('');
    const [lugar, setLugar] = useState(identidadEmpresa(persona.empresa).ciudad);
    const [incluirSalario, setIncluirSalario] = useState(Number(persona.sueldo_base) > 0);
    const [firmante, setFirmante] = useState('orlando');
    const [generando, setGenerando] = useState(false);
    const faltan = [
        !persona.cedula ? 'cédula' : '',
        !persona.cargo ? 'cargo' : '',
        !persona.fecha_ingreso ? 'fecha de ingreso' : '',
    ].filter(Boolean);
    async function generar() {
        setGenerando(true);
        try {
            await descargarConstanciaTrabajoPdf({ persona, dirigidoA, lugar, incluirSalario, firmante });
            onClose();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar la constancia', 'error');
        }
        finally {
            setGenerando(false);
        }
    }
    return (_jsxs(Modal, { title: `Constancia de trabajo · ${persona.nombre} ${persona.apellido ?? ''}`.trim(), size: "md", onClose: () => { if (!generando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: generando, children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", onClick: () => void generar(), disabled: generando, children: generando ? 'Generando…' : '📄 Generar (vista previa)' })] }), children: [_jsxs("div", { className: "muted", style: { fontSize: '.85rem', marginBottom: '.7rem' }, children: ["Carta formal que hace constar que ", _jsxs("strong", { children: [persona.nombre, " ", persona.apellido] }), " presta servicios en la empresa: cargo", persona.departamento ? ', departamento' : '', ", fecha de ingreso y (opcional) el salario."] }), faltan.length > 0 && (_jsxs("div", { className: "aviso warning", style: { marginBottom: '.7rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0\uFE0F" }), _jsxs("div", { children: ["A esta persona le falta cargar: ", _jsx("strong", { children: faltan.join(', ') }), ". La constancia se genera igual (con \u00AB\u2014\u00BB), pero conviene completarla en ", _jsx("strong", { children: "\u270E Editar" }), " para que quede formal."] })] })), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Dirigida a (opcional)" }), _jsx("input", { className: "input", value: dirigidoA, onChange: (e) => setDirigidoA(e.target.value), placeholder: "Sin destinatario (d\u00E9jalo vac\u00EDo para no escribir ninguno)" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Lugar de expedici\u00F3n" }), _jsx("input", { className: "input", value: lugar, onChange: (e) => setLugar(e.target.value), placeholder: identidadEmpresa(persona.empresa).ciudad })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Firma al pie" }), _jsxs("select", { className: "select", value: firmante, onChange: (e) => setFirmante(e.target.value), children: [_jsx("option", { value: "orlando", children: "Presidencia \u00B7 Presidente" }), _jsx("option", { value: "rrhh", children: "Jefa de Recursos Humanos \u00B7 firma a mano" }), _jsx("option", { value: "leydis", children: "Administración \u00B7 Jefa de Administraci\u00F3n" }), _jsx("option", { value: "gerente", children: "Gerencia \u00B7 Gerente General" }), _jsx("option", { value: "ninguna", children: "Sin firma (l\u00EDnea para firmar a mano)" })] })] }), _jsxs("label", { style: { display: 'inline-flex', alignItems: 'center', gap: '.45rem', cursor: 'pointer', marginTop: '.3rem' }, children: [_jsx("input", { type: "checkbox", checked: incluirSalario, onChange: (e) => setIncluirSalario(e.target.checked) }), "Incluir el salario mensual ", Number(persona.sueldo_base) > 0 ? `(${money(persona.sueldo_base)} USD)` : '(sin sueldo cargado)'] })] }));
}
function FotoPersonaCard({ preview, tieneFoto, ocupada, pendiente, onElegir, onQuitar, onAjustar }) {
    const fileRef = useRef(null);
    return (_jsxs("div", { className: "card", style: { marginBottom: '.7rem', display: 'flex', gap: '.9rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("div", { style: {
                    width: 84, height: 104, borderRadius: 8, overflow: 'hidden', flexShrink: 0,
                    border: '2px solid var(--brand, #ff8a00)', background: 'var(--bg-soft, rgba(127,127,127,.08))',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }, children: preview
                    ? _jsx("img", { src: preview, alt: "Foto de la persona", style: { width: '100%', height: '100%', objectFit: 'cover' } })
                    : _jsx("span", { className: "muted", style: { fontSize: '1.8rem' }, children: "\uD83D\uDC64" }) }), _jsxs("div", { style: { flex: '1 1 220px' }, children: [_jsx("div", { style: { fontWeight: 700, marginBottom: '.2rem' }, children: "Foto" }), _jsxs("div", { className: "muted", style: { fontSize: '.76rem', marginBottom: '.45rem' }, children: ["Va en el frente del carnet. Imagen de hasta 5 MB; conviene vertical, tipo carnet.", pendiente && _jsxs(_Fragment, { children: [" ", _jsx("strong", { children: "Se sube al guardar el registro." })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsx("input", { ref: fileRef, type: "file", accept: "image/*", style: { display: 'none' }, onChange: (e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (file)
                                        onElegir(file);
                                } }), _jsx("button", { type: "button", className: "btn btn-sm btn-primary", disabled: ocupada, onClick: () => fileRef.current?.click(), children: ocupada ? 'Cargando…' : tieneFoto ? '🖼 Cambiar foto' : '🖼 Cargar foto' }), onAjustar && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: ocupada, onClick: onAjustar, title: "Elegir qu\u00E9 parte de la foto se ve en el carnet", children: "\uD83D\uDD0D Ajustar" })), tieneFoto && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, disabled: ocupada, onClick: onQuitar, children: "\uD83D\uDDD1 Quitar" }))] })] })] }));
}
function CarnetModal({ persona, canWrite, onClose, onFotoCambio }) {
    const [fotoPath, setFotoPath] = useState(persona.foto_path ?? null);
    const [tema, setTema] = useState('claro');
    const [frente, setFrente] = useState(null);
    const [reverso, setReverso] = useState(null);
    const [error, setError] = useState(null);
    const [subiendo, setSubiendo] = useState(false);
    const [fotoData, setFotoData] = useState(null);
    const [confirmarQuitar, setConfirmarQuitar] = useState(false);
    const fileRef = useRef(null);
    useEffect(() => {
        let cancel = false;
        setFrente(null);
        setReverso(null);
        setError(null);
        setFotoData(null);
        (async () => {
            try {
                const foto = fotoPath ? await fotoPersonalDataUrl(fotoPath).catch(() => null) : null;
                if (!cancel)
                    setFotoData(foto);
                const [f, r] = await Promise.all([
                    generarCarnetPersonalDataUrl({ ...persona, foto_path: fotoPath }, foto, tema),
                    generarCarnetReversoDataUrl(tema, persona.empresa),
                ]);
                if (!cancel) {
                    setFrente(f);
                    setReverso(r);
                }
            }
            catch (e) {
                if (!cancel)
                    setError(e instanceof Error ? e.message : 'No se pudo generar el carnet');
            }
        })();
        return () => { cancel = true; };
    }, [persona, fotoPath, tema]);
    function descargar(dataUrl, cara) {
        if (!dataUrl)
            return;
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = nombreArchivoCarnet(persona, cara, tema);
        document.body.appendChild(a);
        a.click();
        a.remove();
    }
    async function onElegirFoto(e) {
        const file = e.target.files?.[0];
        if (file)
            e.target.value = '';
        if (!file)
            return;
        setSubiendo(true);
        setError(null);
        try {
            const nuevo = await subirFotoPersonal(persona.id, file, fotoPath);
            setFotoPath(nuevo);
            onFotoCambio();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo subir la foto');
        }
        finally {
            setSubiendo(false);
        }
    }
    async function quitarFoto() {
        setConfirmarQuitar(false);
        if (!fotoPath)
            return;
        setSubiendo(true);
        setError(null);
        try {
            await borrarFotoPersonal(persona.id, fotoPath);
            setFotoPath(null);
            onFotoCambio();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo quitar la foto');
        }
        finally {
            setSubiendo(false);
        }
    }
    const imgStyle = {
        width: 240, maxWidth: '100%', height: 'auto', borderRadius: 12,
        boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)',
    };
    return (_jsxs(Modal, { title: `Carnet · ${persona.nombre} ${persona.apellido}`, size: "lg", onClose: onClose, footer: _jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), children: [error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] }), canWrite && (_jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '.8rem' }, children: [_jsx("input", { ref: fileRef, type: "file", accept: "image/*", style: { display: 'none' }, onChange: onElegirFoto }), _jsx("button", { className: "btn btn-sm btn-primary", disabled: subiendo, onClick: () => fileRef.current?.click(), children: subiendo ? 'Subiendo…' : fotoPath ? '🖼 Cambiar foto' : '🖼 Añadir foto' }), fotoPath && _jsx("button", { className: "btn btn-sm btn-danger", disabled: subiendo, onClick: () => setConfirmarQuitar(true), children: "\uD83D\uDDD1 Quitar foto" }), _jsx("span", { className: "muted", style: { fontSize: '.76rem' }, children: "La foto va en el frente del carnet. M\u00E1x. 5 MB." })] })), _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '.8rem' }, children: [_jsx("span", { className: "muted", style: { fontSize: '.76rem', fontWeight: 700 }, children: "VERSI\u00D3N" }), TEMAS_CARNET.map((t) => (_jsxs("button", { type: "button", className: `btn btn-sm ${tema === t.valor ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setTema(t.valor), children: [t.valor === 'oscuro' ? '⬛' : '⬜', " ", t.etiqueta] }, t.valor)))] }), _jsxs("div", { style: { display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }, children: [_jsxs("div", { style: { textAlign: 'center' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.75rem', marginBottom: '.3rem', fontWeight: 700 }, children: "FRENTE" }), frente ? _jsx("img", { src: frente, alt: "Frente del carnet", style: imgStyle }) : _jsx("p", { className: "muted", children: "Generando\u2026" }), _jsx("div", { style: { marginTop: '.4rem' }, children: _jsx("button", { className: "btn btn-sm btn-ghost", disabled: !frente, onClick: () => descargar(frente, 'frente'), children: "\u2B07 Frente (PNG)" }) })] }), _jsxs("div", { style: { textAlign: 'center' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.75rem', marginBottom: '.3rem', fontWeight: 700 }, children: "REVERSO" }), reverso ? _jsx("img", { src: reverso, alt: "Reverso del carnet", style: imgStyle }) : _jsx("p", { className: "muted", children: "Generando\u2026" }), _jsx("div", { style: { marginTop: '.4rem' }, children: _jsx("button", { className: "btn btn-sm btn-ghost", disabled: !reverso, onClick: () => descargar(reverso, 'reverso'), children: "\u2B07 Reverso (PNG)" }) })] })] }), _jsx("div", { style: { textAlign: 'center', marginTop: '.9rem' }, children: _jsx("button", { className: "btn btn-primary", disabled: !frente || !reverso, onClick: () => { if (frente)
                        void descargarCarnetPdf(frente, reverso, nombreArchivoCarnet(persona, 'frente', tema).replace('_frente_', '_').replace(/\.png$/, '.pdf')); }, children: "\uD83D\uDDA8 PDF para imprimir (54 \u00D7 86 mm)" }) }), _jsxs("p", { className: "muted", style: { fontSize: '.78rem', marginTop: '.6rem', textAlign: 'center' }, children: ["Medida real del carnet: 54 \u00D7 86 mm \u00B7 300 DPI (638 \u00D7 1016 px). El PDF trae una hoja por cara, ya a esa medida:", ' ', "al imprimir, elige ", _jsx("strong", { children: "\u00ABTama\u00F1o real\u00BB / escala 100 %" }), " (no \u00ABAjustar a la p\u00E1gina\u00BB).", !persona.telefono && !persona.contacto_emergencia && ' Carga el teléfono y el contacto de emergencia (✎ Editar) para que el QR los incluya.'] }), confirmarQuitar && (_jsx(ConfirmDialog, { title: "Quitar la foto", danger: true, confirmText: "S\u00ED, quitar la foto", message: _jsxs(_Fragment, { children: ["La foto se ", _jsx("strong", { children: "borra del servidor" }), " y el carnet pasa a generarse sin ella. Si despu\u00E9s hace falta, hay que volver a subirla."] }), preview: _jsx(VistaPrevia, { titulo: "Se va a borrar esta foto", foto: fotoData ? _jsx("img", { className: "confirm-preview-foto", src: fotoData, alt: "Foto que se va a borrar" }) : undefined, children: _jsx(Dato, { label: "Persona", children: `${persona.nombre} ${persona.apellido ?? ''}`.trim() || undefined }) }), onConfirm: () => { void quitarFoto(); }, onCancel: () => setConfirmarQuitar(false) }))] }));
}
function ComboConAgregar({ label, valor, opciones, onChange, hint }) {
    const [agregando, setAgregando] = useState(false);
    const nuevoRef = useRef(null);
    const opts = valor && !opciones.includes(valor) ? [valor, ...opciones] : opciones;
    function confirmar() {
        const v = (nuevoRef.current?.value ?? '').trim();
        if (v)
            onChange(v);
        setAgregando(false);
    }
    return (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: label }), agregando ? (_jsxs("div", { style: { display: 'flex', gap: '.3rem' }, children: [_jsx("input", { className: "input", autoFocus: true, name: "combo-nuevo", ref: nuevoRef, defaultValue: "", autoComplete: "off", placeholder: `Nuevo ${label.toLowerCase()}…`, onBlur: confirmar, onKeyDown: (e) => { if (e.key === 'Enter') {
                            e.preventDefault();
                            confirmar();
                        } if (e.key === 'Escape')
                            setAgregando(false); } }), _jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: confirmar, title: "Agregar", children: "\u2713" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setAgregando(false), title: "Cancelar", children: "\u2715" })] })) : (_jsxs("select", { className: "select", value: valor, onChange: (e) => { if (e.target.value === '__nuevo__')
                    setAgregando(true);
                else
                    onChange(e.target.value); }, children: [_jsx("option", { value: "", children: "\u2014 elegir \u2014" }), opts.map((o) => _jsx("option", { value: o, children: o }, o)), _jsx("option", { value: "__nuevo__", children: "+ Agregar nuevo\u2026" })] })), hint && _jsx("small", { className: "muted", children: hint })] }));
}
function HistoricoPersonaModal({ persona, onClose }) {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        listHistoricoPersona(persona.id).then(setRows).catch(() => setRows([])).finally(() => setLoading(false));
    }, [persona.id]);
    const pagados = rows.filter((r) => r.estado === 'pagada');
    const totalPagado = pagados.reduce((a, r) => a + (Number(r.neto_usd) || 0), 0);
    return (_jsxs(Modal, { title: `Histórico de pagos · ${persona.nombre} ${persona.apellido}`, size: "lg", onClose: onClose, footer: _jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), children: [_jsxs("div", { className: "muted", style: { marginBottom: '.5rem', fontSize: '.85rem' }, children: [pagados.length, " pago(s) \u00B7 Total pagado ", _jsx("strong", { className: "mono", children: money(totalPagado) })] }), _jsx("div", { className: "table-wrap", style: { maxHeight: 380, overflowY: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "N\u00F3mina" }), _jsx("th", { children: "Per\u00EDodo" }), _jsx("th", { style: { textAlign: 'right' }, children: "D\u00EDas" }), _jsx("th", { style: { textAlign: 'right' }, children: "Neto" }), _jsx("th", { style: { textAlign: 'center' }, children: "Estado" }), _jsx("th", { children: "Pagada" })] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 6, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && !rows.length && _jsx("tr", { children: _jsx("td", { colSpan: 6, children: _jsx(EmptyState, { message: "Sin pagos registrados" }) }) }), !loading && rows.map((r) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", children: r.periodo?.codigo ?? '—' }), _jsx("td", { className: "muted", children: r.periodo?.periodo_desde ? `${date(r.periodo.periodo_desde)} → ${date(r.periodo.periodo_hasta)}` : '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: r.dias_trabajados }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(r.neto_usd) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("span", { className: "badge", style: { color: r.estado === 'pagada' ? 'var(--success)' : 'var(--warning)' }, children: r.estado === 'pagada' ? 'Pagada' : 'Por pagar' }) }), _jsx("td", { className: "muted", children: r.pagada_en ? dateTime(r.pagada_en) : '—' })] }, r.id)))] })] }) })] }));
}
