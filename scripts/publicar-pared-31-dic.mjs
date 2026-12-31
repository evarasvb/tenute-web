/**
 * Publicación única de 11 productos de la pared del local, aprobada por el dueño el 31-dic-2026.
 *
 * Mismas reglas que publicar-conteo-31-dic.mjs, de donde viene `publicar`: cambia una ficha solo si
 * precio y stock siguen como se leyeron, crea solo lo que no existe y deja el respaldo en el registro.
 *
 * Tijera, regla, goma y lápices conservan la cantidad que el dueño contó esa misma mañana: la foto
 * de la pared muestra solo una parte. Ahí cambia nada más el precio.
 */
import { pathToFileURL } from 'node:url';
import { publicar } from './publicar-conteo-31-dic.mjs';

const VENCE = '2026-12-31T20:00:00-03:00';
const OFICINA = 'Artículos de oficina';

/** `antes` = [precio, stock] leídos el 31-dic. */
export const EXISTENTES = [
  { sku: 'TOR32116', antes: [1690, 10], price: 1990, stock: 18 },
  { sku: 'TORRE0922', antes: [2000, 7], price: 1990, stock: 4 },
  { sku: 'JMITIJEHOL004', antes: [1390, 50], price: 1490, stock: 50 },
  { sku: 'JMIREGLBEI004', antes: [310, 200], price: 350, stock: 200 },
  { sku: '7_806705566995', antes: [610, 50], price: 450, stock: 50 },
  { sku: 'TENUTE-GRAFITO-COLON-HB-X12', antes: [899, 20], price: 890, stock: 20 },
];

const n = (sku, slug, name, description, brand, unit, price, stock, foto) =>
  ({ sku, slug, name, description, brand, unit, price, stock, foto, categoria: OFICINA });

export const NUEVOS = [
  n('TENUTE-BOLIGRAFO-4-COLORES', 'boligrafo-torre-4-en-1', 'Bolígrafo Torre 4 en 1, 4 colores',
    'Bolígrafo de pasta Torre 4 en 1, con 4 colores de tinta en un solo lápiz. Para escribir y destacar apuntes. Se vende por unidad.', 'TORRE', 'UN', 1990, 1, 'boligrafo-torre-4-en-1.jpg'),
  n('TENUTE-LAMINAS-CORCHO-20X30-X2', 'laminas-corcho-art-craft-20x30-2-unidades', 'Láminas de corcho Art & Craft 20 x 30 cm, 2 unidades',
    'Láminas de corcho Art & Craft de 20 x 30 cm y 2 mm de grosor aproximado. Para manualidades, maquetas y trabajos escolares. Se vende por paquete de 2 láminas.', 'ART & CRAFT', 'PACK', 1990, 2, 'laminas-corcho-art-craft-20x30.jpg'),
  n('TENUTE-OLEOS-LAVORO-X12', 'set-oleos-lavoro-art-12-ml', 'Set de óleos Lavoro Art, tubos de 12 ml',
    'Set de óleos Lavoro Art en tubos de 12 ml, colores surtidos. Para pintura artística. Se vende por set.', 'LAVORO', 'UN', 4490, 1, 'set-oleos-lavoro-12ml.jpg'),
  n('TENUTE-ORGANIZADOR-LLAVES-MAXCRIL', 'organizador-llaves-maxcril-8-llaveros', 'Organizador de llaves Maxcril con 8 llaveros',
    'Organizador de llaves Maxcril con soporte y 8 llaveros de colores. Para ordenar e identificar llaves en casa u oficina. Se vende por set.', 'MAXCRIL', 'UN', 3650, 1, 'organizador-llaves-maxcril-8.jpg'),
  n('TENUTE-REPUESTO-CARTONERO-TORRE-18MM', 'repuesto-cartonero-torre-18-mm-10-hojas', 'Repuesto cartonero Torre 18 mm, 10 hojas',
    'Hojas de repuesto Torre de 18 mm para cuchillo cartonero grande. Manejar con cuidado y mantener fuera del alcance de los niños. Se vende por estuche de 10 hojas.', 'TORRE', 'PACK', 890, 1, 'repuesto-cartonero-torre-18mm.jpg'),
];

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[pared] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[pared] omitido: carga vencida');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[pared] omitido: falta configuración de la base');
  const { createClient } = await import('@supabase/supabase-js');
  await publicar(createClient(url, key, { auth: { persistSession: false } }), (m) => console.log(m.replace('[conteo]', '[pared]')), EXISTENTES, NUEVOS);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[pared] no se aplicó: ${e.message}`));
}
