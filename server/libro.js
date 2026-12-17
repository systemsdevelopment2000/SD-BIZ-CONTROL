// Importes en diezmilésimas de USD y centavos de VES.
const cuentas = {
  caja: ['1.1.01.02.001', 'Caja divisas', 'ACTIVO'],
  banco: ['1.1.01.01.001', 'Disponibilidades VES', 'ACTIVO'],
  cobrar: ['1.1.02.01.001', 'Cuentas por cobrar', 'ACTIVO'],
  inventario: ['1.1.03.01.001', 'Inventario', 'ACTIVO'],
  credito: ['1.1.04.01.001', 'IVA crédito fiscal', 'ACTIVO'],
  pagar: ['2.1.01.01.001', 'Cuentas por pagar', 'PASIVO'],
  iva: ['2.1.03.01.001', 'IVA débito fiscal general', 'PASIVO'],
  reducido: ['2.1.03.01.002', 'IVA débito fiscal reducido', 'PASIVO'],
  favor: ['2.1.02.01.001', 'Saldos a favor de clientes', 'PASIVO'],
  islr: ['2.1.03.02.002', 'ISLR por enterar', 'PASIVO'],
  retencion: ['2.1.03.02.001', 'Retención IVA por enterar', 'PASIVO'],
  igtf: ['2.1.03.03.001', 'IGTF por enterar', 'PASIVO'],
  general: ['4.1.01.01.001', 'Ventas generales', 'INGRESO'],
  reducida: ['4.1.01.01.002', 'Ventas reducidas', 'INGRESO'],
  exento: ['4.1.01.01.003', 'Ventas exentas', 'INGRESO'],
  exonerado: ['4.1.01.01.004', 'Ventas exoneradas', 'INGRESO'],
  costo: ['5.1.01.01.001', 'Costo de ventas', 'COSTO'],
  gasto: ['6.1.01.01.001', 'Servicios adquiridos', 'GASTO'],
  ganancia: ['4.2.01.01.001', 'Diferencia cambiaria favorable', 'INGRESO'],
  perdida: ['6.2.01.01.001', 'Diferencia cambiaria desfavorable', 'GASTO'],
  apertura: ['3.1.01.01.001', 'Saldo inicial', 'PATRIMONIO'],
};
export const round = (n) => Math.round((n + Number.EPSILON) * 10000) / 10000;
export function partidas({
  tipo,
  aplicado = 0,
  tasa,
  origen = tasa,
  medio,
  credito,
  total,
  impuestos: t,
  costo = 0,
  servicios = 0,
  islr = 0,
  retenido = 0,
}) {
  const cash = medio === 'DIVISA_EFECTIVO' ? 'caja' : 'banco';
  const entries = [];
  function add(key, value) {
    const units = Math.round(value * 10000);
    if (!Number.isSafeInteger(units)) throw Error('Importe fuera de rango');
    if (units) entries.push([key, units]);
  }
  if (tipo === 'VENTAS' || tipo === 'DEVOLUCION') {
    if (tipo === 'DEVOLUCION') {
      add('cobrar', aplicado);
      add('favor', total - aplicado);
    } else add(credito ? 'cobrar' : cash, total);
    add('general', -t.baseImponibleGeneralUSD);
    add('reducida', -t.baseImponibleReducidaUSD);
    add('exento', -t.montoExentoUSD);
    add('exonerado', -t.montoExoneradoUSD);
    add('iva', -t.montoIVAGeneralUSD);
    add('reducido', -t.montoIVAReducidoUSD);
    add('igtf', -t.montoIGTFUSD);
    add('costo', costo);
    add('inventario', -costo);
    if (tipo === 'DEVOLUCION') for (const entry of entries) entry[1] *= -1;
  } else if (tipo === 'COMPRAS') {
    add('inventario', t.subtotalBrutoUSD - servicios);
    add('gasto', servicios);
    add('credito', t.totalIVAUSD);
    add('islr', -islr);
    add('retencion', -retenido);
    add(credito ? 'pagar' : cash, retenido + islr - total);
  } else if (tipo === 'APERTURA') {
    add('inventario', total);
    add('apertura', -total);
  } else if (tipo === 'COBRO') {
    add(cash, total);
    add('cobrar', -total);
  } else if (tipo === 'PAGO') {
    add('pagar', total);
    add(cash, -total);
  } else throw Error('Origen desconocido');

  // Convertir por acumulado para distribuir los centavos sin alterar el total.
  let saldo = 0,
    ves = 0;
  const lineas = entries.map(([key, units]) => {
    const [codigo, nombre, tipo_cuenta] = cuentas[key];
    saldo += units;
    const next = Math.sign(saldo) * Math.round(((Math.abs(saldo) / 10000) * tasa + Number.EPSILON) * 100);
    const bs = (next - ves) / 100;
    ves = next;
    return {
      codigo,
      nombre,
      tipo_cuenta,
      debe_usd: Math.max(0, units) / 10000,
      haber_usd: Math.max(0, -units) / 10000,
      debe_ves: Math.max(0, bs),
      haber_ves: Math.max(0, -bs),
    };
  });
  if (saldo || ves || !lineas.length) throw Error('Asiento descuadrado');
  if ((tipo === 'COBRO' || tipo === 'PAGO') && origen !== tasa) {
    const cuenta = lineas[tipo === 'COBRO' ? 1 : 0];
    const historico = Math.round((total * origen + Number.EPSILON) * 100);
    const actual = Math.round((total * tasa + Number.EPSILON) * 100);
    if (tipo === 'COBRO') cuenta.haber_ves = historico / 100;
    else cuenta.debe_ves = historico / 100;
    const diferencia = (tipo === 'COBRO' ? 1 : -1) * (actual - historico);
    if (diferencia) {
      const [codigo, nombre, tipo_cuenta] = cuentas[diferencia > 0 ? 'ganancia' : 'perdida'];
      lineas.push({
        codigo,
        nombre,
        tipo_cuenta,
        debe_usd: 0,
        haber_usd: 0,
        debe_ves: Math.max(0, -diferencia) / 100,
        haber_ves: Math.max(0, diferencia) / 100,
      });
    }
  }
  return lineas;
}
