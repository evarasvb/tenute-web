/**
 * Carga única de stock contado (scripts/stock-28-dic-2026.json).
 *
 * Corre antes de `next build`, solo en el despliegue de producción, con la
 * configuración que la app ya tiene en Vercel. Nunca hace fallar el build.
 *
 * - Cambia el stock solo si el total que está en la base es `antes`.
 * - Toca `stock`, `stock_ocoa` y `stock_local21`. Ni precio, ni `active`, ni nombre.
 * - Deja de actuar después de VENCE, para no pisar ventas ni cambios posteriores.
 * - El registro muestra el stock anterior de cada bodega, por si hay que revertir.
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const VENCE = '2026-12-30T00:00:00-03:00';

export async function aplicarStock(supabase, lista, log = console.log) {
  const r = { cambiados: 0, yaEstaban: 0, distintos: [], noEncontrados: [], errores: [] };

  const { data, error } = await supabase
    .from('products')
    .select('id, sku, stock, stock_ocoa, stock_local21')
    .in('sku', lista.map((x) => x.sku));
  if (error) throw new Error(`lectura: ${error.message}`);

  for (const { sku, antes, ocoa, local21 } of lista) {
    const filas = data.filter((p) => p.sku === sku);
    if (filas.length !== 1) { r.noEncontrados.push(`${sku} (${filas.length})`); continue; }
    const [p] = filas;
    const total = ocoa + local21;
    if (p.stock === total) { r.yaEstaban++; continue; }
    if (p.stock !== antes) { r.distintos.push(`${sku}: en vivo ${p.stock}, esperado ${antes}`); continue; }

    const { data: hecho, error: err } = await supabase
      .from('products')
      .update({ stock: total, stock_ocoa: ocoa, stock_local21: local21 })
      .eq('id', p.id)
      .eq('stock', antes)
      .select('stock');
    if (err || hecho.length !== 1 || hecho[0].stock !== total) {
      r.errores.push(`${sku}: ${err?.message || 'sin cambio'}`);
      continue;
    }
    r.cambiados++;
    log(`[stock] ${sku}: ${antes} -> ${total} (antes Ocoa ${p.stock_ocoa}, Local 21 ${p.stock_local21})`);
  }

  log(`[stock] cambiados ${r.cambiados}, ya estaban ${r.yaEstaban}, distintos ${r.distintos.length}, no encontrados ${r.noEncontrados.length}, errores ${r.errores.length}, total ${lista.length}`);
  for (const k of ['distintos', 'noEncontrados', 'errores']) for (const x of r[k]) log(`[stock] ${k}: ${x}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[stock] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[stock] omitido: carga vencida');

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[stock] omitido: falta configuración de la base');

  const { createClient } = await import('@supabase/supabase-js');
  const lista = JSON.parse(fs.readFileSync(new URL('./stock-28-dic-2026.json', import.meta.url), 'utf8'));
  await aplicarStock(createClient(url, key, { auth: { persistSession: false } }), lista);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[stock] no se aplicó: ${e.message}`));
}
