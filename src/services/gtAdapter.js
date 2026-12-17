import React, { useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient';
export { supabase };
export let EMPRESA_NOMBRE = '',
  EMPRESA_RIF = '',
  EMPRESA_DOMICILIO = '',
  EMPRESA_EMAIL = '';
let source;
export const empresaActual = () => source.sede.empresa;
let account, guardar, permisos, navegar;
export function conectar(x, session, save, access, go) {
  account = session;
  guardar = save;
  permisos = access;
  navegar = go;
  source = x;
  const e = x.sede.empresa;
  EMPRESA_NOMBRE = e.razonSocial;
  EMPRESA_RIF = e.rif;
  EMPRESA_DOMICILIO = e.domicilioFiscal;
  EMPRESA_EMAIL = e.email;
}
export const list = async () =>
  leer(supabase.from('sd_gt_proveedores').select('*').eq('empresa_id', empresaActual().id).order('razon_social'));
export async function update(id, patch) {
  const { data, error } = await supabase
    .from('sd_gt_proveedores')
    .update({ razon_social: patch.razon_social, rif: patch.rif })
    .eq('id', id)
    .eq('empresa_id', source.sede.empresaId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export const diaVE = (v) =>
  !v
    ? ''
    : /^\d{4}-\d\d-\d\d$/.test(v)
      ? v
      : new Date(v).toLocaleDateString('sv-SE', { timeZone: 'America/Caracas' });
export const hoyVE = () => diaVE(new Date());
export async function getTasaUsdDeFecha(fecha) {
  const { data, error } = await supabase
    .from('sd_gt_tasas')
    .select('tasa')
    .eq('fecha_vigencia', fecha)
    .maybeSingle();
  if (error) throw error;
  return data?.tasa ?? null;
}
export function useRealtime(tablas, callback, { enabled = true } = {}) {
  const ref = useRef(callback);
  ref.current = callback;
  const key = tablas.join(',');
  useEffect(() => {
    if (!enabled) return;
    const refresh = () => ref.current();
    const channel = supabase.channel('libro-' + crypto.randomUUID());
    for (const table of key.split(',').filter((t) => t.startsWith('retenc')))
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, refresh);
    channel.subscribe();
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      void supabase.removeChannel(channel);
    };
  }, [key, enabled]);
}
export const previewPdf = (doc, name) => doc.save(name);
export const previewArchivo = (url) => window.open(url, '_blank', 'noopener,noreferrer');
export function previewExcelArchivo(bytes, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export const enlaceWhatsappInteligente = (msg) => 'https://wa.me/?text=' + encodeURIComponent(msg);
export const conEsperaOperacion = (_, run) => run();
export const etiquetaActividad = (a) => a.codigo + ' ' + a.descripcion;
export const notify = (message) => window.dispatchEvent(new CustomEvent('sd-fiscal', { detail: message }));
export function playNotificationSound() {
  if (!isModuloNotifActivo() || !window.AudioContext || !navigator.userActivation?.hasBeenActive) return;
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  gain.gain.value = 0.04;
  osc.frequency.value = 660;
  osc.connect(gain).connect(ctx.destination);
  osc.onended = () => void ctx.close();
  osc.start();
  osc.stop(ctx.currentTime + 0.1);
}
export const loadLogoPdfDataUrl = async () =>
  source.sede.empresa.logotipoUrl?.startsWith('data:image/') ? source.sede.empresa.logotipoUrl : null;
export const loadLogoPdfEmpresa = loadLogoPdfDataUrl;
export const dibujarLogoPdf = (doc, logo, x, y, w) => {
  if (logo) doc.addImage(logo, 'PNG', x, y, w, w / 2);
};

export const useSession = () => ({ user: account.profile });
export function usePermissions() {
  const appUser = {
    ...account.profile,
    nombre: account.profile.nombre_completo,
    role: account.profile.roles?.clave,
  };
  function can(key, accion = 'lectura') {
    if (account.admin) return true;
    if (key === 'retenciones') return accion === 'lectura' ? permisos.ver : permisos.crear && permisos.editar;
    if (key === 'tesoreria') return permisos.tesoreria;
    return !!account.permissions[key]?.[accion === 'lectura' ? 'ver' : 'crear'];
  }
  return { can, appUser, isAdmin: account.admin, puedeVista: can, soloTelefono: false };
}
export const RUTA_TELEFONO = '/app/retenciones/telefono';
export function Link({ to, children, ...props }) {
  const movil = to === RUTA_TELEFONO;
  return React.createElement(
    'a',
    {
      ...props,
      href: movil ? '#fiscal-movil' : '#fiscal',
      onClick: (event) => {
        event.preventDefault();
        navegar(movil);
      },
    },
    children,
  );
}
async function leer(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}
export const listUsuarios = () => leer(supabase.from('sd_gt_usuarios').select('*'));
export const getDepartamentos = async (users) => [...new Set(users.map((u) => u.departamento).filter(Boolean))];
export const getTasaHoy = async () => ({ usd: await getTasaUsdDeFecha(hoyVE()) });
export const listCajasActivas = () =>
  leer(supabase.from('sd_gt_cajas').select('*').eq('empresa_id', empresaActual().id));
export async function insert(p) {
  const { id, estado } = await guardar('proveedor', {
    nombre: p.razon_social,
    rif: p.rif,
    telefono: p.telefono || 'Pendiente',
    direccion: p.direccion || 'Pendiente',
    diasCredito: 0,
  });
  source = estado;
  return (await list()).find((v) => v.id === id);
}
export function useActividadesEconomicas() {
  const [actividades, set] = useState([]);
  useEffect(() => {
    let vivo = true;
    leer(supabase.from('actividades_economicas').select('*').eq('activa', true).order('codigo'))
      .then((rows) => {
        if (vivo) set(rows);
      })
      .catch((e) => notify(e.message));
    return () => {
      vivo = false;
    };
  }, []);
  return { actividades };
}
export const skuVisible = (sku, vacio = '—') => (!sku || sku.startsWith('SPG-') ? vacio : sku);
export const labelCondicionPago = (c) => String(c || '').replaceAll('_', ' ');
export const fechaEnCaracas = diaVE;
export const formatoFechaCorta = (f) => diaVE(f).split('-').reverse().join('/');
export const bs = (n) =>
  'Bs ' + Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const usd = (n) => Number(n).toLocaleString('es-VE', { style: 'currency', currency: 'USD' });
const bucket = () => supabase.storage.from('sd-fiscal-comprobantes');
export async function subirImagenOrden(file) {
  const path = 'reintegros/' + crypto.randomUUID() + '-' + file.name.replace(/[^a-z0-9.]/gi, '_');
  await leer(bucket().upload(path, file));
  return path;
}
export const getImagenOrdenSignedUrl = async (path) => (await leer(bucket().createSignedUrl(path, 600))).signedUrl;
export const estadoPermisoNotif = () =>
  typeof Notification === 'undefined' ? 'no-soportado' : Notification.permission;
export const isModuloNotifActivo = () => account?.profile?.preferencias?.notifModulos?.fiscal !== false;
export const isPushHabilitado = () => estadoPermisoNotif() === 'granted' && isModuloNotifActivo();
export const activarNotificaciones = async () => ({
  ok: typeof Notification !== 'undefined' && (await Notification.requestPermission()) === 'granted',
});
export const normalizarRutaPush = () => location.pathname + '#fiscal';
export const registrarServiceWorkerPush = async () => navigator.serviceWorker?.getRegistration();
export async function emitirWebPush({ title, body }) {
  if (!isPushHabilitado()) return false;
  const worker = await registrarServiceWorkerPush();
  if (worker) await worker.showNotification(title, { body });
  else new Notification(title, { body });
  return true;
}
export async function cargarOrdenesEsperandoReintegro() {
  const data = await leer(
    supabase
      .from('retencion_reintegros')
      .select('*')
      .eq('estado', 'pendiente')
      .not('orden_id', 'is', null)
      .eq('empresa_id', empresaActual().id),
  );
  return data.map((r) => ({
    ...r.datos,
    id: r.id,
    empresaId: r.empresa_id,
    ordenId: r.orden_id,
    montoBs: r.monto_bs,
    montoUsd: r.monto_usd,
  }));
}
