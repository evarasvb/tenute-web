/**
 * Carga única de fotos del proveedor (scripts/foto-bandeja-6.json), revisadas a ojo
 * contra el código, el nombre y el material de cada producto.
 *
 * Corre antes de `next build`, solo en el despliegue de producción, con la
 * configuración que la app ya tiene en Vercel. Nunca hace fallar el build.
 *
 * - Toca solo `image_url`. Pisa una foto existente solo en los productos marcados
 *   `reemplaza`, y nunca una que ya venga de esta carga (`proveedor/`).
 * - Guarda cada foto en el almacenamiento con un nombre nuevo; no reemplaza ni borra archivos.
 * - Para deshacer: volver a poner la dirección anterior, que queda en el registro del build.
 * - Deja de actuar después de VENCE.
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const VENCE = '2026-12-29T23:59:00-03:00';
const MAX = 5 * 1024 * 1024;
const BUCKET = 'products';

/** Tipo según los primeros bytes, no según lo que diga el servidor. */
export function tipo(b) {
  if (b[0] === 0xff && b[1] === 0xd8) return ['image/jpeg', 'jpg'];
  if (b.toString('latin1', 1, 4) === 'PNG') return ['image/png', 'png'];
  if (b.toString('latin1', 0, 3) === 'GIF') return ['image/gif', 'gif'];
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return ['image/webp', 'webp'];
  return null;
}

/** En la ficha, la misma foto (mismo nombre de archivo) en su tamaño grande. */
export function fotoGrande(html, foto) {
  const archivo = foto.split('/').pop();
  const urls = [...html.matchAll(/"(?:full|img)":"([^"]+)"/g)].map((m) => m[1].replaceAll('\\/', '/'));
  return urls.filter((u) => u.startsWith(new URL(foto).origin + '/') && u.split('/').pop() === archivo).at(-1);
}

async function pedir(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

async function bajar(url) {
  const b = Buffer.from(await (await pedir(url)).arrayBuffer());
  const t = tipo(b);
  if (!t) throw new Error('no es una imagen');
  if (b.length > MAX) throw new Error(`pesa ${b.length}`);
  return { b, t };
}

async function mejorFoto({ foto, ficha }) {
  const chica = await bajar(foto);
  if (!ficha) return chica;
  try {
    const url = fotoGrande(await (await pedir(ficha)).text(), foto);
    const grande = url && (await bajar(url));
    return grande && grande.b.length > chica.b.length ? grande : chica;
  } catch {
    return chica;
  }
}

export async function ponerFotos(supabase, lista, log = console.log) {
  const r = { puestas: 0, yaTenian: 0, noEncontrados: [], errores: [] };

  const { data, error } = await supabase
    .from('products')
    .select('id, slug, image_url')
    .in('slug', lista.map((x) => x.slug));
  if (error) throw new Error(`lectura: ${error.message}`);

  for (const item of lista) {
    const { slug } = item;
    const filas = data.filter((p) => p.slug === slug);
    if (filas.length !== 1) { r.noEncontrados.push(`${slug} (${filas.length})`); continue; }
    const antes = filas[0].image_url || null;
    if (antes && (!item.reemplaza || antes.includes(`/${BUCKET}/proveedor/`))) { r.yaTenian++; continue; }
    try {
      const { b, t } = await mejorFoto(item);
      const ruta = `proveedor/${slug}.${t[1]}`;
      const sub = await supabase.storage.from(BUCKET).upload(ruta, b, { contentType: t[0], upsert: false });
      if (sub.error && !/exist/i.test(sub.error.message)) throw new Error(`subida: ${sub.error.message}`);
      const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(ruta);

      const cambio = supabase.from('products').update({ image_url: pub.publicUrl }).eq('id', filas[0].id);
      const { data: hecho, error: err } = await (antes
        ? cambio.eq('image_url', antes)
        : cambio.is('image_url', null)
      ).select('image_url');
      if (err || hecho.length !== 1) throw new Error(err?.message || 'sin cambio');
      r.puestas++;
      log(`[fotos] puesta ${slug} | ${BUCKET}/${ruta} | ${b.length} bytes | antes: ${antes}`);
    } catch (e) {
      r.errores.push(`${slug}: ${e.message}`);
    }
  }

  log(`[fotos] puestas ${r.puestas}, ya tenían ${r.yaTenian}, no encontrados ${r.noEncontrados.length}, errores ${r.errores.length}, total ${lista.length}`);
  for (const k of ['noEncontrados', 'errores']) for (const x of r[k]) log(`[fotos] ${k}: ${x}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[fotos] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[fotos] omitido: carga vencida');

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[fotos] omitido: falta configuración de la base');

  const { createClient } = await import('@supabase/supabase-js');
  const lista = JSON.parse(fs.readFileSync(new URL('./foto-bandeja-6.json', import.meta.url), 'utf8'));
  await ponerFotos(createClient(url, key, { auth: { persistSession: false } }), lista);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[fotos] no se aplicó: ${e.message}`));
}
