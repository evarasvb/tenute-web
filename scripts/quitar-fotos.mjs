/**
 * Retiro único de fotos que muestran otro producto (scripts/fotos-28-dic-2026.json).
 *
 * Corre antes de `next build`, solo en el despliegue de producción, con la
 * configuración que la app ya tiene en Vercel. Nunca hace fallar el build.
 *
 * - Toca solo `image_url`. Ni precio, ni stock, ni nombre, ni el archivo de la foto.
 * - Escribe en el registro la foto anterior ANTES de quitarla, para poder devolverla.
 * - Deja de actuar después de VENCE, para no borrar las fotos correctas que se suban.
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const VENCE = '2026-12-28T19:45:00-03:00';

export async function quitarFotos(supabase, lista, log = console.log) {
  const r = { quitadas: 0, yaSinFoto: 0, noEncontrados: [], errores: [] };

  const { data, error } = await supabase
    .from('products')
    .select('id, slug, image_url')
    .in('slug', lista.map((x) => x.slug));
  if (error) throw new Error(`lectura: ${error.message}`);

  for (const { slug } of lista) {
    const filas = data.filter((p) => p.slug === slug);
    if (filas.length !== 1) { r.noEncontrados.push(`${slug} (${filas.length})`); continue; }
    const [p] = filas;
    if (!p.image_url) { r.yaSinFoto++; continue; }

    log(`[fotos] antes ${slug} | ${p.image_url}`);
    const { data: hecho, error: err } = await supabase
      .from('products')
      .update({ image_url: null })
      .eq('id', p.id)
      .eq('image_url', p.image_url)
      .select('image_url');
    if (err || hecho.length !== 1 || hecho[0].image_url !== null) {
      r.errores.push(`${slug}: ${err?.message || 'sin cambio'}`);
      continue;
    }
    r.quitadas++;
  }

  log(`[fotos] quitadas ${r.quitadas}, ya sin foto ${r.yaSinFoto}, no encontrados ${r.noEncontrados.length}, errores ${r.errores.length}, total ${lista.length}`);
  for (const k of ['noEncontrados', 'errores']) for (const x of r[k]) log(`[fotos] ${k}: ${x}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[fotos] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[fotos] omitido: retiro vencido');

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[fotos] omitido: falta configuración de la base');

  const { createClient } = await import('@supabase/supabase-js');
  const lista = JSON.parse(fs.readFileSync(new URL('./fotos-28-dic-2026.json', import.meta.url), 'utf8'));
  await quitarFotos(createClient(url, key, { auth: { persistSession: false } }), lista);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[fotos] no se aplicó: ${e.message}`));
}
