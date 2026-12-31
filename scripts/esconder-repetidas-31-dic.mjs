/**
 * Esconde una sola vez dos fichas repetidas, a pedido del dueño el 31-dic-2026.
 *
 * No borra nada: deja la ficha sin stock e inactiva. Actúa solo si precio y stock siguen como se
 * leyeron y si la ficha que la reemplaza está visible y con stock. Para volver atrás: active true y
 * el stock que queda en el registro. Corre antes de `next build`, solo en producción, y nunca hace
 * fallar el build.
 */
import { pathToFileURL } from 'node:url';

const VENCE = '2026-12-31T23:59:00-03:00';

/** [dirección repetida, precio leído, stock leído, código de la ficha que queda] */
export const REPETIDAS = [
  ['set-escolar-5und', 2490, 14, 'TOR34196'],
  ['banderitas-senalizadoras', 3890, 2, 'TOR28090'],
];

export async function esconder(supabase, log = console.log) {
  for (const [slug, precio, stock, queda] of REPETIDAS) {
    const { data: buena, error: e1 } = await supabase.from('products').select('active, stock').eq('sku', queda);
    if (e1 || buena.length !== 1 || !buena[0].active || !(buena[0].stock > 0)) { log(`[repetidas] ${slug}: ${queda} no está a la vista; no se toca`); continue; }
    const { data, error } = await supabase.from('products').select('id, price, stock, stock_ocoa, stock_local21, active').eq('slug', slug);
    if (error || data.length !== 1) { log(`[repetidas] ${slug}: ${error?.message || `${data.length} filas`}`); continue; }
    const [p] = data;
    if (!p.active && Number(p.stock) === 0) { log(`[repetidas] ${slug}: ya estaba escondida`); continue; }
    if (Number(p.price) !== precio || Number(p.stock) !== stock) { log(`[repetidas] ${slug}: en vivo ${p.price} y ${p.stock}; no se toca`); continue; }
    const { data: hecho, error: e2 } = await supabase.from('products')
      .update({ active: false, stock: 0, stock_ocoa: 0, stock_local21: 0 }).eq('id', p.id).eq('stock', p.stock).select('id');
    log(`[repetidas] ${slug}: ${e2 || hecho.length !== 1 ? `error ${e2?.message || 'sin cambio'}` : 'escondida'} | antes: ${p.price} y ${p.stock} (Ocoa ${p.stock_ocoa}, Local 21 ${p.stock_local21})`);
  }
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[repetidas] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[repetidas] omitido: carga vencida');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[repetidas] omitido: falta configuración de la base');
  const { createClient } = await import('@supabase/supabase-js');
  await esconder(createClient(url, key, { auth: { persistSession: false } }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[repetidas] no se aplicó: ${e.message}`));
}
