import { DESTACADOS, MAX_DESTACADOS, ordenarDestacados } from '@/lib/destacados';

const filas = DESTACADOS.map((d, i) => ({
  sku: d.sku, name: `NOMBRE DE BASE ${i}`, stock: 10, image_url: 'x.jpg', price: 100 + i,
})).reverse();

describe('ordenarDestacados', () => {
  it('parte con la silla ISO, respeta la lista y no toca el precio', () => {
    const r = ordenarDestacados(filas);
    expect(r).toHaveLength(MAX_DESTACADOS);
    expect(r.map((p) => p.sku)).toEqual(DESTACADOS.slice(0, MAX_DESTACADOS).map((d) => d.sku));
    expect(r[0]).toMatchObject({ sku: 'VMP-SILLA-ISO-AZUL', name: DESTACADOS[0].nombre, price: 100 });
  });

  it('salta lo agotado o sin foto y mete el siguiente', () => {
    const r = ordenarDestacados(filas.map((f) => (f.sku === 'FOPTG-CL16' ? { ...f, stock: 0 } : f)));
    expect(r).toHaveLength(MAX_DESTACADOS);
    expect(r.some((p) => p.sku === 'FOPTG-CL16')).toBe(false);
    expect(ordenarDestacados(filas.map((f) => ({ ...f, image_url: null })))).toEqual([]);
  });
});
