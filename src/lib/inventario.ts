/**
 * Lista de productos que lee FirmaVB para mantener su inventario igual al de la tienda.
 *
 * Solo lleva datos que ya se ven en la ficha pública de cada producto. Los costos,
 * los márgenes y el resto de `metadata` nunca salen: el repositorio y la ruta son públicos.
 */
export const CAMPOS_INVENTARIO =
  'id, sku, slug, name, description, price, stock, unit, brand, image_url, metadata, categories(name)';

/** Supabase entrega como máximo 1.000 filas por consulta. */
export const FILAS_POR_PAGINA = 1000;

export interface FilaInventario {
  id: string;
  sku: string | null;
  slug: string;
  name: string;
  description: string | null;
  price: number | null;
  stock: number | null;
  unit: string | null;
  brand: string | null;
  image_url: string | null;
  metadata: unknown;
  categories: { name?: string } | { name?: string }[] | null;
}

type Pagina = PromiseLike<{ data: unknown; error: { message: string } | null }>;

/** Lee todas las páginas. Si una falla, falla todo: nunca se entrega una lista a medias. */
export async function leerTodo(pagina: (desde: number, hasta: number) => Pagina): Promise<FilaInventario[]> {
  const filas: FilaInventario[] = [];
  for (;;) {
    const { data, error } = await pagina(filas.length, filas.length + FILAS_POR_PAGINA - 1);
    if (error) throw new Error(error.message);
    const lote = (data ?? []) as FilaInventario[];
    filas.push(...lote);
    if (lote.length < FILAS_POR_PAGINA) return filas;
  }
}

export function aInventario(f: FilaInventario) {
  const categoria = Array.isArray(f.categories) ? f.categories[0] : f.categories;
  const meta = (f.metadata ?? {}) as { availability?: string };
  const stock = Number(f.stock) || 0;
  return {
    codigo: f.sku?.trim() || null,
    direccion: f.slug,
    nombre: f.name,
    descripcion: f.description,
    precio: Number(f.price) || 0, // con IVA, igual que en la tienda
    stock,
    unidad: f.unit,
    marca: f.brand,
    categoria: categoria?.name ?? null,
    foto: f.image_url || null,
    a_pedido: stock <= 0 && meta.availability === 'bajo_pedido',
  };
}
