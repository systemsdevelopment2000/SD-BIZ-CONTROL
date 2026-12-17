import { useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';
export { supabase };
export let EMPRESA_NOMBRE = '',
  EMPRESA_RIF = '',
  EMPRESA_DOMICILIO = '',
  EMPRESA_EMAIL = '';
let source;
export const empresaActual = () => source.sede.empresa;
export function conectar(x) {
  source = x;
  const e = x.sede.empresa;
  EMPRESA_NOMBRE = e.razonSocial;
  EMPRESA_RIF = e.rif;
  EMPRESA_DOMICILIO = e.domicilioFiscal;
  EMPRESA_EMAIL = e.email;
}
export const list = async () =>
  source.proveedores.map((p) => ({
    ...p,
    razon_social: p.razonSocial,
    direccion: p.direccionFiscal,
    estado: 'activo',
  }));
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
export const usePermissions = () => ({ can: (key) => key === 'proveedores' || key === 'retenciones' });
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
export const useActividadesEconomicas = () => ({
  actividades: (source?.proveedores ?? [])
    .filter((x) => x.actividadEconomica)
    .map((x) => ({ codigo: x.codigo, descripcion: x.actividadEconomica })),
});
export const etiquetaActividad = (a) => a.codigo + ' ' + a.descripcion;
export const notify = (message) => window.dispatchEvent(new CustomEvent('sd-fiscal', { detail: message }));
export const playNotificationSound = () => {};
export const loadLogoPdfDataUrl = async () =>
  source.sede.empresa.logotipoUrl?.startsWith('data:image/') ? source.sede.empresa.logotipoUrl : null;
export const loadLogoPdfEmpresa = loadLogoPdfDataUrl;
export const dibujarLogoPdf = (doc, logo, x, y, w) => {
  if (logo) doc.addImage(logo, 'PNG', x, y, w, w / 2);
};
// Las órdenes de conciliación y el recordatorio de jornada pertenecen a GT.
export const cargarOrdenesEsperandoReintegro = async () => [];
export const BotonReporteDia = () => null;
