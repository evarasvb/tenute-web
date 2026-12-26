/**
 * Alta única de la silla ISO azul.
 *
 * Corre antes de `next build`, solo en el despliegue de producción, con la
 * configuración que la app ya tiene en Vercel. Nunca hace fallar el build.
 *
 * - Crea el producto solo si no existe otro con el mismo código o dirección.
 * - Nunca modifica ni borra productos que ya están.
 * - Deja de actuar después de VENCE: si se elimina en el panel, no vuelve.
 */
import { pathToFileURL } from 'node:url';

const VENCE = '2026-12-27T00:00:00-03:00';
const CATEGORIAS = ['mobiliario', 'muebles-ergonomia', 'articulos-oficina', 'oficina'];

export const SILLA = {
  name: 'Silla ISO plástica azul apilable',
  slug: 'silla-iso-azul-apilable',
  sku: 'VMP-SILLA-ISO-AZUL',
  description:
    'Silla ISO azul de plástico con estructura metálica, nueva y apilable. Para sala de espera, oficina, reuniones o actos. ' +
    '$22.990 cada una, IVA incluido. Desde 10 sillas, $20.990 c/u; las 100 juntas, $1.990.000: ese precio se pide por WhatsApp. ' +
    'Retiro en Ocoa (Hijuelas) y entrega en la zona. Para enviar a otras regiones, cotiza antes el flete por WhatsApp. ' +
    'Imagen referencial.',
  price: 22990,
  stock: 100,
  stock_ocoa: 100,
  stock_local21: 0,
  image_url: 'https://www.tenute.cl/productos/silla-iso-azul-referencial.jpg',
  unit: 'UN',
  active: true,
};

export async function cargarSilla(supabase, log = console.log) {
  for (const campo of ['sku', 'slug']) {
    const { data, error } = await supabase.from('products').select('id').eq(campo, SILLA[campo]).limit(1);
    if (error) throw new Error(`lectura: ${error.message}`);
    if (data.length > 0) { log(`[silla] ya existe (${campo}), no se toca`); return 'existe'; }
  }

  const { data: cats, error: errCat } = await supabase.from('categories').select('id, slug').in('slug', CATEGORIAS);
  if (errCat) throw new Error(`categorías: ${errCat.message}`);
  const slug = CATEGORIAS.find((s) => cats.some((c) => c.slug === s));
  const category_id = cats.find((c) => c.slug === slug)?.id ?? null;

  const { data, error } = await supabase
    .from('products')
    .insert({ ...SILLA, category_id })
    .select('price, stock, active');
  if (error) throw new Error(`alta: ${error.message}`);
  log(`[silla] creada en ${slug || 'sin categoría'}: precio ${data[0].price}, stock ${data[0].stock}, activa ${data[0].active}`);
  return 'creada';
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[silla] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[silla] omitido: carga vencida');

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[silla] omitido: falta configuración de la base');

  const { createClient } = await import('@supabase/supabase-js');
  await cargarSilla(createClient(url, key, { auth: { persistSession: false } }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[silla] no se creó: ${e.message}`));
}
