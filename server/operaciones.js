import { comercial, leerComercial, acciones } from './comercial.js';
import { devolver } from './devolucion.js';
import { retener, conceptos } from './fiscal.js';
import { createHash, randomUUID } from 'node:crypto';
import { calcularTotalesVenta } from '@sd/totales-venta';
import { partidas, round } from './libro.js';

function check(ok, message = 'Datos inválidos.', httpStatus = 400) {
  if (!ok) throw Object.assign(Error(message), { httpStatus });
}
function number(n, min = 0) {
  check(
    Number.isFinite(n) && n >= min && n < 1e9 && round(n) === n,
    'Revisa cantidades e importes (hasta cuatro decimales).',
  );
  return n;
}
function str(s, max = 100) {
  check(
    typeof s === 'string' && s.trim() && s.trim().length <= max,
    'Completa los campos obligatorios y revisa su longitud.',
  );
  return s.trim();
}
const hash = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const fiscal = { GRAVADO_GENERAL: 16, GRAVADO_REDUCIDO: 8, EXENTO: 0, EXONERADO: 0 };
const modules = {
  ...acciones,
  cliente: 'clientes',
  proveedor: 'proveedores',
  producto: 'inventario',
  nota: 'ventas',
  venta: 'ventas',
  pos: 'pos',
  compra: 'compras',
  cobro: 'finanzas',
  pago: 'finanzas',
  abrir: 'pos',
  cerrar: 'pos',
};
const camel = (row) =>
  Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k.replace(/_([a-z0-9]+)/g, (_, word) =>
        ['usd', 'ves', 'iva', 'igtf', 'islr', 'bcv'].includes(word)
          ? word.toUpperCase()
          : word[0].toUpperCase() + word.slice(1),
      ),
      v,
    ]),
  );

// Los identificadores de tablas y columnas son literales internos. Solo los valores vienen del formulario.
export async function operar(db, authId, input) {
  const { op, data: d = {}, almacenId, requestId } = input;
  check(typeof op === 'string' && d && typeof d === 'object');
  const query = async (sql, ...params) => (await db.query(sql, params)).rows;
  const rows = async (sql, ...params) =>
    (await query(`select row_to_json(r) as item from (${sql}) r`, ...params)).map((x) => x.item);
  const one = async (...args) => (await rows(...args))[0];
  const insert = async (table, obj) => {
    const keys = Object.keys(obj);
    const sql = `insert into ${table} (${keys.join(',')}) values (${keys.map((_, i) => '$' + (i + 1))}) returning id`;
    return (await query(sql, ...Object.values(obj)))[0].id;
  };
  const user = await one(
    `select u.id,u.rol_id,r.clave,p.permisos from usuarios u join roles r on r.id=u.rol_id
    left join roles_permisos p on p.rol_id=r.id where u.auth_user_id=$1 and u.activo and r.activo and u.archivado_en is null`,
    authId,
  );
  check(user, 'Cuenta sin acceso.', 403);
  const admin = user.clave === 'admin',
    uid = user.id;
  const perms = user.permisos || {};
  const allowed = (...mods) => admin || mods.some((m) => perms[m]?.ver === true);
  const today = (await one("select (now() at time zone 'America/Caracas')::date as fecha")).fecha;

  if (op === 'ajustes') {
    check(admin, 'Solo administración.', 403);
    check([75, 100].includes(d.porcentajeRetencionIVA));
    await query(
      `update empresas set razon_social=$2,rif=$3,domicilio_fiscal=$4,telefono=$5,email=$6,es_sujeto_pasivo_especial=$7,
      porcentaje_retencion_iva=$8,es_agente_percepcion_igtf=$9,es_agente_retencion_iva=$10,es_agente_retencion_islr=$11,updated_at=now() where id=$1`,
      d.id,
      str(d.razonSocial),
      str(d.rif, 20),
      str(d.domicilioFiscal, 500),
      str(d.telefono, 30),
      str(d.email),
      !!d.esSujetoPasivoEspecial,
      d.porcentajeRetencionIVA,
      !!d.esAgentePercepcionIGTF,
      !!d.esAgenteRetencionIVA,
      !!d.esAgenteRetencionISLR,
    );
    return { ok: true };
  }
  if (op === 'empresa' || op === 'sede' || op === 'asignar' || op === 'tasa') {
    check(admin, 'Solo administración.', 403);
    if (op === 'tasa') {
      check(Number.isFinite(d.tasa) && d.tasa >= 0.000001 && d.tasa < 1e8, 'Tasa inválida.');
      await query(
        `insert into tasas_cambio_bcv(tasa,fecha_vigencia,fecha_publicacion,fuente,usuario_registro_id)
       values($1,$2,$2,'Registro manual',$3) on conflict(moneda_origen,moneda_destino,fecha_vigencia)
       do update set tasa=excluded.tasa,usuario_registro_id=excluded.usuario_registro_id,fuente=excluded.fuente`,
        d.tasa,
        today,
        uid,
      );
      return { ok: true };
    }
    if (op === 'asignar') {
      if (d.activo === true)
        await query(
          'insert into usuarios_empresas(usuario_id,empresa_id) values($1,$2) on conflict do nothing',
          d.usuarioId,
          d.empresaId,
        );
      else
        await query(
          'delete from usuarios_empresas where usuario_id=$1 and empresa_id=$2',
          d.usuarioId,
          d.empresaId,
        );
      return { ok: true };
    }
    const empresa_id =
      op === 'empresa'
        ? await insert('empresas', {
            razon_social: str(d.razonSocial),
            rif: str(d.rif, 20).toUpperCase(),
            domicilio_fiscal: str(d.direccion, 500),
            telefono: str(d.telefono, 30),
            email: str(d.email),
            es_sujeto_pasivo_especial: !!d.especial,
            es_agente_percepcion_igtf: !!d.igtf,
            es_agente_retencion_iva: !!d.retiene,
            es_agente_retencion_islr: !!d.islr,
          })
        : d.empresaId;
    const codigo = str(d.codigo, 20).toUpperCase();
    const sucursal_id =
      d.sucursalId ||
      (await insert('sucursales', {
        empresa_id,
        codigo,
        nombre: str(d.sucursal),
        direccion: str(d.direccion, 500),
        es_principal: op === 'empresa',
      }));
    check(await one('select id from sucursales where empresa_id=$1 and id=$2', empresa_id, sucursal_id));
    const id = await insert('almacenes', {
      empresa_id,
      sucursal_id,
      codigo,
      nombre: str(d.almacen),
      es_predeterminado: op === 'empresa',
    });
    return { id };
  }

  const locations = await rows(
    `select a.*,row_to_json(s) sucursal,row_to_json(e) empresa
    from almacenes a join sucursales s on s.id=a.sucursal_id and s.empresa_id=a.empresa_id
    join empresas e on e.id=a.empresa_id left join usuarios_empresas ue on ue.empresa_id=e.id and ue.usuario_id=$1
    where a.activo and s.activo and e.activo and ($2 or (ue.id is not null and (ue.sucursal_predeterminada_id is null or ue.sucursal_predeterminada_id=s.id)
      and (ue.rol_especifico_id is null or ue.rol_especifico_id=$3)))
    order by e.razon_social,s.nombre,a.es_predeterminado desc,a.codigo`,
    uid,
    admin,
    user.rol_id,
  );
  const access = (a) => (admin ? 'TOTAL' : perms.almacenes?.[a.id]);
  const sedes = locations
    .filter((a) => ['TOTAL', 'LECTURA'].includes(access(a)))
    .map(({ empresa, sucursal, ...a }) => ({
      ...camel(a),
      empresa: camel(empresa),
      sucursal: camel(sucursal),
      acceso: access(a),
    }));
  const sede = almacenId ? sedes.find((a) => a.id === almacenId) : sedes[0];
  if (!sede && op === 'leer' && !almacenId) return { sedes };
  check(sede && (op === 'leer' || (almacenId && sede.acceso === 'TOTAL')), 'Almacén sin autorización.', 403);
  const { empresaId: e, sucursalId: s, id: a, empresa } = sede;
  const scope = { empresa_id: e, sucursal_id: s, almacen_id: a };
  const tasa = (
    await one(
      "select tasa from tasas_cambio_bcv where moneda_origen='USD' and moneda_destino='VES' and fecha_vigencia=$1",
      today,
    )
  )?.tasa;
  const caja = await one(
    `select c.id,sc.id sesion,sc.usuario_id cajero from cajas c left join sesiones_caja sc on sc.caja_id=c.id and sc.estado='ABIERTA'
    where c.empresa_id=$1 and c.sucursal_id=$2 and c.codigo=$3 and c.activo`,
    e,
    s,
    'POS-' + a.slice(0, 16),
  );
  if (op === 'leer') {
    const viewSales = allowed('ventas', 'pos', 'libros', 'reportes'),
      viewBuys = allowed('compras', 'libros', 'retenciones', 'reportes');
    const clientes = allowed('clientes', 'ventas', 'pos', 'finanzas')
      ? (await rows('select * from clientes where empresa_id=$1 and activo order by razon_social', e)).map(camel)
      : [];
    const proveedores = allowed('proveedores', 'compras', 'finanzas')
      ? (
          await rows(
            `select id,empresa_id,rif,razon_social,direccion_fiscal,telefono,email,dias_credito,
      case when $2 then datos_bancarios end datos_bancarios from proveedores where empresa_id=$1 and activo order by razon_social`,
            e,
            allowed('proveedores', 'finanzas'),
          )
        ).map(camel)
      : [];
    const productos = allowed('ventas', 'pos', 'compras', 'inventario', 'salidas', 'catalogo', 'reportes')
      ? (
          await rows(
            `select p.id,p.empresa_id,p.codigo_interno,p.codigo_barras,p.nombre,p.descripcion,p.tipo_producto,p.maneja_lotes,p.activo,
      p.clasificacion_fiscal,p.precio_venta_usd,p.stock_minimo,case when $3 then p.costo_promedio_usd else 0 end costo_promedio_usd,
      case when p.maneja_lotes then (select coalesce(sum(z.cantidad_disponible),0) from lotes z where z.producto_id=p.id and z.almacen_id=$2 and z.empresa_id=p.empresa_id and activo and fecha_vencimiento>=(now() at time zone 'America/Caracas')::date) else coalesce(x.cantidad_disponible,0) end stock_actual,coalesce(c.nombre,'General') categoria,coalesce(u.codigo,'UND') unidad_medida
      from productos p left join existencias x on x.producto_id=p.id and x.almacen_id=$2 and x.empresa_id=p.empresa_id
      left join categorias_productos c on c.id=p.categoria_id and c.empresa_id=p.empresa_id left join unidades_medida u on u.id=p.unidad_medida_id
      where p.empresa_id=$1 and p.activo order by p.nombre`,
            e,
            a,
            allowed('inventario', 'compras', 'reportes'),
          )
        ).map((p) => ({ ...camel(p), alicuotaIVAPorcentaje: fiscal[p.clasificacion_fiscal] }))
      : [];
    const facturas = viewSales
      ? (
          await rows(
            `select f.*,coalesce(f.cliente_historico,row_to_json(c)::jsonb) cliente,
      (select json_agg(to_jsonb(l)||jsonb_build_object('devuelto',coalesce((select sum(cantidad) from sd_devoluciones where detalle_id=l.id),0),'lotes',(select string_agg(z.numero_lote||' ('||x.cantidad||')',', ') from sd_lote_venta x join lotes z on z.id=x.lote_id where x.detalle_id=l.id))) from facturas_venta_detalles l where l.factura_id=f.id) detalles
      from facturas_venta f join clientes c on c.id=f.cliente_id and c.empresa_id=f.empresa_id
      where f.empresa_id=$1 and f.almacen_id=$2 order by f.created_at desc`,
            e,
            a,
          )
        ).map((f) => ({
          ...camel(f),
          cliente: camel(f.cliente),
          detalles: (f.detalles || []).map((l) => ({
            ...camel(l),
            codigo: l.codigo_producto,
            descripcion: l.descripcion_producto,
            alicuotaIVA: l.alicuota_iva_porcentaje,
            subtotalBrutoUSD: round(l.cantidad * l.precio_unitario_usd),
          })),
        }))
      : [];
    const compras = viewBuys
      ? (
          await rows(
            `select f.*,p.razon_social proveedor,p.rif,r.monto_iva_retenido_ves retenido,r.numero_comprobante,i.monto_islr_retenido_ves retenido_islr,i.numero_comprobante comprobante_islr
      from facturas_compra f join proveedores p on p.id=f.proveedor_id and p.empresa_id=f.empresa_id
      left join comprobantes_retencion_islr i on i.factura_compra_id=f.id and i.empresa_id=f.empresa_id left join comprobantes_retencion_iva r on r.factura_compra_id=f.id and r.empresa_id=f.empresa_id
      where f.empresa_id=$1 and f.almacen_id=$2 order by f.created_at desc`,
            e,
            a,
          )
        ).map(camel)
      : [];
    const kardex = allowed('inventario')
      ? (
          await rows(
            `select m.*,u.nombre_completo usuario from movimientos_kardex m left join usuarios u on u.id=m.usuario_id
      where m.empresa_id=$1 and m.almacen_id=$2 order by m.fecha_hora desc`,
            e,
            a,
          )
        ).map(camel)
      : [];
    const asientos = allowed('contabilidad')
      ? (
          await rows(
            `select h.*,h.fecha_asiento fecha,h.tipo_asiento origen,
      (select json_agg(json_build_object('cuentaCodigo',c.codigo,'cuentaNombre',c.nombre,'debeUSD',l.debe_usd,'haberUSD',l.haber_usd,'debeVES',l.debe_ves,'haberVES',l.haber_ves))
       from asientos_detalles l join cuentas_contables c on c.id=l.cuenta_contable_id and c.empresa_id=h.empresa_id where l.asiento_id=h.id) lineas
      from asientos_contables h where h.empresa_id=$1 and h.almacen_id=$2 order by h.created_at desc`,
            e,
            a,
          )
        ).map(camel)
      : [];
    const cuentas = allowed('finanzas', 'reportes')
      ? await rows(
          `select b.id,'cobro' tipo,c.razon_social nombre,f.numero_factura numero,b.saldo_pendiente_usd saldo,b.fecha_vencimiento vence from cuentas_por_cobrar b
      join facturas_venta f on f.id=b.factura_id and b.empresa_id=f.empresa_id join clientes c on c.id=b.cliente_id and c.empresa_id=b.empresa_id where b.empresa_id=$1 and f.almacen_id=$2
      union all select b.id,'pago',p.razon_social,f.numero_factura_proveedor,b.saldo_pendiente_usd,b.fecha_vencimiento from cuentas_por_pagar b
      join facturas_compra f on f.id=b.factura_compra_id and b.empresa_id=f.empresa_id join proveedores p on p.id=b.proveedor_id and p.empresa_id=b.empresa_id where b.empresa_id=$1 and f.almacen_id=$2 order by vence`,
          e,
          a,
        )
      : [];
    const usuarios = admin
      ? await rows(
          `select u.id,u.usuario,ue.id is not null asignado from usuarios u left join usuarios_empresas ue on ue.usuario_id=u.id and ue.empresa_id=$1 where u.activo order by u.usuario`,
          e,
        )
      : [];
    return {
      ...(await leerComercial({ allowed, rows, e, a })),
      sedes,
      sede,
      fecha: today,
      tasa,
      cajaAbierta: !!caja?.sesion && (admin || caja.cajero === uid),
      clientes,
      proveedores,
      productos,
      facturas,
      notas:
        viewSales || allowed('finanzas')
          ? await rows(
              "select n.*,f.numero_control origen,(select json_agg(json_build_object('descripcion',l.descripcion_producto,'cantidad',d.cantidad,'base',d.base,'iva',d.iva)) from sd_devoluciones d join facturas_venta_detalles l on l.id=d.detalle_id where d.nota_id=n.id) detalles from notas_credito_venta n join facturas_venta f on f.id=n.factura_origen_id where n.empresa_id=$1 and f.almacen_id=$2 order by n.created_at desc",
              e,
              a,
            )
          : [],
      lotes: allowed('inventario', 'compras')
        ? await rows(
            'select z.*,p.nombre from lotes z join productos p on p.id=z.producto_id where z.empresa_id=$1 and z.almacen_id=$2 order by fecha_vencimiento',
            e,
            a,
          )
        : [],
      conceptos: allowed('compras') ? await conceptos(rows) : [],
      compras,
      kardex,
      asientos,
      cuentas,
      usuarios,
    };
  }

  check(
    Object.hasOwn(modules, op) &&
      allowed(modules[op]) &&
      (admin ||
        perms[modules[op]]?.[
          ['nota', 'cancelar', 'aprobar'].includes(op)
            ? 'anular'
            : ['editarSalida', 'publicar'].includes(op)
              ? 'editar'
              : 'crear'
        ] === true),
    'Operación sin permiso.',
    403,
  );
  check(typeof requestId === 'string', 'Falta el identificador de operación.');
  const huella = hash({ op, d, uid, a });
  const reserved = await query(
    'insert into operaciones_sd(id,usuario_id,almacen_id,huella) values($1,$2,$3,$4) on conflict do nothing returning id',
    requestId,
    uid,
    a,
    huella,
  );
  if (!reserved.length) {
    const prior = await one('select resultado from operaciones_sd where id=$1 and huella=$2', requestId, huella);
    check(prior?.resultado, 'Identificador reutilizado.', 409);
    return prior.resultado;
  }
  async function finish(table, id) {
    await insert('bitacora_auditoria', {
      empresa_id: e,
      usuario_id: uid,
      modulo: modules[op],
      accion: op,
      tabla_afectada: table,
      registro_id: id,
      hash_verificacion: huella,
    });
    await query('update operaciones_sd set resultado=$2 where id=$1', requestId, { id });
    return { id };
  }
  if (op === 'cliente' || op === 'proveedor') {
    const rif = str(d.rif, 20).toUpperCase().replace(/[\s-]/g, '');
    check(/^[VEJGCP]\d{5,10}$/.test(rif), 'Revisa el RIF o cédula.');
    const table = op === 'cliente' ? 'clientes' : 'proveedores';
    return finish(
      table,
      await insert(table, {
        empresa_id: e,
        codigo: rif,
        razon_social: str(d.nombre),
        telefono: str(d.telefono, 30),
        email: d.email || '',
        direccion_fiscal: str(d.direccion, 500),
        dias_credito: number(d.diasCredito),
        es_sujeto_pasivo_especial: !!d.especial,
        condicion_tributaria: d.especial ? 'SUJETO_PASIVO_ESPECIAL' : 'CONTRIBUYENTE_ORDINARIO',
        ...(op === 'cliente'
          ? { rif_cedula: rif, tipo_persona: /^[VEP]/.test(rif) ? 'NATURAL' : 'JURIDICA' }
          : { rif, datos_bancarios: d.banco || '' }),
      }),
    );
  }
  if (op === 'abrir' || op === 'cerrar') {
    if (op === 'abrir') {
      check(!caja?.sesion, 'La caja ya está abierta.');
      const caja_id =
        caja?.id ||
        (await insert('cajas', {
          empresa_id: e,
          sucursal_id: s,
          codigo: 'POS-' + a.slice(0, 16),
          nombre: sede.nombre,
        }));
      return finish(
        'sesiones_caja',
        await insert('sesiones_caja', { caja_id, usuario_id: uid, monto_apertura_usd: number(d.monto) }),
      );
    }
    check(caja?.sesion && (admin || caja.cajero === uid), 'La caja está cerrada o pertenece a otro cajero.');
    await query(
      `update sesiones_caja set estado='CERRADA',fecha_cierre=now(),monto_cierre_usd=$2,
      diferencia_usd=$2::numeric-monto_apertura_usd-coalesce((select sum(monto_total_usd) from cobros where caja_id=$3 and created_at>=fecha_apertura and metodo_pago='DIVISA_EFECTIVO'),0) where id=$1`,
      caja.sesion,
      number(d.monto),
      caja.id,
    );
    return finish('sesiones_caja', caja.sesion);
  }
  async function asiento(tipo, id, descripcion, values) {
    const lineas = partidas({ tipo, tasa: values.tasa || tasa, ...values });
    const total = (field) => round(lineas.reduce((acc, l) => acc + l[field], 0));
    const asiento_id = await insert('asientos_contables', {
      ...scope,
      numero_asiento: 'AST-' + id,
      fecha_asiento: today,
      periodo_fiscal: today.slice(0, 7),
      tipo_asiento: tipo,
      descripcion,
      documento_origen_tipo: op,
      documento_origen_id: id,
      usuario_id: uid,
      total_debe_usd: total('debe_usd'),
      total_haber_usd: total('haber_usd'),
      total_debe_ves: total('debe_ves'),
      total_haber_ves: total('haber_ves'),
    });
    for (const { codigo, nombre, tipo_cuenta, ...amounts } of lineas) {
      const naturaleza = ['ACTIVO', 'GASTO', 'COSTO'].includes(tipo_cuenta) ? 'DEUDORA' : 'ACREEDORA';
      await query(
        'insert into cuentas_contables(empresa_id,codigo,nombre,nivel,tipo_cuenta,naturaleza) values($1,$2,$3,5,$4,$5) on conflict do nothing',
        e,
        codigo,
        nombre,
        tipo_cuenta,
        naturaleza,
      );
      const cuenta = await one(
        'select id from cuentas_contables where empresa_id=$1 and codigo=$2 and activo and permite_movimientos and naturaleza=$3',
        e,
        codigo,
        naturaleza,
      );
      check(cuenta, 'Revisa la cuenta contable ' + codigo);
      await insert('asientos_detalles', { asiento_id, cuenta_contable_id: cuenta.id, ...amounts });
    }
  }
  async function stock(producto_id, delta, cost, documento_id, documento_numero, tipo, almacen = a) {
    await query(
      'insert into existencias(empresa_id,almacen_id,producto_id,cantidad_disponible) values($1,$2,$3,0) on conflict do nothing',
      e,
      almacen,
      producto_id,
    );
    const x = await one(
      'select cantidad_disponible from existencias where empresa_id=$1 and almacen_id=$2 and producto_id=$3 for update',
      e,
      almacen,
      producto_id,
    );
    const posterior = round(x.cantidad_disponible + delta);
    check(posterior >= 0, 'Existencia insuficiente en el almacén seleccionado.', 409);
    await query(
      'update existencias set cantidad_disponible=$1,updated_at=now() where empresa_id=$2 and almacen_id=$3 and producto_id=$4',
      posterior,
      e,
      almacen,
      producto_id,
    );
    const cantidad = Math.abs(delta);
    await insert('movimientos_kardex', {
      empresa_id: e,
      almacen_id: almacen,
      producto_id,
      tipo_movimiento:
        tipo ??
        (op === 'nota'
          ? 'DEVOLUCION_VENTA'
          : op === 'producto'
            ? 'AJUSTE'
            : delta > 0
              ? 'ENTRADA_COMPRA'
              : 'SALIDA_VENTA'),
      cantidad,
      costo_unitario_usd: cost,
      costo_total_usd: round(cost * cantidad),
      existencia_anterior: x.cantidad_disponible,
      existencia_posterior: posterior,
      documento_tipo: op,
      documento_id,
      documento_numero,
      usuario_id: uid,
    });
  }
  if (Object.hasOwn(acciones, op))
    return comercial({
      op,
      d,
      e,
      a,
      uid,
      sedes,
      one,
      query,
      rows,
      insert,
      finish,
      check,
      str,
      number,
      round,
      stock,
      today,
    });
  if (op === 'nota')
    return devolver({
      d,
      e,
      s,
      a,
      uid,
      today,
      one,
      rows,
      query,
      insert,
      finish,
      stock,
      asiento,
      number,
      check,
      str,
    });
  if (op === 'producto') {
    check(!d.lotes || (d.tipo === 'BIEN' && !d.stock), 'Para usar lotes inicia en cero y registra una compra.');
    check(Object.hasOwn(fiscal, d.clase) && ['BIEN', 'SERVICIO'].includes(d.tipo));
    const qty = d.tipo === 'BIEN' ? number(d.stock) : 0,
      cost = number(d.costo);
    const id = await insert('productos', {
      empresa_id: e,
      codigo_interno: str(d.codigo, 30),
      nombre: str(d.nombre),
      tipo_producto: d.tipo,
      maneja_lotes: !!d.lotes,
      precio_venta_usd: number(d.precio, 0.0001),
      costo_promedio_usd: cost,
      costo_compra_usd: cost,
      stock_minimo: number(d.minimo),
      clasificacion_fiscal: d.clase,
      unidad_medida_id: (
        await one('select id from unidades_medida where codigo=$1', d.tipo === 'BIEN' ? 'UND' : 'SERV')
      ).id,
    });
    if (qty) {
      await stock(id, qty, cost, id, d.codigo);
      if (cost) {
        check(tasa, 'Registra la tasa del día.');
        await asiento('APERTURA', id, 'Existencia inicial ' + d.codigo, { total: round(qty * cost) });
      }
    }
    return finish('productos', id);
  }
  check(tasa > 0 && d.tasa === tasa, 'Registra o actualiza la tasa del día.', 409);
  const medio = d.medio;
  check(['DIVISA_EFECTIVO', 'PAGO_MOVIL', 'BOLIVARES_TRANSFERENCIA'].includes(medio), 'Medio de pago inválido.');
  const cobrar = (cliente_id, factura_id, monto, igtf = 0) =>
    insert('cobros', {
      empresa_id: e,
      sucursal_id: s,
      cliente_id,
      factura_id,
      caja_id: op === 'pos' ? caja.id : null,
      fecha_cobro: today,
      tasa_bcv_cobro: tasa,
      monto_total_usd: monto,
      monto_total_ves: Math.round(monto * tasa * 100) / 100,
      metodo_pago: medio,
      monto_igtf_percibido_usd: igtf,
      usuario_id: uid,
    });
  if (op === 'pago' || op === 'cobro') {
    const incoming = op === 'cobro',
      table = incoming ? 'cuentas_por_cobrar' : 'cuentas_por_pagar';
    const docs = incoming ? 'facturas_venta' : 'facturas_compra',
      fk = incoming ? 'factura_id' : 'factura_compra_id';
    const b = await one(
      `select b.* from ${table} b join ${docs} f on f.id=b.${fk} and f.empresa_id=b.empresa_id where b.id=$1 and b.empresa_id=$2 and f.almacen_id=$3 for update`,
      d.id,
      e,
      a,
    );
    const monto = number(d.monto, 0.0001);
    check(b && monto <= b.saldo_pendiente_usd, 'Cuenta inválida o saldo insuficiente.', 409);
    const saldo = round(b.saldo_pendiente_usd - monto);
    await query(
      `update ${table} set saldo_pendiente_usd=$2,estado=$3 where id=$1`,
      b.id,
      saldo,
      saldo ? 'PARCIAL' : 'PAGADA',
    );
    if (!saldo) await query(`update ${docs} set estado='PAGADA' where id=$1`, b[fk]);
    const id = incoming
      ? await cobrar(b.cliente_id, b.factura_id, monto)
      : await insert('pagos_proveedores', {
          cuenta_id: b.id,
          usuario_id: uid,
          monto_usd: monto,
          fecha: today,
          tasa,
          metodo: medio,
        });
    if (incoming)
      await insert('cobros_aplicaciones', {
        cobro_id: id,
        cuenta_por_cobrar_id: b.id,
        monto_aplicado_usd: monto,
        diferencia_cambiaria_ves: round((tasa - b.tasa_bcv_origen) * monto),
      });
    await asiento(op.toUpperCase(), id, op + ' ' + b[fk], {
      total: monto,
      medio,
      tasa,
      origen: b.tasa_bcv_origen,
    });
    return finish(incoming ? 'cobros' : 'pagos_proveedores', id);
  }

  const compra = op === 'compra',
    pos = op === 'pos',
    credito = d.condicionPago === 'CREDITO';
  check(!pos || (caja?.sesion && (admin || caja.cajero === uid) && !credito), 'Abre la caja antes de cobrar.');
  if (pos) await query('update sesiones_caja set estado=estado where id=$1', caja.sesion);
  check(['CREDITO', 'CONTADO'].includes(d.condicionPago));
  check(
    Array.isArray(d.detalles) && d.detalles.length > 0 && d.detalles.length <= 100,
    'Indica entre 1 y 100 líneas.',
  );
  const persona = await one(
    `select * from ${compra ? 'proveedores' : 'clientes'} where empresa_id=$1 and id=$2 and activo`,
    e,
    compra ? d.proveedorId : d.clienteId,
  );
  check(persona && !(credito && persona.bloqueado_por_morosidad), 'Cliente o proveedor sin acceso.');
  const productos = await rows(
    'select * from productos where empresa_id=$1 and activo and id=any($2::uuid[]) order by id for update',
    e,
    d.detalles.map((l) => l.productoId),
  );
  const lineas = d.detalles.map((l) => {
    const p = productos.find((x) => x.id === l.productoId);
    check(
      p &&
        Object.hasOwn(fiscal, p.clasificacion_fiscal) &&
        ['BIEN', 'SERVICIO'].includes(p.tipo_producto) &&
        !p.maneja_seriales,
      'Producto incompatible o inactivo.',
    );
    const cantidad = number(l.cantidad, 0.0001),
      precioUnitarioUSD = number(l.precioUnitarioUSD, 0.0001);
    check(compra || precioUnitarioUSD === p.precio_venta_usd, 'El precio cambió. Actualiza el catálogo.');
    const base = round(cantidad * precioUnitarioUSD);
    check(base > 0);
    return {
      lote: l.lote,
      vence: l.vence,
      p,
      cantidad,
      precioUnitarioUSD,
      clasificacionFiscal: p.clasificacion_fiscal,
      base,
    };
  });
  const t = calcularTotalesVenta({
    lineas,
    emisor: empresa,
    tasaBCV: tasa,
    medioCobro: compra || credito ? 'PAGO_MOVIL' : medio,
  });
  check(compra || d.totalFacturaUSD === t.totalUSD, 'El total cambió. Revisa la factura.');
  if (pos) {
    number(d.pagoUSD);
    number(d.pagoVES);
    check(
      medio === 'DIVISA_EFECTIVO'
        ? d.pagoVES === 0 && d.pagoUSD >= t.totalUSD
        : d.pagoUSD === 0 && d.pagoVES === t.totalVES,
      'Verifica la moneda y el importe recibido.',
    );
  }
  const fecha = compra ? str(d.fecha, 10) : today;
  check(/^\d{4}-\d\d-\d\d$/.test(fecha) && fecha <= today, 'Fecha inválida.');
  const vence = (
    await one('select $1::date + $2::integer as fecha', fecha, credito ? persona.dias_credito || 0 : 0)
  ).fecha;
  const common = {
    ...scope,
    fecha_emision: fecha,
    fecha_vencimiento: vence,
    condicion_pago: d.condicionPago,
    tasa_bcv_aplicada: tasa,
    subtotal_bruto_usd: t.subtotalBrutoUSD,
    base_imponible_general_usd: t.baseImponibleGeneralUSD,
    monto_iva_general_usd: t.montoIVAGeneralUSD,
    base_imponible_reducida_usd: t.baseImponibleReducidaUSD,
    monto_iva_reducido_usd: t.montoIVAReducidoUSD,
    monto_exento_usd: t.montoExentoUSD,
    monto_exonerado_usd: t.montoExoneradoUSD,
    total_factura_usd: t.totalUSD,
    total_factura_ves: t.totalVES,
    estado: credito ? 'PENDIENTE' : 'PAGADA',
  };
  let numero,
    id,
    islr = 0,
    retenido = 0;
  if (compra) {
    numero = str(d.numero, 30);
    id = await insert('facturas_compra', {
      ...common,
      proveedor_id: persona.id,
      numero_factura_proveedor: numero,
      numero_control_proveedor: str(d.control, 30),
      fecha_recepcion: today,
      usuario_registro_id: uid,
    });
    [retenido, islr] = await retener({
      e,
      id,
      t,
      d,
      persona,
      fecha,
      today,
      tasa,
      numero,
      one,
      rows,
      insert,
      check,
      empresa,
    });
  } else {
    const serie = pos ? 'POS' : 'A',
      medio_emision = 'DIGITAL';
    const counter = await query(
      `insert into series_fiscales(empresa_id,sucursal_id,tipo_documento,medio_emision,serie,correlativo_actual)
      values($1,$2,'FACTURA',$3,$4,1) on conflict(sucursal_id,tipo_documento,serie,medio_emision)
      do update set correlativo_actual=series_fiscales.correlativo_actual+1 where series_fiscales.activo and series_fiscales.empresa_id=$1 returning correlativo_actual`,
      e,
      s,
      medio_emision,
      serie,
    );
    check(counter.length, 'Serie desactivada.');
    numero = String(counter[0].correlativo_actual).padStart(8, '0');
    id = await insert('facturas_venta', {
      ...common,
      cliente_id: persona.id,
      cliente_historico: persona,
      serie,
      numero_factura: numero,
      numero_control: serie + '-' + numero,
      hora_emision: (await one("select (now() at time zone 'America/Caracas')::time(0) hora")).hora,
      medio_emision,
      medio_cobro: credito ? null : medio,
      aplica_igtf: t.aplicaIGTF,
      base_imponible_igtf_usd: t.baseImponibleIGTFUSD,
      monto_igtf_usd: t.montoIGTFUSD,
      usuario_emisor_id: uid,
    });
    if (!credito) await cobrar(persona.id, id, t.totalUSD, t.montoIGTFUSD);
  }
  let costo = 0,
    servicios = 0;
  const bases = {};
  for (const { lote, vence, p, cantidad, precioUnitarioUSD, clasificacionFiscal, base } of lineas) {
    const pct = fiscal[clasificacionFiscal];
    const prev = bases[clasificacionFiscal] || 0;
    bases[clasificacionFiscal] = round(prev + base);
    const iva = round(round(bases[clasificacionFiscal] * (pct / 100)) - round(prev * (pct / 100)));
    const detalle = await insert(compra ? 'facturas_compra_detalles' : 'facturas_venta_detalles', {
      factura_id: id,
      producto_id: p.id,
      cantidad,
      precio_unitario_usd: precioUnitarioUSD,
      clasificacion_fiscal: clasificacionFiscal,
      monto_iva_usd: iva,
      subtotal_neto_usd: round(base + iva),
      ...(compra
        ? {}
        : { codigo_producto: p.codigo_interno, descripcion_producto: p.nombre, alicuota_iva_porcentaje: pct }),
    });
    if (p.tipo_producto === 'SERVICIO') {
      servicios = round(servicios + base);
      continue;
    }
    if (compra) {
      const { qty } = await one(
        'select coalesce(sum(cantidad_disponible),0) qty from existencias where producto_id=$1 and empresa_id=$2',
        p.id,
        e,
      );
      p.costo_promedio_usd = round((p.costo_promedio_usd * qty + base) / (qty + cantidad));
      await query(
        'update productos set costo_promedio_usd=$2,costo_compra_usd=$3 where id=$1',
        p.id,
        p.costo_promedio_usd,
        precioUnitarioUSD,
      );
    }
    costo = round(costo + round(p.costo_promedio_usd * cantidad));
    if (p.maneja_lotes && compra) {
      check(/^\d{4}-\d\d-\d\d$/.test(vence) && vence >= today, 'Revisa el vencimiento del lote.');
      const lot = await query(
        'insert into lotes(empresa_id,almacen_id,producto_id,numero_lote,fecha_vencimiento,cantidad_disponible) values($1,$2,$3,$4,$5,$6) on conflict(producto_id,almacen_id,numero_lote) do update set cantidad_disponible=lotes.cantidad_disponible+excluded.cantidad_disponible where lotes.fecha_vencimiento=excluded.fecha_vencimiento and lotes.empresa_id=$1 and lotes.activo returning id',
        e,
        a,
        p.id,
        str(lote, 50).toUpperCase(),
        vence,
        cantidad,
      );
      check(lot.length, 'El lote tiene otro vencimiento o está inactivo.');
    } else if (p.maneja_lotes) {
      let left = cantidad;
      for (const l of await rows(
        'select * from lotes where empresa_id=$1 and almacen_id=$2 and producto_id=$3 and activo and fecha_vencimiento>=$4 and cantidad_disponible>0 order by fecha_vencimiento,id for update',
        e,
        a,
        p.id,
        today,
      )) {
        const qty = Math.min(left, l.cantidad_disponible);
        await query('update lotes set cantidad_disponible=cantidad_disponible-$1 where id=$2', qty, l.id);
        await query('insert into sd_lote_venta values($1,$2,$3)', detalle, l.id, qty);
        left = round(left - qty);
        if (!left) break;
      }
      check(!left, 'Existencia insuficiente en lotes vigentes.');
    }
    await stock(
      p.id,
      compra ? cantidad : -cantidad,
      compra ? precioUnitarioUSD : p.costo_promedio_usd,
      id,
      numero,
    );
  }
  if (credito) {
    const monto = round(t.totalUSD - retenido - islr);
    await insert(compra ? 'cuentas_por_pagar' : 'cuentas_por_cobrar', {
      empresa_id: e,
      fecha_emision: fecha,
      fecha_vencimiento: vence,
      monto_original_usd: monto,
      saldo_pendiente_usd: monto,
      tasa_bcv_origen: tasa,
      ...(compra
        ? { factura_compra_id: id, proveedor_id: persona.id }
        : { factura_id: id, cliente_id: persona.id }),
    });
  }
  await asiento(
    compra ? 'COMPRAS' : 'VENTAS',
    id,
    (compra ? 'Compra ' : 'Venta ') + numero + ' · ' + persona.razon_social,
    { total: t.totalUSD, impuestos: t, medio, credito, costo, servicios, islr, retenido },
  );
  return finish(compra ? 'facturas_compra' : 'facturas_venta', id);
}
