// ============================================================================
// SD-BIZ-CONTROL — SERVICIO DE MENSAJERÍA INTELIGENTE WHATSAPP (ESTÁNDAR GT)
// Compatible con navegación móvil (navigator.share) y PC (web.whatsapp.com)
// Sin corrupción de emojis UTF-8 multibyte
// ============================================================================

/** Quita el selector invisible U+FE0F que Meta/WhatsApp a veces corrompe */
export function sinSelectorDeEmoji(texto: string): string {
  return texto.replace(/\uFE0F/g, '');
}

/** Enlace directo para móviles */
export function enlaceWhatsappMovil(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(sinSelectorDeEmoji(texto))}`;
}

/** Enlace directo a WhatsApp Web en PC (evita pasarela intermedia wa.me) */
export function enlaceWhatsappWeb(texto: string): string {
  return `https://web.whatsapp.com/send?text=${encodeURIComponent(sinSelectorDeEmoji(texto))}`;
}

/**
 * Enlace inteligente según dispositivo:
 * En teléfonos móviles abre la app nativa instalada.
 * En PC abre directamente WhatsApp Web.
 */
export function enlaceWhatsappInteligente(texto: string): string {
  const esMovil = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  return esMovil ? enlaceWhatsappMovil(texto) : enlaceWhatsappWeb(texto);
}

/**
 * Envío mediante API nativa navigator.share en móviles o apertura de pestaña
 */
export async function compartirPorWhatsapp(texto: string): Promise<boolean> {
  const textoLimpio = sinSelectorDeEmoji(texto);
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ text: textoLimpio });
      return true;
    } catch (e: any) {
      if (e?.name === 'AbortError') return false;
    }
  }
  // En PC o fallback
  const url = enlaceWhatsappInteligente(textoLimpio);
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

/**
 * Formateador de Reporte Rápido para WhatsApp
 */
export function generarMensajeReporteDiario(params: {
  empresaNombre: string;
  fecha: string;
  tasaBCV: number;
  totalVentasUSD: number;
  totalVentasVES: number;
  totalCobradoUSD: number;
  totalFacturas: number;
  alertasPendientes: number;
}): string {
  return `*📊 SD BIZ CONTROL · REPORTE EJECUTIVO DIARIO*
🏢 *Empresa:* ${params.empresaNombre}
📅 *Fecha:* ${params.fecha}
💵 *Tasa Oficial BCV:* Bs. ${params.tasaBCV.toLocaleString('es-VE', { minimumFractionDigits: 4 })}

━━━━━━━━━━━━━━━━━━━━━
*📈 RESUMEN DE OPERACIONES:*
• *Facturas Emitidas:* ${params.totalFacturas}
• *Ventas Totales (USD):* $${params.totalVentasUSD.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
• *Ventas Totales (Bs.):* Bs. ${params.totalVentasVES.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
• *Cobranza Efectiva:* $${params.totalCobradoUSD.toLocaleString('es-VE', { minimumFractionDigits: 2 })}

🔔 *Alertas Activas:* ${params.alertasPendientes} casos pendientes.
━━━━━━━━━━━━━━━━━━━━━
_Generado automáticamente desde SD BIZ CONTROL ERP_`;
}
