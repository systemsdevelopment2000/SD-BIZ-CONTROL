import QRCode from 'qrcode';
import { recorteDeEncuadre } from './encuadreFoto.js';
import { identidadEmpresa, razonSocialTexto } from '#fiscal-producto';
import { loadLogoPdfEmpresa } from '#fiscal-producto';
import { lineasSaludQr } from './saludPersonal.js';
import { fechaCarnet } from './vigenciaCarnet.js';
export const CARNET_W = 638;
export const CARNET_H = 1016;
export const TEMAS_CARNET = [
    { valor: 'claro', etiqueta: 'Fondo blanco', sufijo: 'blanco' },
    { valor: 'oscuro', etiqueta: 'Fondo negro', sufijo: 'negro' },
];
export const PALETA_CARNET = {
    claro: { fondo: '#ffffff', marco: '#c49a1c', naranja: '#f28c00', texto: '#111111', puntos: '#2b2b2b', fotoVacia: '#eef1f5', gris: '#5f6672' },
    oscuro: { fondo: '#15171b', marco: '#d4a72c', naranja: '#f28c00', texto: '#f3f3f3', puntos: '#d0d0d0', fotoVacia: '#262a31', gris: '#9aa6b5' },
};
export const QR_OSCURO = '#111111';
const img = (archivo) => `${import.meta.env.BASE_URL}carnet/${archivo}`;
const LOGOS = {
    firma: img('firma.jpg'),
    goldenSello: img('golden-sello.jpg'),
    golden: '/logo.png',
};
const FUENTE = "Arial, 'Helvetica Neue', Helvetica, sans-serif";
export function enTitulo(texto) {
    const menores = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'da', 'do', 'dos']);
    return String(texto ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean)
        .map((w, i) => (i > 0 && menores.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ');
}
export function cedulaConPuntos(cedula) {
    const t = String(cedula ?? '').trim().toUpperCase();
    const m = /^([VEJGP])?\s*-?\s*([\d.]+)$/.exec(t);
    if (!m)
        return t;
    const num = m[2].replace(/\./g, '');
    const conPuntos = num.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return m[1] ? `${m[1]}-${conPuntos}` : conPuntos;
}
function cargarImg(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}
function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
function dibujarCover(ctx, img, x, y, w, h, encuadre) {
    const { sx, sy, sw, sh } = recorteDeEncuadre(img.width, img.height, w, h, encuadre);
    if (sw <= 0 || sh <= 0)
        return;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
const PARTICULAS = new Set([
    'DE', 'DEL', 'LA', 'LAS', 'LO', 'LOS', 'Y', 'DA', 'DAS', 'DO', 'DOS',
    'SAN', 'SANTA', 'VAN', 'VON', 'MC', 'MAC', 'SAINT', 'ST',
]);
export function primeraParte(texto) {
    const palabras = String(texto ?? '').trim().toUpperCase().split(/\s+/).filter(Boolean);
    if (!palabras.length)
        return '';
    const tomadas = [];
    for (const palabra of palabras) {
        tomadas.push(palabra);
        if (!PARTICULAS.has(palabra))
            break;
    }
    return tomadas.join(' ');
}
export function nombreParaCarnet(p) {
    return [primeraParte(p.nombre), primeraParte(p.apellido)].filter(Boolean).join(' ');
}
export function contenidoQrPersona(p, origen = typeof window !== 'undefined' ? window.location.origin : '') {
    if (p.carnet_token && origen)
        return `${origen}${import.meta.env.BASE_URL.replace(/\/$/, '')}/c/${p.carnet_token}`;
    return textoQrPersona(p);
}
export function textoQrPersona(p) {
    const nombre = `${p.nombre} ${p.apellido ?? ''}`.trim();
    const lineas = [
        identidadEmpresa(p.empresa).nombre,
        `Nombre: ${nombre}`,
        p.cedula ? `Cédula: ${p.cedula}` : '',
        p.cargo ? `Cargo: ${p.cargo}` : '',
        p.departamento ? `Departamento: ${p.departamento}` : '',
        p.telefono ? `Teléfono: ${p.telefono}` : '',
        p.correo ? `Correo: ${p.correo}` : '',
        (p.contacto_emergencia || p.telefono_emergencia)
            ? `Emergencia: ${[p.contacto_emergencia, p.telefono_emergencia].filter(Boolean).join(' · ')}`
            : '',
        ...lineasSaludQr(p),
    ].filter(Boolean);
    return lineas.join('\n');
}
async function dibujarContain(ctx, src, x, y, w, h, tema = 'claro') {
    try {
        const im = await cargarImg(src);
        const pad = tema === 'oscuro' ? 8 : 0;
        const k = Math.min((w - pad * 2) / im.width, (h - pad * 2) / im.height);
        const dw = im.width * k;
        const dh = im.height * k;
        const dx = x + (w - dw) / 2;
        const dy = y + (h - dh) / 2;
        if (pad) {
            ctx.fillStyle = '#ffffff';
            roundRect(ctx, dx - pad, dy - pad, dw + pad * 2, dh + pad * 2, 12);
            ctx.fill();
        }
        ctx.drawImage(im, dx, dy, dw, dh);
    }
    catch { }
}
function textoAjustado(ctx, texto, cx, y, maxW, size, min, maxLineas) {
    let t = size;
    ctx.font = `800 ${t}px ${FUENTE}`;
    let lineas = partirLineas(ctx, texto, maxW);
    while ((lineas.length > maxLineas || lineas.some((l) => ctx.measureText(l).width > maxW)) && t > min) {
        t -= 1;
        ctx.font = `800 ${t}px ${FUENTE}`;
        lineas = partirLineas(ctx, texto, maxW);
    }
    let yy = y;
    for (const l of lineas.slice(0, maxLineas)) {
        ctx.fillText(l, cx, yy);
        yy += t + 4;
    }
    return yy;
}
function fondoYMarco(ctx, pal) {
    ctx.fillStyle = pal.fondo;
    ctx.fillRect(0, 0, CARNET_W, CARNET_H);
    ctx.strokeStyle = pal.marco;
    ctx.lineWidth = 10;
    roundRect(ctx, 9, 9, CARNET_W - 18, CARNET_H - 18, 34);
    ctx.stroke();
}
function lienzo() {
    const canvas = document.createElement('canvas');
    canvas.width = CARNET_W;
    canvas.height = CARNET_H;
    const ctx = canvas.getContext('2d');
    if (!ctx)
        throw new Error('No se pudo crear el lienzo del carnet.');
    ctx.textBaseline = 'middle';
    return { canvas, ctx };
}
export async function generarCarnetPersonalDataUrl(p, fotoDataUrl, tema = 'claro') {
    const pal = PALETA_CARNET[tema];
    const { canvas, ctx } = lienzo();
    const cx = CARNET_W / 2;
    fondoYMarco(ctx, pal);
    const logoY = 38, logoH = 148;
    const logoEmpresa = p.empresa && p.empresa !== 'SD' ? await loadLogoPdfEmpresa(p.empresa).catch(() => LOGOS.golden) : LOGOS.golden;
    await dibujarContain(ctx, logoEmpresa, 66, logoY, CARNET_W - 132, logoH, tema);
    const fw = 236, fh = 290;
    const fx = (CARNET_W - fw) / 2;
    const fy = logoY + logoH + 32;
    ctx.save();
    roundRect(ctx, fx, fy, fw, fh, 6);
    ctx.fillStyle = pal.fotoVacia;
    ctx.fill();
    ctx.clip();
    if (fotoDataUrl) {
        try {
            const foto = await cargarImg(fotoDataUrl);
            dibujarCover(ctx, foto, fx, fy, fw, fh, p.foto_encuadre);
        }
        catch { }
    }
    else {
        ctx.fillStyle = 'rgba(90,102,117,0.40)';
        ctx.beginPath();
        ctx.arc(cx, fy + fh * 0.4, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, fy + fh * 1.02, 92, Math.PI, 0);
        ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = pal.naranja;
    ctx.lineWidth = 8;
    roundRect(ctx, fx - 4, fy - 4, fw + 8, fh + 8, 6);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.texto;
    const maxW = CARNET_W - 80;
    let y = fy + fh + 44;
    y = textoAjustado(ctx, nombreParaCarnet(p) || '—', cx, y, maxW, 36, 24, 2);
    y = textoAjustado(ctx, p.cedula ? `C.I. ${cedulaConPuntos(p.cedula)}` : 'C.I. —', cx, y + 2, maxW, 36, 24, 1);
    let ty = y + 12;
    const cargo = String(p.cargo ?? '').trim().toUpperCase();
    if (cargo)
        ty = textoAjustado(ctx, cargo, cx, ty, CARNET_W - 90, 30, 20, 2);
    const vence = fechaCarnet(p.carnet_vence);
    if (vence) {
        ctx.fillStyle = pal.gris;
        ty = textoAjustado(ctx, `Vigencia ${vence}`, cx, ty + 2, CARNET_W - 90, 26, 18, 1);
        ctx.fillStyle = pal.texto;
    }
    const qrAbajo = CARNET_H - 40;
    const qrSize = Math.max(140, Math.min(250, qrAbajo - (ty + 18)));
    const qrTop = qrAbajo - qrSize;
    const qrDataUrl = await QRCode.toDataURL(contenidoQrPersona(p), {
        errorCorrectionLevel: 'M', margin: 1, width: qrSize * 2,
        color: { dark: QR_OSCURO, light: '#ffffff' },
    });
    if (tema === 'oscuro') {
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, cx - qrSize / 2 - 8, qrTop - 8, qrSize + 16, qrSize + 16, 10);
        ctx.fill();
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(await cargarImg(qrDataUrl), cx - qrSize / 2, qrTop, qrSize, qrSize);
    ctx.imageSmoothingEnabled = true;
    return canvas.toDataURL('image/png');
}
function partirLineas(ctx, texto, maxW) {
    const palabras = texto.split(/\s+/).filter(Boolean);
    const lineas = [];
    let linea = '';
    for (const w of palabras) {
        const prueba = linea ? `${linea} ${w}` : w;
        if (ctx.measureText(prueba).width > maxW && linea) {
            lineas.push(linea);
            linea = w;
        }
        else
            linea = prueba;
    }
    if (linea)
        lineas.push(linea);
    return lineas;
}
const REVERSO_P1 = 'Credencial de uso exclusivo para las alianzas en minerales estratégicos suscritas en la República Bolivariana de Venezuela. Agradecemos a todas las autoridades civiles, militares e institucionales prestar la mayor colaboración posible al portador de esta identificación.';
const reversoP2 = (razon) => `La persona portadora de esta credencial forma parte del personal de ${razon}`;
export async function generarCarnetReversoDataUrl(tema = 'claro', empresa) {
    const pal = PALETA_CARNET[tema];
    const emp = identidadEmpresa(empresa);
    const { canvas, ctx } = lienzo();
    const cx = CARNET_W / 2;
    ctx.fillStyle = pal.fondo;
    ctx.fillRect(0, 0, CARNET_W, CARNET_H);
    const esMto = emp.clave !== 'SD';
    const razon = razonSocialTexto(emp);
    const logoY = 40, logoH = 140;
    const logoEmpresa = esMto ? await loadLogoPdfEmpresa(emp.clave).catch(() => LOGOS.golden) : LOGOS.golden;
    await dibujarContain(ctx, logoEmpresa, 76, logoY, CARNET_W - 152, logoH, tema);
    ctx.textAlign = 'center';
    const boxX = 34, boxY = logoY + logoH + 30, boxW = CARNET_W - 68;
    const anchoTexto = boxW - 50, linea = 29;
    ctx.font = `400 22px ${FUENTE}`;
    const l1 = partirLineas(ctx, REVERSO_P1, anchoTexto);
    const l2 = partirLineas(ctx, reversoP2(razon), anchoTexto);
    const boxH = 44 + (l1.length + l2.length) * linea + 20 + 22 + 2 * linea + 30;
    ctx.save();
    ctx.strokeStyle = pal.puntos;
    ctx.lineWidth = 4;
    ctx.setLineDash([4, 9]);
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.restore();
    ctx.fillStyle = pal.texto;
    let y = boxY + 44;
    for (const ln of l1) {
        ctx.fillText(ln, cx, y);
        y += linea;
    }
    y += 20;
    for (const ln of l2) {
        ctx.fillText(ln, cx, y);
        y += linea;
    }
    y += 22;
    ctx.fillText(emp.email, cx, y);
    y += linea;
    ctx.fillText(`WhatsApp ${emp.whatsapp}`, cx, y);
    const filaH = 124;
    const altoPie = 14 + 8 + 80;
    const filaY = Math.max(boxY + boxH + 18, CARNET_H - 36 - altoPie - filaH);
    const cajaW = (CARNET_W - 100) / 2;
    if (esMto) {
        ctx.save();ctx.restore();
    }
    else {
        ctx.save();ctx.restore();
        ctx.save();ctx.restore();
    }
    const rayaY = filaY + filaH + 14;
    ctx.fillStyle = pal.naranja;
    ctx.fillRect(70, rayaY, CARNET_W - 140, 8);
    ctx.fillStyle = pal.texto;
    ctx.font = `700 24px ${FUENTE}`;
    ctx.fillText(razon, cx, rayaY + 44);
    ctx.fillStyle = pal.gris;
    ctx.font = `400 19px ${FUENTE}`;
    ctx.fillText(`RIF ${emp.rif} · ${emp.ciudad}`, cx, rayaY + 74);
    return canvas.toDataURL('image/png');
}
export function nombreArchivoCarnet(p, cara = 'frente', tema = 'claro') {
    const base = `${p.nombre}_${p.apellido ?? ''}`.trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const sufijo = TEMAS_CARNET.find((t) => t.valor === tema)?.sufijo ?? tema;
    return `carnet_${base || 'personal'}_${cara}_${sufijo}.png`;
}
