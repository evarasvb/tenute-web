import { getPackSize } from '@/lib/pack';

const p = (name: string, price: number, extra: object = {}) => ({
  name, price, stock: 5000, categories: { name: 'Insumos desechables' }, ...extra,
});

describe('getPackSize', () => {
  it.each([
    ['Bandeja HotDog Chico (100u)', 28, {}, 100],
    ['BANDEJA RECTANGULAR 6 1X100', 49, { format: '1X100' }, 100],
    ['Contenedor Marmita Plumavit redondo R-1 ( 2x50 unidades)', 300, {}, 50],
    ['Vaso Papel PLA 8 oz. Imp. ECO (50x20)', 38, {}, 50],
    ['Vaso 16oz PP transp. (20x50)', 50, {}, 50],
    ['VASO DART 240cc  (8 oz)  (1 x1000)', 32, {}, 100],
    ['ENVASE ALEGRIA MARMITA 100 U/PQTE', 240, {}, 100],
    ['TENEDOR PLASTICO', 8, {}, 100],
  ])('%s se vende por paquete', (name, price, extra, size) => {
    expect(getPackSize(p(name, price, extra))).toBe(size);
  });

  it('no toca precios que ya son de paquete ni medidas', () => {
    expect(getPackSize(p('Bandeja HotDog Chico (100u)', 11900))).toBe(1);
    expect(getPackSize(p('CONTENEDOR ALUM. C 20 LT CTAPA40X20', 194))).toBe(1);
    expect(getPackSize(p('BANDEJAS 33 X 23 X 7,5 CM.', 194))).toBe(1);
  });

  it('no agrupa otras categorías y respeta el tamaño fijado a mano', () => {
    expect(getPackSize(p('Lápiz 100 unidades', 84, { categories: { name: 'Papelería' } }))).toBe(1);
    expect(getPackSize(p('Vaso', 40, { metadata: { pack_size: 25 } }))).toBe(25);
  });

  it('no exige más unidades que el stock', () => {
    expect(getPackSize(p('TENEDOR PLASTICO', 8, { stock: 40 }))).toBe(40);
  });
});
