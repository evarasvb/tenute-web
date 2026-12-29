/**
 * Productos que abren la portada, en este orden.
 *
 * Primero las sillas ISO y los desechables con más stock. Aquí solo va el orden y un nombre claro para
 * la tarjeta; el precio, el stock y la foto salen siempre de la base. Si uno se
 * agota, entra el siguiente de la lista.
 */
export const DESTACADOS: { sku: string; nombre: string }[] = [
  { sku: 'VMP-SILLA-ISO-AZUL', nombre: 'Silla ISO plástica azul apilable' },
  { sku: 'FOPAHT-VPC12-KR', nombre: 'Vaso de cartón kraft 12 oz' },
  { sku: 'FOPIY-HCPLA08-TG', nombre: 'Vaso de cartón 8 oz' },
  { sku: 'FOPTG-CL16', nombre: 'Vaso plástico transparente 16 oz' },
  { sku: 'FOPTG-CLFL1220', nombre: 'Tapa plana para vaso de 12 a 20 oz' },
  { sku: 'FOPJA-PSM-MFORK', nombre: 'Tenedor de almidón de maíz' },
  { sku: 'FOPIV-10801', nombre: 'Bandeja para hot dog chica, 100 unidades' },
  { sku: 'FOPCIP-CF28300', nombre: 'Film para alimentos 28 cm x 300 m' },
  { sku: 'FOPIE-70043', nombre: 'Tenedor plástico blanco' },
];

/** La grilla es de 4 columnas: dos filas completas. */
export const MAX_DESTACADOS = 8;

interface FilaDestacada {
  sku: string | null;
  name: string;
  stock?: number | null;
  image_url?: string | null;
}

/** Ordena según la lista, pone el nombre claro y deja fuera lo agotado o sin foto. */
export function ordenarDestacados<T extends FilaDestacada>(filas: T[]): T[] {
  const porSku = new Map(filas.map((f) => [f.sku, f]));
  const salida: T[] = [];
  for (const { sku, nombre } of DESTACADOS) {
    const fila = porSku.get(sku);
    if (!fila || !fila.image_url || (Number(fila.stock) || 0) <= 0) continue;
    salida.push({ ...fila, name: nombre });
  }
  return salida.slice(0, MAX_DESTACADOS);
}
