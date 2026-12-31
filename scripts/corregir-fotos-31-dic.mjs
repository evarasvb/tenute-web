/**
 * Corrección única de 3 fichas que mostraban la foto de otro producto (31-dic-2026).
 *
 * Corre antes de `next build`, solo en el despliegue de producción. Nunca hace fallar el build.
 *
 * - Cambia la foto solo si la actual es la equivocada (`catalog/<código>.jpg`).
 * - Corrige también la marca y, en la cinta, el texto que decía Fultons.
 * - No toca precio ni stock. Las fotos antiguas siguen en el almacenamiento, por si hay que volver.
 * - Deja de actuar después de VENCE.
 */
import { pathToFileURL } from 'node:url';

const VENCE = '2027-01-02T00:00:00-03:00';
const FOTOS = 'https://www.tenute.cl/productos/';

export const CORRECCIONES = [
  { sku: 'JMIREGLBEI004', foto: 'regla-plastica-jm-import-30cm.jpg', brand: 'JM IMPORT' }, // mostraba una carpeta roja
  { sku: 'JMITIJEHOL004', foto: 'tijera-jm-import-21cm.jpg', brand: 'JM IMPORT' }, // mostraba otra tijera, azul
  {
    sku: 'PNB401445', // mostraba una cinta Tesa
    foto: 'cinta-doble-contacto-lavoro-18mm.jpg',
    brand: 'LAVORO',
    description: 'Cinta doble contacto blanca Lavoro de 18 mm x 13,7 m. Pega por los dos lados. Se vende por rollo.',
  },
];

export async function corregir(supabase, log = console.log, lista = CORRECCIONES) {
  const r = { cambiados: 0, yaEstaban: 0, distintos: 0, errores: 0 };
  for (const { sku, foto, ...datos } of lista) {
    const { data, error } = await supabase.from('products').select('id, image_url, brand, description').eq('sku', sku);
    if (error || data.length !== 1) { r.errores++; log(`[fotos3] ${sku}: ${error?.message || `${data.length} filas`}`); continue; }
    const [p] = data;
    if (p.image_url === FOTOS + foto) { r.yaEstaban++; continue; }
    if (!p.image_url?.endsWith(`/catalog/${sku}.jpg`)) { r.distintos++; log(`[fotos3] ${sku}: foto ${p.image_url}; no se toca`); continue; }
    const { data: hecho, error: err } = await supabase
      .from('products').update({ ...datos, image_url: FOTOS + foto }).eq('id', p.id).eq('image_url', p.image_url).select('image_url');
    if (err || hecho.length !== 1) { r.errores++; log(`[fotos3] ${sku}: ${err?.message || 'sin cambio'}`); continue; }
    r.cambiados++;
    log(`[fotos3] ${sku} corregido | antes: ${p.image_url} | ${p.brand} | ${p.description}`);
  }
  log(`[fotos3] cambiados ${r.cambiados}, ya estaban ${r.yaEstaban}, distintos ${r.distintos}, errores ${r.errores}, total ${lista.length}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[fotos3] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[fotos3] omitido: carga vencida');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[fotos3] omitido: falta configuración de la base');
  const { createClient } = await import('@supabase/supabase-js');
  await corregir(createClient(url, key, { auth: { persistSession: false } }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[fotos3] no se aplicó: ${e.message}`));
}
