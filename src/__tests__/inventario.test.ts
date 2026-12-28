jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { GET } from '@/app/api/inventario/route';
import { CAMPOS_INVENTARIO, FILAS_POR_PAGINA, aInventario, leerTodo, type FilaInventario } from '@/lib/inventario';
import { supabase } from '@/lib/supabase';

const fila = (n: number, extra: Partial<FilaInventario> = {}): FilaInventario => ({
  id: String(n), sku: ` COD${n} `, slug: `producto-${n}`, name: `Producto ${n}`, description: null,
  price: 1190, stock: 5, unit: 'UN', brand: null, image_url: '', metadata: {}, categories: { name: 'Varios' }, ...extra,
});

const responder = (paginas: { data: unknown; error: { message: string } | null }[]) => {
  const q = { select: jest.fn(), eq: jest.fn(), order: jest.fn(), range: jest.fn() };
  q.select.mockReturnValue(q); q.eq.mockReturnValue(q); q.order.mockReturnValue(q);
  paginas.forEach((p) => q.range.mockResolvedValueOnce(p));
  (supabase.from as jest.Mock).mockReturnValue(q);
  return q;
};

describe('inventario para FirmaVB', () => {
  it('nunca pide ni entrega costos, márgenes ni metadata', () => {
    expect(CAMPOS_INVENTARIO).not.toMatch(/cost|margin|wholesale|\*/);
    const salida = JSON.stringify(aInventario({
      ...fila(1, { metadata: { mayor_neto: 47, unidad_neto: 50, supplier: 'X' } }),
      cost_price: 777, margin: 888,
    } as FilaInventario));
    expect(salida).not.toMatch(/777|888|mayor_neto|unidad_neto|supplier|metadata/);
  });

  it('limpia el código y marca lo que es a pedido', () => {
    expect(aInventario(fila(1))).toMatchObject({ codigo: 'COD1', precio: 1190, stock: 5, categoria: 'Varios', foto: null, a_pedido: false });
    expect(aInventario(fila(2, { sku: null, stock: 0, metadata: { availability: 'bajo_pedido' } }))).toMatchObject({ codigo: null, a_pedido: true });
  });

  it('lee más de mil productos y no entrega una lista a medias', async () => {
    const llena = Array.from({ length: FILAS_POR_PAGINA }, (_, i) => fila(i));
    const ok = jest.fn().mockResolvedValueOnce({ data: llena, error: null }).mockResolvedValueOnce({ data: [fila(1000)], error: null });
    expect(await leerTodo(ok)).toHaveLength(1001);
    expect(ok).toHaveBeenLastCalledWith(1000, 1999);
    const falla = jest.fn().mockResolvedValueOnce({ data: llena, error: null }).mockResolvedValueOnce({ data: null, error: { message: 'x' } });
    await expect(leerTodo(falla)).rejects.toThrow('x');
  });

  it('entrega solo productos activos', async () => {
    const q = responder([{ data: [fila(1)], error: null }]);
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json()).total).toBe(1);
    expect(q.eq).toHaveBeenCalledWith('active', true);
  });

  it('responde 503 si la base falla o viene vacía', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    responder([{ data: null, error: { message: 'x' } }]);
    expect((await GET()).status).toBe(503);
    responder([{ data: [], error: null }]);
    expect((await GET()).status).toBe(503);
    log.mockRestore();
  });
});
