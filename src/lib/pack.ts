/**
 * Venta por paquete de productos con precio unitario.
 *
 * Buena parte del catálogo de desechables tiene el precio de UNA unidad
 * ("Bandeja ... (100u)" a $28), pero se vende por paquete. Aquí se deduce de
 * cuántas unidades es el paquete para que el carro sume de a paquetes y el
 * comprador vea los dos precios. No cambia ningún precio de la base.
 */
interface PackProduct {
  name: string;
  price: number;
  stock?: number | null;
  format?: string | null;
  content_info?: string | null;
  metadata?: unknown;
  categories?: unknown;
}

/** Sobre este precio, el valor ya corresponde al paquete y no a la unidad. */
const MAX_UNIT_PRICE = 400;
/** Las cajas grandes (1x1000, 2500 u/cj) se abren: se vende desde 100. */
const MAX_PACK = 100;

function readPackSize(text: string): number | null {
  // "20X50", "10x100", "1 x1000": manda el número mayor, si es de paquete.
  // Se descartan medidas ("30x20", "50x70 cm").
  for (const m of text.matchAll(/(\d+)\s*[x×]\s*(\d+)(?!\s*(?:[x×]|cm|mm|mts?\b|\d))/gi)) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    const big = Math.max(a, b);
    if (big >= 50 && (big % 50 === 0 || a === 1)) return big;
  }
  // "(100u)", "100 U/PQTE", "50 unidades", "Paquete de 100"
  const units = text.match(/(\d+)\s*(?:unidades|unidad|unids?|und|un|u)(?![a-z])/i)
    ?? text.match(/(?:paquete|pack|bolsa|caja)\s+(?:de\s+)?(\d+)(?!\s*(?:cm|mm|cc|ml|kg|gr|[x×]|\d))/i);
  const n = units ? Number(units[1]) : 0;
  return n >= 10 ? n : null;
}

/** Unidades que se venden juntas (1 = se vende suelto). */
export function getPackSize(p: PackProduct): number {
  const price = Number(p.price) || 0;
  if (price <= 0 || price > MAX_UNIT_PRICE) return 1;

  const meta = (p.metadata && typeof p.metadata === 'object' ? p.metadata : {}) as Record<string, unknown>;
  const manual = Number(meta.pack_size);
  if (Number.isInteger(manual) && manual > 0) return manual;

  if ((p.categories as { name?: string } | null)?.name !== 'Insumos desechables') return 1;

  const found = readPackSize([p.name, p.format, p.content_info].filter(Boolean).join(' | '));
  const size = Math.min(found ?? (price < 100 ? MAX_PACK : 1), MAX_PACK);
  const stock = Number(p.stock) || 0;
  return stock > 0 ? Math.min(size, stock) : size;
}
