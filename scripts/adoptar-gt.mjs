import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { createHash } from 'node:crypto';
const cwd = process.argv[2],
  rev = 'c465c84559fe37421d0cb7abc8d19534c802c34c';
if (
  execFileSync('git', ['rev-parse', 'HEAD'], { cwd }).toString().trim() !== rev ||
  execFileSync('git', ['status', '--porcelain', '--', 'src'], { cwd }).length
)
  throw Error('Se requiere GT limpio en ' + rev);
const dest = 'packages/fiscal-gt/1.2.0/',
  seen = new Set(),
  hashes = {},
  fuentes = {},
  deps = new Set();
function write(name, s) {
  s = s.replace(/[ \t]+$/gm, '').trimEnd() + '\n';
  fs.mkdirSync(path.dirname(dest + name), { recursive: true });
  fs.writeFileSync(dest + name, s);
  hashes[name] = createHash('sha256').update(s).digest('hex');
}
function visit(name) {
  if (seen.has(name)) return;
  seen.add(name);
  let src = fs.readFileSync(path.join(cwd, 'src', name), 'utf8').replaceAll('\r', '');
  fuentes[name] = createHash('sha256').update(src).digest('hex');
  src = src
    .replace(/info@goldentouch1127\.com/gi, '')
    .replace(/J-?50129993-?5|J501127456/g, 'S/RIF')
    .replace(/50129993|50112745/g, 'sin-rif')
    .replace(/golden_touch/g, 'sd_biz')
    .replace(/golden touch( 1127 C\.A\.)?/gi, 'SD-BIZ');
  if (name.endsWith('.css')) {
    write(name, '@scope (.gt-fiscal) {\n' + src.replaceAll(':root', ':scope') + '\n}\n');
    return;
  }
  if (name.endsWith('DepositoMinaMovilView.tsx')) {
    const boton = (clase) => {
      const m = src.match(
        new RegExp('<button type="button" className="surt-btn ' + clase + '"[\\s\\S]*?</button>'),
      );
      if (!m) throw Error('Revisar menú móvil ' + clase);
      return m[0].replaceAll('Lo que mandó Los Pinos', 'Traslados pendientes');
    };
    src = `export function MenuInventario({DEP,nuevo,canWrite,trasPorRecibir,totalRetornos,setPaso,trasladar}){
 const esReutilizables=false,esMina=false,setElegido=()=>{},reload=async()=>{}
 return <div className="surt-acciones inv-acciones">
 {nuevo&&${boton('primario')}}
 {canWrite&&<>${boton('entrada')}${boton('salida')}{trasladar&&${boton('traslado')}}${boton('recepcion')}${boton('retorno')}</>}
 </div>}`;
  }
  const opts = {
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.ESNext,
    jsx: ts.JsxEmit.ReactJSX,
    removeComments: true,
  };
  if (name.endsWith('retencionesFiscal.repository.ts')) {
    const ast = ts.createSourceFile(name, src, ts.ScriptTarget.Latest, true);
    write(
      'conceptos.js',
      ts.transpileModule(
        ast.statements
          .map((n) => n.getText())
          .filter((t) =>
            /^(const (n|texto|SUJETO_DE_GT|COLUMNA_SUJETO)\b|export function conceptosDeFilaGt)/.test(t),
          )
          .join('\n'),
        { compilerOptions: opts },
      ).outputText,
    );
  }
  if (name.endsWith('retencionesCalculo.ts'))
    src = src.replace(/import \{ EMPRESA_EMAIL .*?;/, "const EMPRESA_EMAIL='';");
  const dir = path.posix.dirname(name);
  let js = ts
    .transpileModule(src, { fileName: name, compilerOptions: opts })
    .outputText.replace(/((?:from\s*|import\s*\(\s*|import\s*)['"])([.@][^'"]+)/g, (m, pre, id) => {
      if (id.startsWith('@') && !id.startsWith('@/')) return m;
      const part = id.startsWith('@/') ? id.slice(2) : path.posix.join(dir, id);
      let target;
      if (
        /^(modules\/(libroFiscal|retenciones|rrhh|inventario|salidas)\/|shared\/(ui\/(FechaInput|FechaVe|Quien|VistaPrevia|WhatsappReporteEjecutivoModal|whatsappEjecutivoModal\.css|RecordatorioJornada|Modal|Toast|EmptyState|SearchSelect|CompartirWhatsapp)|lib\/(bancos|empresasRrhh|fechaVE|pdfMargen|taxonomias|textoPdf|recordatorioJornada|recordatorioJornada\.repo|pushRol|rangosFecha|todasLasFilas|rif|texto|format|pdfSafe|comprimirImagen|minimizadas))$)/.test(
          part,
        )
      ) {
        const file = ['', '.ts', '.tsx', '/index.ts']
          .map((ext) => part + ext)
          .find((f) => fs.statSync(path.join(cwd, 'src', f), { throwIfNoEntry: false })?.isFile());
        if (!file) throw Error(part);
        visit(file);
        target = file.replace(/\.tsx?$/, '.js');
      } else {
        deps.add(part);
        target = '../../../src/services/gtAdapter.js';
      }
      return pre + './' + path.posix.relative(dir, target);
    })
    .replaceAll("'config'", "'sd_fiscal_config'")
    .replaceAll('empresa-golden-touch', 'sin-empresa');
  js = js
    .replaceAll("from('proveedores')", "from('sd_gt_proveedores')")
    .replaceAll('document.body)', "(document.getElementById('gt-portales') || document.body))");
  if (name.endsWith('retencionesFiscal.repository.ts')) {
    js =
      "import {empresaActual} from './../../../../../src/services/gtAdapter.js';\n" +
      js
        .replace("'sin-empresa'", 'empresaActual().id')
        .replace(".or('empresa_id.is.null,empresa_id.eq.sin-empresa')", ".eq('empresa_id',empresaActual().id)")
        .replace(
          'return cfg;',
          'return {...cfg,esAgenteRetencionIva:empresaActual().esAgenteRetencionIVA,retieneIslr:empresaActual().esAgenteRetencionISLR,pctIvaGeneral:empresaActual().porcentajeRetencionIVA};',
        );
  }
  js = js
    .replaceAll("'compras-oc'", "'sd-fiscal-comprobantes'")
    .replaceAll("'retenciones-facturas-externas'", "'sd-fiscal-externas'")
    .replaceAll("'retenciones-logos'", "'sd-fiscal-logos'");
  if (name.endsWith('LibroFiscal.tsx')) {
    js = js
      .replace(/(title: "Ver factura ensamblada[^"]+", onClick: )\(\) =>/g, '$1async () =>')
      .replace(
        /supabase\.storage\.from\('comprobantes'\)\.getPublicUrl\(([^)]+)\)\.data\.publicUrl/g,
        'await urlComprobante($1)',
      );
  }
  if (name.endsWith('empresasReceptoras.repository.ts')) {
    js = js.replace(/try \{\s*const \{ error: errSubida \} = await supabase\.storage[\s\S]*?catch \{\s*\}/g, '');
  }
  if (name.endsWith('agenteCondiciones.repository.ts')) {
    js =
      "import {empresaActual} from './../../../../../src/services/gtAdapter.js';\n" +
      js.replace(
        "rpc('retencion_agente_condicion', { p_impuesto",
        "rpc('retencion_agente_condicion', { p_empresa:empresaActual().id,p_impuesto",
      );
  }
  js = js.replaceAll("'react-router-dom'", "'./../../../../../src/services/gtAdapter.js'");
  js = js
    .replaceAll('./../../../../../src/services/gtAdapter.js', '#fiscal-producto')
    .replaceAll("'ordenes'", "'sd_gt_ordenes'")
    .replaceAll("'compras_directas'", "'sd_gt_compras'")
    .replaceAll("'servicios_directos'", "'sd_gt_servicios'")
    .replaceAll("'admin_empresas'", "'sd_gt_empresas'");
  if (name.endsWith('empresaActual.ts'))
    js =
      "import {empresaActual as principal} from '#fiscal-producto';\n" +
      js
        .replace('if (id === ID_GT', 'if(id===principal().id)return true; if (id === ID_GT')
        .replace('empresaPorDefecto(lista, leerGuardada())', 'empresaPorDefecto(lista, principal().id)');
  if (name.endsWith('retenciones.repository.ts'))
    js =
      "import {empresaActual} from '#fiscal-producto';\n" +
      js
        .replaceAll("from(TABLE).select('*')", "from(TABLE).select('*').eq('empresa_id',empresaActual().id)")
        .replace(
          ".select('id, created_at, oc_creada_en, oc_emitida_en, estado, retencion_momento')",
          ".select('id, created_at, oc_creada_en, oc_emitida_en, estado, retencion_momento').eq('empresa_id',empresaActual().id)",
        );
  if (name.endsWith('reintegrosRetenciones.repository.ts'))
    js = js.replace("empresaId: 'sin-empresa', ordenId: o.ordenId", 'empresaId: o.empresaId, ordenId: o.ordenId');
  if (name.endsWith('retencionesFiscal.repository.ts'))
    js =
      "import {conceptosDeFilaGt} from '../../conceptos.js'; export {conceptosDeFilaGt};\n" +
      js.replace(/export function conceptosDeFilaGt\(r\) \{[\s\S]*?\n\}/, '');
  js = js.replaceAll('SD-BIZ 1127, C.A.', 'SD-BIZ').replaceAll('golden-touch', 'sd-biz');
  if (js.includes("'sin-empresa'") && !name.endsWith('empresaActual.ts')) {
    js =
      "import {empresaActual as empresaPrincipal} from '#fiscal-producto';\n" +
      js.replaceAll("'sin-empresa'", 'empresaPrincipal().id');
  }
  if (name.endsWith('agenteCondiciones.repository.ts'))
    js = js
      .replace(".or('id.eq.sin-empresa,clave.eq.sd_biz,rif.ilike.%sin-rif%')", ".eq('id',empresaActual().id)")
      .replaceAll(
        'if (empresaId && (await regimenPorEmpresaDisponible()))',
        'empresaId??=empresaActual().id; if (empresaId && (await regimenPorEmpresaDisponible()))',
      );
  if (name.startsWith('modules/rrhh/') || name === 'shared/lib/empresasRrhh.ts') {
    js = js
      .replace(/'Teléfono: 0414-[^']*touchgolden[^']*'/g, 'emp.contacto')
      .replace(
        /'(?:ORLANDO (?:SIMON )?MOLINA(?: CHACON)?|LEYDIS RENGEL|JESÚS (?:ENRIQUE )?LOZADA)'/g,
        "'Representante autorizado'",
      )
      .replace(/'(?:C.I. |V-)\d{2}\.\d{3}\.\d{3}'/g, "''");
    js = js
      .replaceAll('ORLANDO MOLINA', 'Presidencia')
      .replaceAll('LEYDIS RENGEL', 'Administración')
      .replaceAll('JES\\u00DAS LOZADA', 'Gerencia')
      .replaceAll('Jesús Lozada', 'el responsable de gerencia')
      .replaceAll('esJesusLozada', 'esDirectorGeneral')
      .replace(
        "n.includes('JESUS') && n.includes('LOZADA')",
        "/DIRECTOR GENERAL|GERENTE GENERAL/.test(norm(p.cargo||''))",
      )
      .replaceAll('GT / MTO', 'por empresa')
      .replaceAll('Nómina GT', 'Nómina')
      .replaceAll('igual que la de GT', 'desde RRHH')
      .replaceAll('MTO, GT2', 'SD, SD2')
      .replaceAll('SERV, GT2', 'SERV, SD2')
      .replace("{ GT: 'SD', MTO: 'SD' }", "{ SD:'SD' }")
      .replace(/golden: .*?,\n/, "golden: '/logo.png',\n")
      .replace(/await dibujarContain\(ctx, LOGOS\.(firma|goldenSello),[^;]+;/g, 'ctx.save();ctx.restore();');
    if (name.endsWith('/nomina.repository.ts'))
      js = js.replace(/export async function pagarRenglon[\s\S]*?(?=export async function eliminarNomina)/, '');
    js = js
      .replace(
        'useSyncExternalStore(suscribirEmpresas, versionEmpresas)',
        'useSyncExternalStore(suscribirEmpresas, versionEmpresas, versionEmpresas)',
      )
      .replaceAll('#/app/tesoreria', '#pagos-rrhh');
    js = js
      .replaceAll("'sd_fiscal_config'", "'sd_rrhh_config'")
      .replaceAll("'GT'", "'SD'")
      .replaceAll("'MTO'", "'SD'")
      .replaceAll('gt.rrhh.', 'sd.rrhh.')
      .replaceAll("'#/app/rrhh'", "'#rrhh'")
      .replaceAll("'react-router-dom'", "'#fiscal-producto'");
  }
  write(name.replace(/\.tsx?$/, '.js'), js);
}
visit('modules/inventario/DepositoMinaMovilView.tsx');
visit('styles/theme.css');
visit('styles/surtidor.css');
for (const f of [
  'rrhh/RrhhPage.tsx',
  'inventario/busquedaProductos.ts',
  'inventario/recepcionDetalleTraslado.ts',
  'salidas/salidaTemporalAjuste.ts',
])
  visit('modules/' + f);
visit('styles/retenciones-movil.css');
for (const name of [
  'retenciones/RetencionesPage',
  'retenciones/RetencionesMovilView',
  'libroFiscal/LibroFiscal',
  'libroFiscal/PeriodosRetencion',
  'libroFiscal/AuditoriaRetenciones',
  'retenciones/ReportesView',
])
  visit('modules/' + name + '.tsx');
const sql = Object.fromEntries(
  ['gt-1.0.0', 'gt-1.1.0', 'rrhh-1.0', 'pagos-rrhh', 'comercial'].map((name) => [
    name,
    createHash('sha256')
      .update(fs.readFileSync('database/' + name + '.sql', 'utf8').replaceAll('\r', ''))
      .digest('hex'),
  ]),
);
write('manifest.json', JSON.stringify({ rev, fuentes, hashes, sql }, null, 2) + '\n');
console.log(seen.size, [...deps]);
