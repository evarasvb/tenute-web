/**
 * Carga única de descripciones (scripts/textos-28-dic-2026.json).
 *
 * Corre antes de `next build`, solo en el despliegue de producción, con la
 * configuración que la app ya tiene en Vercel. Nunca hace fallar el build.
 *
 * - Toca solo `description`. Ni nombre, ni precio, ni stock, ni foto.
 * - Reemplaza la descripción vacía y la automática ("MARCA — NOMBRE DEL PRODUCTO").
 *   Una descripción escrita a mano se respeta y queda en el registro.
 * - Deja de actuar después de VENCE, para no pisar cambios posteriores.
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const VENCE = '2027-01-10T00:00:00-03:00';
const limpio = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Vacía, igual al nombre, o con la forma "MARCA — NOMBRE" que puso la carga de abril. */
export function esAutomatica(descripcion, nombre) {
  const d = limpio(descripcion);
  const n = limpio(nombre);
  return d === '' || d === n || (d.endsWith(`— ${n}`) && d.length - n.length <= 30);
}

export async function aplicarTextos(supabase, lista, log = console.log) {
  const r = { cambiados: 0, yaEstaban: 0, escritosAMano: [], noEncontrados: [], errores: [] };
  const porSlug = new Map();

  for (let i = 0; i < lista.length; i += 50) {
    const slugs = lista.slice(i, i + 50).map((x) => x.slug);
    const { data, error } = await supabase.from('products').select('id, slug, name, description').in('slug', slugs);
    if (error) throw new Error(`lectura: ${error.message}`);
    for (const p of data) porSlug.set(p.slug, [...(porSlug.get(p.slug) || []), p]);
  }

  const uno = async ({ slug, texto }) => {
    const filas = porSlug.get(slug) || [];
    if (filas.length !== 1) return r.noEncontrados.push(`${slug} (${filas.length})`);
    const [p] = filas;
    if (p.description === texto) return r.yaEstaban++;
    if (!esAutomatica(p.description, p.name)) return r.escritosAMano.push(slug);
    const { data, error } = await supabase
      .from('products').update({ description: texto }).eq('id', p.id).select('description');
    if (error || data.length !== 1 || data[0].description !== texto) return r.errores.push(`${slug}: ${error?.message || 'sin cambio'}`);
    return r.cambiados++;
  };
  for (let i = 0; i < lista.length; i += 10) await Promise.all(lista.slice(i, i + 10).map(uno));

  log(`[textos] cambiados ${r.cambiados}, ya estaban ${r.yaEstaban}, escritos a mano ${r.escritosAMano.length}, no encontrados ${r.noEncontrados.length}, errores ${r.errores.length}, total ${lista.length}`);
  for (const k of ['escritosAMano', 'noEncontrados', 'errores']) for (const x of r[k]) log(`[textos] ${k}: ${x}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[textos] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[textos] omitido: carga vencida');

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[textos] omitido: falta configuración de la base');

  const { createClient } = await import('@supabase/supabase-js');
  const lista = JSON.parse(fs.readFileSync(new URL('./textos-28-dic-2026.json', import.meta.url), 'utf8'));
  await aplicarTextos(createClient(url, key, { auth: { persistSession: false } }), lista);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[textos] no se aplicó: ${e.message}`));
}
