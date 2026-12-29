import { supabase } from '@/lib/supabase';
import { DESTACADOS, ordenarDestacados } from '@/lib/destacados';
import ProductCard from './ProductCard';

async function getFeaturedProducts() {
  const { data: elegidos } = await supabase
    .from('products')
    .select('id, sku, name, slug, price, compare_price, image_url, stock, format, content_info, metadata, categories(name)')
    .in('sku', DESTACADOS.map((d) => d.sku))
    .eq('active', true);

  const destacados = ordenarDestacados(elegidos || []);
  if (destacados.length >= 4) return destacados;

  const { data } = await supabase
    .from('products')
    .select('id, name, slug, price, compare_price, image_url, stock, format, content_info, metadata, categories(name)')
    .eq('is_featured', true)
    .eq('active', true)
    .order('name')
    .limit(12);

  if (data && data.length > 0) return data;

  const { data: fallback } = await supabase
    .from('products')
    .select('id, name, slug, price, compare_price, image_url, stock, format, content_info, metadata, categories(name)')
    .not('image_url', 'is', null)
    .neq('image_url', '')
    .eq('active', true)
    .order('created_at', { ascending: false })
    .limit(12);

  return fallback || [];
}

export default async function FeaturedProducts() {
  const products = await getFeaturedProducts();

  if (products.length === 0) return null;

  return (
    <section id="destacados" className="py-12 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Directo de nuestra bodega</h2>
        <p className="text-gray-500 mb-8">Con stock. Los desechables se venden por paquete.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {products.map((p: any) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
