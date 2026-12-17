import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { createHash } from 'node:crypto';
const cwd = process.argv[2],
  rev = '268822096d64985ca2b4f2641d977f408e4d1e66';
if (
  execFileSync('git', ['rev-parse', 'HEAD'], { cwd }).toString().trim() !== rev ||
  execFileSync('git', ['status', '--porcelain', '--', 'src'], { cwd }).length
)
  throw Error('Se requiere GT limpio en ' + rev);
const dest = 'packages/fiscal-gt/1.0.0/',
  seen = new Set(),
  hashes = {},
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
        /^(modules\/(libroFiscal|retenciones)\/|shared\/(ui\/(Modal|Toast|EmptyState|SearchSelect|CompartirWhatsapp)|lib\/(rangosFecha|todasLasFilas|rif|texto|format|pdfSafe|comprimirImagen|minimizadas))$)/.test(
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
  write(name.replace(/\.tsx?$/, '.js'), js);
}
visit('styles/theme.css');
visit('styles/retenciones-movil.css');
for (const name of [
  'libroFiscal/LibroFiscal',
  'libroFiscal/PeriodosRetencion',
  'libroFiscal/AuditoriaRetenciones',
  'retenciones/ReportesView',
])
  visit('modules/' + name + '.tsx');
write('manifest.json', JSON.stringify({ rev, hashes }, null, 2) + '\n');
console.log(seen.size, [...deps]);
