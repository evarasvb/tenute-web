import { supabase } from '@/lib/supabase';
import { FEED_ITEMS, buildProductFeed } from '@/lib/product-feed';

// Igual que la página del producto: precio y stock siempre desde la base.
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET() {
  const { data, error } = await supabase
    .from('products')
    .select('slug, price, stock, image_url')
    .eq('active', true)
    .in('slug', FEED_ITEMS.map((item) => item.slug));

  // Con un archivo vacío Google daría de baja los productos; con un error
  // conserva la última lectura buena y vuelve a intentar.
  if (error || !data?.length) {
    console.error('[feed] No se pudo leer productos:', error?.message ?? 'sin resultados');
    return new Response('Archivo de productos no disponible', {
      status: 503,
      headers: { 'Retry-After': '3600' },
    });
  }

  return new Response(buildProductFeed(data), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
