/**
 * Carga única de precios corregidos (scripts/precios-27-dic-2026.json).
 *
 * Corre antes de `next build`, solo en el despliegue de producción, con la
 * configuración que la app ya tiene en Vercel. Nunca hace fallar el build.
 *
 * - Cambia un precio solo si el que está en la base es `antes`, redondeado a peso.
 * - Toca `price` y borra `compare_price`: el tachado viejo mostraría un descuento
 *   falso (ej. $138 con $7.935 tachado). Ni stock, ni costo, ni nombre.
 * - Un producto sin código en la base se busca por `slug`.
 * - Las listas anteriores ya se aplicaron y quedan solo como registro.
 * - Deja de actuar después de VENCE, para no pisar cambios posteriores.
 * - Para revertir: intercambiar `antes` y `despues` y mover VENCE (el tachado no vuelve).
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const VENCE = '2027-01-03T00:00:00-03:00';

export async function aplicarPrecios(supabase, lista, log = console.log) {
  const r = { cambiados: 0, yaEstaban: 0, distintos: [], noEncontrados: [], errores: [] };
  const porSku = new Map();

  for (let i = 0; i < lista.length; i += 100) {
    const skus = lista.slice(i, i + 100).map((x) => x.sku);
    const { data, error } = await supabase.from('products').select('id, sku, price').in('sku', skus);
    if (error) throw new Error(`lectura: ${error.message}`);
    for (const p of data) porSku.set(p.sku, [...(porSku.get(p.sku) || []), p]);
  }

  for (const { sku, slug } of lista.filter((x) => x.slug)) {
    const { data, error } = await supabase.from('products').select('id, sku, price').in('slug', [slug]);
    if (error) throw new Error(`lectura: ${error.message}`);
    porSku.set(sku, data);
  }

  for (const { sku, antes, despues } of lista) {
    const filas = porSku.get(sku) || [];
    if (filas.length !== 1) { r.noEncontrados.push(`${sku} (${filas.length})`); continue; }
    const [p] = filas;
    if (Number(p.price) === despues) { r.yaEstaban++; continue; }
    if (Math.round(Number(p.price)) !== antes) { r.distintos.push(`${sku}: en vivo ${p.price}, esperado ${antes}`); continue; }

    const { data, error } = await supabase
      .from('products')
      .update({ price: despues, compare_price: null })
      .eq('id', p.id)
      .eq('price', p.price)
      .select('price');
    if (error || data.length !== 1 || Number(data[0].price) !== despues) {
      r.errores.push(`${sku}: ${error?.message || 'sin cambio'}`);
      continue;
    }
    r.cambiados++;
    log(`[precios] ${sku}: ${antes} -> ${despues}`);
  }

  log(`[precios] cambiados ${r.cambiados}, ya estaban ${r.yaEstaban}, distintos ${r.distintos.length}, no encontrados ${r.noEncontrados.length}, errores ${r.errores.length}, total ${lista.length}`);
  for (const k of ['distintos', 'noEncontrados', 'errores']) for (const x of r[k]) log(`[precios] ${k}: ${x}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[precios] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[precios] omitido: carga vencida');

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[precios] omitido: falta configuración de la base');

  const { createClient } = await import('@supabase/supabase-js');
  const lista = JSON.parse(fs.readFileSync(new URL('./precios-27-dic-2026.json', import.meta.url), 'utf8'));
  await aplicarPrecios(createClient(url, key, { auth: { persistSession: false } }), lista);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[precios] no se aplicó: ${e.message}`));
}
