/**
 * Corrección única de 4 productos, aprobada por el dueño el 28-dic-2026.
 *
 * Corre antes de `next build`, solo en el despliegue de producción. Nunca hace fallar el build.
 *
 * - Cambia un valor solo si el que está en la base es `antes`; si alguien lo movió, lo deja y lo registra.
 * - El stock nuevo se reparte entre Ocoa y Local 21 en la misma proporción que tenía.
 * - Al cambiar un precio borra `compare_price`, para no mostrar un descuento falso.
 * - Deja de actuar después de VENCE, para no pisar ventas ni cambios posteriores.
 */
import { pathToFileURL } from 'node:url';

const VENCE = '2026-12-30T00:00:00-03:00';

export const CORRECCIONES = [
  { sku: 'PRI51101', campo: 'stock', antes: 270, despues: 0 }, // virutilla: ya no queda
  { sku: 'PRI85370', campo: 'stock', antes: 131, despues: 13100 }, // 131 paquetes de 100 sobres, se vende por sobre
  { sku: null, slug: 'cinta-embalaje-transparente-48mm', campo: 'stock', antes: 2160, despues: 60 }, // paquetes de 36 cintas
  { sku: 'ADITEE1500185', campo: 'price', antes: 500, despues: 740 },
];

export async function corregir(supabase, lista = CORRECCIONES, log = console.log) {
  const r = { cambiados: 0, yaEstaban: 0, distintos: 0, errores: 0 };
  for (const { sku, slug, campo, antes, despues } of lista) {
    const nombre = sku || slug;
    const { data, error } = await supabase
      .from('products').select('id, price, stock, stock_ocoa, stock_local21').eq(sku ? 'sku' : 'slug', nombre);
    if (error || data.length !== 1) { r.errores++; log(`[4] ${nombre}: ${error?.message || `${data.length} filas`}`); continue; }
    const [p] = data;
    const actual = Number(p[campo]);
    if (actual === despues) { r.yaEstaban++; continue; }
    if (actual !== antes) { r.distintos++; log(`[4] ${nombre}: en vivo ${actual}, esperado ${antes}; no se toca`); continue; }

    let cambio = { price: despues, compare_price: null };
    if (campo === 'stock') {
      const ocoa = Math.round(((Number(p.stock_ocoa) || 0) / antes) * despues);
      cambio = { stock: despues, stock_ocoa: ocoa, stock_local21: despues - ocoa };
    }
    const { data: hecho, error: err } = await supabase
      .from('products').update(cambio).eq('id', p.id).eq(campo, p[campo]).select('price, stock');
    if (err || hecho.length !== 1 || Number(hecho[0][campo]) !== despues) { r.errores++; log(`[4] ${nombre}: ${err?.message || 'sin cambio'}`); continue; }
    r.cambiados++;
    log(`[4] ${nombre} ${campo}: ${antes} -> ${despues} (antes Ocoa ${p.stock_ocoa}, Local 21 ${p.stock_local21})`);
  }
  log(`[4] cambiados ${r.cambiados}, ya estaban ${r.yaEstaban}, distintos ${r.distintos}, errores ${r.errores}, total ${lista.length}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[4] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[4] omitido: carga vencida');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[4] omitido: falta configuración de la base');
  const { createClient } = await import('@supabase/supabase-js');
  await corregir(createClient(url, key, { auth: { persistSession: false } }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[4] no se aplicó: ${e.message}`));
}
