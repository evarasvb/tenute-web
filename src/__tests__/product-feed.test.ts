jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { existsSync } from 'fs';
import { join } from 'path';
import { GET } from '@/app/feed/productos.xml/route';
import { supabase } from '@/lib/supabase';
import { FEED_ITEMS, buildProductFeed, type FeedProduct } from '@/lib/product-feed';

const OWN_IMAGE = 'https://abc.supabase.co/storage/v1/object/public/products/catalog/x.jpg';
const PRICES: Record<string, number> = {
  '10121': 7999,
  ACB70167: 3990,
  TORR27352: 2890,
  'SET-ESCOLAR-5UND': 2490,
  ACB70007: 2300,
  'FOPCIP-CF28300': 5165,
  TOR24341: 3740,
  'VMP-SILLA-ISO-AZUL': 22990,
};

const products = (): FeedProduct[] =>
  FEED_ITEMS.map((item) => ({ slug: item.slug, price: PRICES[item.id], stock: 5, image_url: OWN_IMAGE }));

const items = (xml: string) => xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
const tag = (xml: string, name: string) => xml.match(new RegExp(`<g:${name}>(.*?)</g:${name}>`))?.[1];

describe('buildProductFeed', () => {
  it('publica los 8 productos con el precio de la tienda en pesos', () => {
    const rows = items(buildProductFeed(products()));
    expect(rows).toHaveLength(8);
    expect(Object.fromEntries(rows.map((r) => [tag(r, 'id'), tag(r, 'price')]))).toEqual(
      Object.fromEntries(Object.entries(PRICES).map(([id, price]) => [id, `${price} CLP`]))
    );
  });

  it('incluye los datos obligatorios y enlaza a la página del producto', () => {
    for (const row of items(buildProductFeed(products()))) {
      for (const name of ['id', 'title', 'description', 'link', 'image_link', 'availability', 'price', 'condition']) {
        expect(tag(row, name)).toBeTruthy();
      }
      expect(tag(row, 'link')).toMatch(/^https:\/\/www\.tenute\.cl\/producto\/[a-z0-9-]+$/);
    }
  });

  it('cumple los límites de Google en identificadores y títulos', () => {
    expect(new Set(FEED_ITEMS.map((i) => i.id)).size).toBe(FEED_ITEMS.length);
    for (const item of FEED_ITEMS) {
      expect(item.id.length).toBeLessThanOrEqual(50);
      expect(item.title.length).toBeLessThanOrEqual(150);
      expect(item.title).not.toBe(item.title.toUpperCase());
    }
  });

  it('marca sin stock lo que la tienda muestra sin stock', () => {
    const [first, second, ...rest] = products();
    const rows = items(buildProductFeed([{ ...first, stock: 0 }, { ...second, stock: null }, ...rest]));
    expect(rows.map((r) => tag(r, 'availability'))).toEqual([
      'out_of_stock', 'out_of_stock', ...Array(6).fill('in_stock'),
    ]);
  });

  it('deja fuera lo que no tiene precio, no está en la tienda o no es de la lista', () => {
    const [first, second, , ...rest] = products();
    const xml = buildProductFeed([
      { ...first, price: 0 }, { ...second, price: null }, ...rest,
      { slug: 'otro-producto', price: 1000, stock: 1, image_url: OWN_IMAGE },
    ]);
    expect(items(xml)).toHaveLength(5);
    expect(xml).not.toContain('otro-producto');
  });

  it('no usa fotos de otras tiendas', () => {
    const foreign = 'https://media.falabella.com/tottusCL/1/w=1200,h=1200';
    const rows = items(buildProductFeed(products().map((p) => ({ ...p, image_url: foreign }))));
    expect(rows.map((r) => tag(r, 'image_link'))).toEqual([
      'https://www.tenute.cl/productos/marcadores-jumbo-torre.jpg',
    ]);
  });

  it('las fotos propias fijadas existen en el sitio', () => {
    for (const { image } of FEED_ITEMS) {
      if (image) expect(existsSync(join(process.cwd(), 'public', new URL(image).pathname))).toBe(true);
    }
  });

  it('escapa los caracteres especiales de XML', () => {
    const image_url = `${OWN_IMAGE}?a=1&b='2'`;
    const xml = buildProductFeed(products().map((p) => ({ ...p, image_url })));
    expect(xml).toContain('x.jpg?a=1&amp;b=&apos;2&apos;');
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;)/);
  });
});

describe('GET /feed/productos.xml', () => {
  const mockQuery = (result: { data: FeedProduct[] | null; error: { message: string } | null }) => {
    const query = { select: jest.fn(), eq: jest.fn(), in: jest.fn() };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.in.mockResolvedValue(result);
    (supabase.from as jest.Mock).mockReturnValue(query);
    return query;
  };

  it('responde XML y pide solo productos activos de la lista', async () => {
    const query = mockQuery({ data: products(), error: null });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/xml');
    expect(items(await res.text())).toHaveLength(8);
    expect(query.eq).toHaveBeenCalledWith('active', true);
    expect(query.in).toHaveBeenCalledWith('slug', FEED_ITEMS.map((i) => i.slug));
  });

  it.each([
    ['falla la base', { data: null, error: { message: 'x' } }],
    ['no hay resultados', { data: [], error: null }],
  ])('responde 503 y no un archivo vacío cuando %s', async (_name, result) => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockQuery(result);
    expect((await GET()).status).toBe(503);
    log.mockRestore();
  });
});
