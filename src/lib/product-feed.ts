/**
 * Archivo de productos (RSS 2.0 con el espacio de nombres g:) que leen Google
 * Merchant Center y el catálogo de Facebook e Instagram.
 *
 * Solo salen los productos de FEED_ITEMS. Título, descripción y marca van fijos
 * aquí porque Google rechaza textos en mayúsculas; precio, stock y foto salen
 * siempre de la tienda, para que coincidan con la página del producto.
 */
const BASE_URL = 'https://www.tenute.cl';

export interface FeedItem {
  /** Identificador estable: si cambia, Google lo trata como otro producto. */
  id: string;
  slug: string;
  title: string;
  description: string;
  brand?: string;
  /** Reemplaza la foto de la tienda cuando esa foto no es propia. */
  image?: string;
}

export interface FeedProduct {
  slug: string;
  price: number | null;
  stock: number | null;
  image_url: string | null;
}

export const FEED_ITEMS: FeedItem[] = [
  {
    id: '10121',
    slug: 'tempera-solida-12-colores-10grs',
    title: 'Témpera sólida Playcolor, 12 colores metalizados de 10 g',
    description: 'Témpera en barra de 12 colores metalizados. Se usa sin agua.',
    brand: 'Playcolor',
  },
  {
    id: 'ACB70167',
    slug: 'acuarela-en-mezclador-12-colores-diametro-plastilla-2-c-acb70167',
    title: 'Acuarelas Barrilito, 12 colores con mezclador y 2 pinceles',
    description: 'Acuarelas de 12 colores en paleta con mezclador. Pastillas de 2 cm de diámetro. Incluye 2 pinceles.',
    brand: 'Barrilito',
  },
  {
    id: 'TORR27352',
    slug: 'plumones-dibujo-jumbo-12-colores-torre',
    title: 'Plumones jumbo Torre, 12 colores lavables',
    description: 'Plumones de dibujo jumbo de 12 colores, lavables y de secado rápido, para papel y cartón. Trazo grueso y delgado.',
    brand: 'Torre',
    image: `${BASE_URL}/productos/marcadores-jumbo-torre.jpg`,
  },
  {
    id: 'SET-ESCOLAR-5UND',
    slug: 'set-escolar-5und',
    title: 'Set escolar Torre de 5 piezas',
    description: 'Set escolar con 2 lápices grafito HB N° 2, 1 goma de borrar, 1 sacapuntas doble y 1 regla de 15 cm.',
    brand: 'Torre',
  },
  {
    id: 'ACB70007',
    slug: 'calculadora-cientifica-10-digitos-pilas-136-funciones-acb70007',
    title: 'Calculadora científica Barrilito, 10 dígitos y 136 funciones',
    description: 'Calculadora científica de 10 dígitos y 136 funciones. Funciona a pilas.',
    brand: 'Barrilito',
  },
  {
    id: 'FOPCIP-CF28300',
    slug: 'cling-film-pvc-28cm-x-300m-fopcip-cf28300',
    title: 'Film de PVC para alimentos, 28 cm x 300 m',
    description: 'Rollo de film de PVC para envolver alimentos, de 28 cm de ancho por 300 m de largo.',
    brand: 'Foodpack',
  },
  {
    id: 'TOR24341',
    slug: 'croquera-21x32-doble-faz-torre-imagia-tor24341',
    title: 'Croquera Torre Imagia doble faz, 21 x 32 cm',
    description: 'Croquera doble faz Torre Imagia de 21 x 32 cm. El diseño de la tapa puede variar.',
    brand: 'Torre',
  },
  {
    id: 'VMP-SILLA-ISO-AZUL',
    slug: 'silla-iso-azul-apilable',
    title: 'Silla ISO plástica azul apilable',
    description: 'Silla ISO apilable de plástico azul con estructura metálica, para salas de espera, oficinas y eventos. Imagen referencial.',
  },
];

/** Fotos propias: el almacenamiento de la tienda o el sitio. Nunca las de otra tienda. */
function isOwnImage(url: string): boolean {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    if (protocol !== 'https:') return false;
    return (
      hostname === 'www.tenute.cl' ||
      (hostname.endsWith('.supabase.co') && pathname.startsWith('/storage/v1/object/public/'))
    );
  } catch {
    return false;
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderItem(item: FeedItem, product: FeedProduct): string | null {
  const price = Number(product.price);
  if (!Number.isInteger(price) || price <= 0) return null;

  const image = item.image ?? product.image_url ?? '';
  if (!isOwnImage(image)) return null;

  const fields: [string, string | undefined][] = [
    ['g:id', item.id],
    ['g:title', item.title],
    ['g:description', item.description],
    ['g:link', `${BASE_URL}/producto/${item.slug}`],
    ['g:image_link', image],
    // Mismo criterio que los datos estructurados de la página del producto.
    ['g:availability', Number(product.stock) > 0 ? 'in_stock' : 'out_of_stock'],
    ['g:price', `${price} CLP`],
    ['g:condition', 'new'],
    ['g:brand', item.brand],
  ];

  const body = fields
    .filter((field): field is [string, string] => Boolean(field[1]))
    .map(([tag, value]) => `      <${tag}>${escapeXml(value)}</${tag}>`)
    .join('\n');
  return `    <item>\n${body}\n    </item>`;
}

export function buildProductFeed(products: FeedProduct[]): string {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const items = FEED_ITEMS.flatMap((item) => {
    const product = bySlug.get(item.slug);
    const xml = product ? renderItem(item, product) : null;
    return xml ? [xml] : [];
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    '  <channel>',
    '    <title>Tenute</title>',
    `    <link>${BASE_URL}</link>`,
    '    <description>Productos de Tenute</description>',
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
