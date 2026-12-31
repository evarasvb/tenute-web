/**
 * Publicación única de 12 productos, aprobada por el dueño el 31-dic-2026.
 *
 * Corre antes de `next build`, solo en el despliegue de producción. Nunca hace fallar el build.
 *
 * - Los que ya están: cambia precio y stock solo si los dos siguen como se leyeron.
 *   Si alguien vendió o editó, lo deja y lo registra. La cantidad contada reemplaza al stock.
 * - Los nuevos: se crean solo si no existe otro con el mismo código o dirección.
 * - Al cambiar un precio borra `compare_price`, para no mostrar un descuento falso.
 * - Deja de actuar después de VENCE, para no pisar ventas ni cambios posteriores.
 */
import { pathToFileURL } from 'node:url';

const VENCE = '2026-12-31T16:00:00-03:00';
const FOTOS = 'https://www.tenute.cl/productos/';
const CATEGORIA = 'Artículos de oficina';

/** [código, precio antes, stock antes, precio, stock] */
export const EXISTENTES = [
  ['TOR32116', 1790, 9, 1690, 10],
  ['JMITIJEHOL004', 1129, 30, 1390, 50],
  ['7_806705566995', 690, 23, 610, 50],
  ['JMIREGLBEI004', 213, 35, 310, 200],
  ['PNB401445', 591, 3, 591, 6],
];

export const NUEVOS = [
  {
    sku: 'TENUTE-SCOTCH-500-12X25',
    slug: 'cinta-transparente-scotch-500-12mm-x-25m',
    name: 'Cinta transparente Scotch 500 3M 12 mm x 25 m',
    description:
      'Cinta adhesiva transparente Scotch 500 de 3M, de 12 mm x 25 m. Para cerrar sobres, envolver y pegar papel. Se vende por rollo.',
    brand: '3M SCOTCH',
    unit: 'UN',
    price: 646,
    stock: 50,
    foto: 'cinta-scotch-500-12mm-25m.jpg',
  },
  {
    sku: 'TOR35041',
    slug: 'cinta-doble-contacto-torre-12mm-x-50m',
    name: 'Cinta doble contacto Torre 12 mm x 50 m',
    description:
      'Cinta doble contacto Torre de 12 mm x 50 m. Pega por los dos lados, para que la cinta no se vea. Se vende por rollo.',
    brand: 'TORRE',
    unit: 'UN',
    price: 1390,
    stock: 30,
    foto: 'cinta-doble-contacto-torre-12mm-50m.jpg',
  },
  {
    sku: 'TENUTE-BLOCK-BI-OFFICE-20H',
    slug: 'block-papelografo-autoadhesivo-sobremesa-bi-office-20-hojas',
    name: 'Block papelógrafo autoadhesivo de sobremesa Bi-Office, 20 hojas',
    description:
      'Block papelógrafo Bi-Office de sobremesa con 20 hojas autoadhesivas. Para reuniones, clases y talleres. Se vende por block.',
    brand: 'BI-OFFICE',
    unit: 'UN',
    price: 25500,
    stock: 10,
    foto: 'block-papelografo-bi-office.jpg',
  },
  {
    sku: 'GOMASHI098',
    slug: 'goma-eva-glitter-jm-import-20x30-pack-10',
    name: 'Goma eva glitter JM Import 20 x 30 cm, pack de 10 hojas',
    description:
      'Goma eva con brillo JM Import de 20 x 30 cm, 10 hojas de colores surtidos. Para manualidades y trabajos escolares. Se vende por pack.',
    brand: 'JM IMPORT',
    unit: 'PACK',
    price: 1890,
    stock: 50,
    foto: 'goma-eva-glitter-jm-import-10.jpg',
  },
  {
    sku: 'TENUTE-GRAFITO-COLON-HB-X12',
    slug: 'lapices-grafito-colon-hb-n2-caja-12',
    name: 'Lápices grafito hexagonales Colón HB N° 2, caja de 12',
    description: 'Lápices grafito hexagonales Colón HB N° 2, de mina resistente. Se vende por caja de 12 lápices.',
    brand: 'COLÓN',
    unit: 'CAJA',
    price: 899,
    stock: 20,
    foto: 'lapices-grafito-colon-hb-12.jpg',
  },
  {
    sku: 'TENUTE-PERMANENTES-PROARTE-X3',
    slug: 'marcadores-permanentes-proarte-3-colores',
    name: 'Marcadores permanentes Proarte, pack de 3 colores',
    description: 'Marcadores permanentes Proarte de punta redonda: azul, rojo y negro. Se vende por pack de 3 marcadores.',
    brand: 'PROARTE',
    unit: 'PACK',
    price: 2000,
    stock: 10,
    foto: 'marcadores-permanentes-proarte-3.jpg',
  },
  {
    sku: 'TENUTE-PISTOLA-SILICONA-20W',
    slug: 'pistola-de-silicona-20w',
    name: 'Pistola de silicona caliente 20 W',
    description: 'Pistola para barras de silicona caliente, de 20 W y 110 a 240 V. Para manualidades y reparaciones. Se vende por unidad.',
    brand: null,
    unit: 'UN',
    price: 3439,
    stock: 10,
    foto: 'pistola-silicona-20w.jpg',
  },
];

export async function publicar(supabase, log = console.log, existentes = EXISTENTES, nuevos = NUEVOS) {
  const r = { cambiados: 0, creados: 0, yaEstaban: 0, distintos: 0, errores: 0 };
  const falla = (codigo, motivo) => {
    r.errores++;
    log(`[12] ${codigo}: ${motivo}`);
  };

  for (const [sku, precioAntes, stockAntes, price, stock] of existentes) {
    const { data, error } = await supabase
      .from('products').select('id, price, stock, stock_ocoa, stock_local21').eq('sku', sku);
    if (error || data.length !== 1) { falla(sku, error?.message || `${data.length} filas`); continue; }
    const [p] = data;
    if (Number(p.price) === price && Number(p.stock) === stock) { r.yaEstaban++; continue; }
    if (Number(p.price) !== precioAntes || Number(p.stock) !== stockAntes) {
      r.distintos++;
      log(`[12] ${sku}: en vivo ${p.price} y ${p.stock}, esperado ${precioAntes} y ${stockAntes}; no se toca`);
      continue;
    }
    const ocoa = Math.round(((Number(p.stock_ocoa) || 0) / stockAntes) * stock);
    const cambio = { stock, stock_ocoa: ocoa, stock_local21: stock - ocoa };
    if (price !== precioAntes) Object.assign(cambio, { price, compare_price: null });
    const { data: hecho, error: err } = await supabase
      .from('products').update(cambio).eq('id', p.id).eq('price', p.price).eq('stock', p.stock).select('price, stock');
    if (err || hecho.length !== 1) { falla(sku, err?.message || 'sin cambio'); continue; }
    r.cambiados++;
    log(`[12] ${sku}: precio ${precioAntes} a ${price}, stock ${stockAntes} a ${stock} (antes Ocoa ${p.stock_ocoa}, Local 21 ${p.stock_local21})`);
  }

  const { data: cats, error: errCat } = await supabase.from('categories').select('id').eq('name', CATEGORIA).limit(1);
  if (errCat) log(`[12] categoría: ${errCat.message}`);
  const category_id = cats?.[0]?.id ?? null;

  for (const { foto, ...producto } of nuevos) {
    const lecturas = [];
    for (const campo of ['sku', 'slug']) {
      lecturas.push(await supabase.from('products').select('id').eq(campo, producto[campo]).limit(1));
    }
    const mala = lecturas.find((l) => l.error);
    if (mala) { falla(producto.sku, mala.error.message); continue; }
    if (lecturas.some((l) => l.data.length > 0)) { r.yaEstaban++; continue; }
    const fila = { ...producto, category_id, stock_ocoa: producto.stock, stock_local21: 0, image_url: FOTOS + foto, active: true };
    const { data, error } = await supabase.from('products').insert(fila).select('price, stock');
    if (error) { falla(producto.sku, error.message); continue; }
    r.creados++;
    log(`[12] ${producto.sku} creado: precio ${data[0].price}, stock ${data[0].stock}`);
  }

  log(`[12] cambiados ${r.cambiados}, creados ${r.creados}, ya estaban ${r.yaEstaban}, distintos ${r.distintos}, errores ${r.errores}, total ${existentes.length + nuevos.length}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[12] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[12] omitido: carga vencida');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[12] omitido: falta configuración de la base');
  const { createClient } = await import('@supabase/supabase-js');
  await publicar(createClient(url, key, { auth: { persistSession: false } }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[12] no se aplicó: ${e.message}`));
}
