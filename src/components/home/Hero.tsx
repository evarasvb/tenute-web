import Link from 'next/link';
import { supabase } from '@/lib/supabase';

/** La oferta del encabezado: precio, stock y foto salen de la base. */
async function getOferta() {
  const { data } = await supabase.from('products').select('slug, price, stock, image_url').eq('sku', 'VMP-SILLA-ISO-AZUL').eq('active', true).gt('stock', 0).limit(1);
  return data?.[0] ?? null;
}

const formatCLP = (n: number) => Number(n).toLocaleString('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });

export default async function Hero() {
  const oferta = await getOferta();

  return (
    <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white">
      <div className="max-w-6xl mx-auto px-4 py-10 md:py-16 grid lg:grid-cols-[1fr_380px] gap-10 items-center">
        <div className="flex flex-col items-start gap-5">
          <div className="flex flex-wrap gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest bg-blue-500/30 px-3 py-1 rounded-full">Venta al por menor y mayorista</span>
            <span className="text-xs font-semibold uppercase tracking-widest bg-orange-500/80 px-3 py-1 rounded-full">Remates y liquidaciones</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight max-w-2xl">Desechables por paquete y sillas para tu local u oficina</h1>
          <p className="text-blue-100 text-lg max-w-xl leading-relaxed">
            Vasos, tapas, cubiertos, bandejas y artículos de oficina, con stock en bodega. Al detalle y por volumen. Despacho a todo Chile.
          </p>
          <div className="flex flex-wrap gap-3 mt-2">
            <Link href="/catalogo?categoria=insumos-desechables" className="inline-flex items-center gap-2 px-6 py-3 bg-white text-blue-700 font-bold rounded-lg hover:bg-blue-50 transition-colors">
              Ver desechables
            </Link>
            <Link
              href="/#mayorista"
              className="inline-flex items-center gap-2 px-6 py-3 border-2 border-white/60 text-white font-semibold rounded-lg hover:bg-white/10 transition-colors"
            >
              Cotizar por volumen
            </Link>
          </div>
        </div>
        {oferta && (
          <Link href={`/producto/${oferta.slug}`} className="block bg-white text-gray-900 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-shadow">
            {oferta.image_url && <img src={oferta.image_url} alt="Silla ISO plástica azul apilable" className="w-full h-56 object-contain bg-white" />}
            <div className="p-5 border-t border-gray-100">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-600">{oferta.stock} disponibles, nuevas</p>
              <p className="text-lg font-bold mt-1">Silla ISO azul apilable</p>
              <p className="text-3xl font-extrabold mt-1">
                {formatCLP(oferta.price)} <span className="text-sm font-medium text-gray-500">c/u, IVA incluido</span>
              </p>
              <p className="text-sm text-gray-600 mt-1">Desde 10 sillas, precio por volumen.</p>
              <span className="mt-4 block text-center py-3 bg-blue-600 text-white font-bold rounded-lg">Ver la silla</span>
            </div>
          </Link>
        )}
      </div>
    </section>
  );
}
