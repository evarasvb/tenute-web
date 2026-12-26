import { createHmac } from 'node:crypto';
import { aProducto, buscar, crearTurno, INSTRUCCIONES, paraWhatsapp, PEDIDO_VACIO } from '@/lib/whatsapp/agente';
import { firmaValida, leerAviso, puedeEnviar } from '@/lib/whatsapp/canal';
import { atender, esParaTenute } from '@/lib/whatsapp/atender';
import { responder } from '@/lib/whatsapp/modelo';

const fila = (sku: string, name: string, price: number, extra = {}) =>
  aProducto({ sku, slug: sku.toLowerCase(), name, price, stock: 500, categories: { name: 'Insumos desechables' }, ...extra });

const catalogo = [
  fila('VMP-SILLA-ISO-AZUL', 'Silla ISO plástica azul apilable', 22990, { stock: 100, categories: { name: 'Muebles' } }),
  fila('VASO8', 'Vaso Papel 8 oz (50 unidades)', 38, { cost_price: 25 }),
  fila('RESMA', 'Resma Carta 500 Hojas', 4360, { cost_price: 3000, categories: { name: 'Papelería' } }),
  fila('TKSSOERME-PRO', 'SILLA SOERME PRO NEGRA', 1, { categories: { name: 'Muebles' } }),
  fila('AGUA', 'Agua 500 cc', 500, { stock: 0 }),
];

describe('catálogo del agente', () => {
  it('no deja pasar el costo ni cotiza precios de prueba, dudosos o bajo el costo', () => {
    expect(JSON.stringify(fila('A', 'Resma', 4360, { cost_price: 3217 }))).not.toContain('3217');
    expect(fila('B', 'Corchetes Novus', 1).precio).toBeNull();
    expect(fila('C', 'Clip caja 50 unidades', 12, { categories: { name: 'Papelería' } }).precio).toBeNull();
    expect(fila('D', 'Resma', 3000, { cost_price: 3000 }).precio).toBeNull();
  });

  it('vende los desechables por paquete', () => {
    expect(catalogo[1]).toMatchObject({ paquete: 50, precio: 1900, stock: 10 });
  });

  it('encuentra con tildes, plurales y palabras de la calle', () => {
    expect(buscar(catalogo, '¿tienen vasos de papél?')[0].codigo).toBe('VASO8');
    expect(buscar(catalogo, 'sillas azules')[0].codigo).toBe('VMP-SILLA-ISO-AZUL');
    expect(buscar(catalogo, 'xyzzy')).toEqual([]);
  });
});

describe('pedido', () => {
  const silla = (cantidad: number) => crearTurno(catalogo, PEDIDO_VACIO).ejecutar('cambiar_pedido', { codigo: 'VMP-SILLA-ISO-AZUL', cantidad });

  it('aplica el precio por cantidad de las sillas', () => {
    expect(silla(9)).toContain('Total: $206.910');
    expect(silla(10)).toContain('Total: $209.900');
    expect(silla(100)).toContain('Total: $1.990.000');
    expect(silla(101)).toContain('en el catálogo figuran 100');
  });

  it('anota sin precio lo dudoso y no anota lo agotado ni cantidades raras', () => {
    const t = crearTurno(catalogo, PEDIDO_VACIO);
    expect(t.ejecutar('cambiar_pedido', { codigo: 'TKSSOERME-PRO', cantidad: 1 })).toContain('precio por confirmar');
    expect(t.ejecutar('cambiar_pedido', { codigo: 'AGUA', cantidad: 1 })).toContain('agotado');
    expect(t.ejecutar('cambiar_pedido', { codigo: 'RESMA', cantidad: -2 })).toContain('no válida');
    expect(t.pedido.items).toEqual([{ codigo: 'TKSSOERME-PRO', cantidad: 1 }]);
    expect(PEDIDO_VACIO.items).toEqual([]);
  });

  it('solo pasa pedidos con productos, nombre y entrega, y una vez', () => {
    const t = crearTurno(catalogo, PEDIDO_VACIO);
    const enviar = (extra = {}) => t.ejecutar('enviar_a_enrique', { motivo: 'pedido', resumen: 'x', ...extra });
    expect(enviar()).toContain('vacío');
    t.ejecutar('cambiar_pedido', { codigo: 'RESMA', cantidad: 2 });
    expect(enviar({ nombre: 'Ana' })).toContain('Falta');
    expect(enviar({ nombre: 'Ana', entrega: 'Retiro' })).toContain('avisado');
    expect(enviar({ nombre: 'Ana', entrega: 'Retiro' })).toContain('ya tiene');
    expect(t.avisos).toHaveLength(1);
  });

  it('frena montos que no salieron del catálogo, aunque los proponga el cliente', () => {
    const t = crearTurno(catalogo, PEDIDO_VACIO);
    t.ejecutar('buscar_productos', { consulta: 'resma' });
    expect(t.revisar('La resma vale $4.360')).toBeNull();
    expect(t.revisar('Te la dejo en $3.000')).toContain('$3.000');
  });
});

describe('modelo', () => {
  const respuesta = (stop_reason: string, content: unknown[]) => ({ stop_reason, content });
  const falso = (...r: unknown[]) => {
    const create = jest.fn().mockImplementation(async () => r.shift());
    return { create, cliente: { beta: { messages: { create } } } as never };
  };

  it('ejecuta herramientas y corrige un precio inventado antes de enviar', async () => {
    const t = crearTurno(catalogo, PEDIDO_VACIO);
    const { create, cliente } = falso(
      respuesta('tool_use', [{ type: 'tool_use', id: 't1', name: 'buscar_productos', input: { consulta: 'resma' } }]),
      respuesta('end_turn', [{ type: 'text', text: 'Vale $1.000' }]),
      respuesta('end_turn', [{ type: 'text', text: 'Vale **$4.360**' }]),
    );
    await expect(responder([{ role: 'user', content: 'precio resma' }], t, cliente)).resolves.toBe('Vale *$4.360*');
    expect(create).toHaveBeenCalledTimes(3);
    expect(create.mock.calls[0][0].system[0].text).toBe(INSTRUCCIONES);
  });

  it('no envía una respuesta cortada', async () => {
    const { cliente } = falso(respuesta('max_tokens', [{ type: 'text', text: 'a medias' }]));
    await expect(responder([{ role: 'user', content: 'hola' }], crearTurno(catalogo, PEDIDO_VACIO), cliente)).rejects.toThrow('max_tokens');
  });
});

describe('canal', () => {
  it('acepta solo la firma correcta', () => {
    const firma = createHmac('sha256', 's').update('{}').digest('hex');
    expect(firmaValida('s', '{}', firma)).toBe(true);
    expect(firmaValida('s', '{ }', firma)).toBe(false);
    expect(firmaValida(undefined, '{}', firma)).toBe(false);
    expect(firmaValida('s', '{}', null)).toBe(false);
  });

  it('separa a clientes de lo que Enrique escribe en su teléfono', () => {
    const aviso = { entry: [{ changes: [
      { field: 'messages', value: { messages: [{ id: '1', from: '569', type: 'text', text: { body: ' Hola ' } }, { id: '2', from: '569', type: 'audio' }, { id: '3', from: '569', type: 'reaction' }] } },
      { field: 'messages', value: { statuses: [{ id: '1' }] } },
      { field: 'smb_message_echoes', value: { message_echoes: [{ from: '56994259157', to: '569', id: '4' }] } },
      { field: 'history', value: { messages: [{ id: '5', from: '569' }] } },
    ] }] } as never;
    expect(leerAviso(aviso)).toEqual([
      { tipo: 'cliente', id: '1', telefono: '569', texto: 'Hola' },
      { tipo: 'cliente', id: '2', telefono: '569', texto: null },
      { tipo: 'enrique', telefono: '569' },
    ]);
  });

  it('no envía nada fuera de producción ni a números fuera de la lista de prueba', () => {
    const antes = { ...process.env };
    delete process.env.WHATSAPP_MODO;
    expect(puedeEnviar('56911112222')).toBe(false);
    process.env.WHATSAPP_MODO = 'produccion';
    process.env.WHATSAPP_NUMEROS_PRUEBA = '+56 9 1111 2222';
    expect(puedeEnviar('56911112222')).toBe(true);
    expect(puedeEnviar('56933334444')).toBe(false);
    process.env = antes;
  });

  it('solo entra cuando el chat parte desde Tenute', () => {
    for (const t of ['Hola Tenute', '¡hola tenute! quiero vasos', 'Hola, Tenute 👋']) expect(esParaTenute(t)).toBe(true);
    for (const t of ['Hola hijo, ¿vas a venir?', 'hola', 'Vi tu página Tenute', null]) expect(esParaTenute(t)).toBe(false);
  });

  it('deja el formato de WhatsApp', () => {
    expect(paraWhatsapp('## Hola\n\n\n**dos** [ver](https://www.tenute.cl/x)')).toBe('*Hola*\n\n*dos* ver: https://www.tenute.cl/x');
  });
});

describe('chats personales', () => {
  /** Base que falla si alguien intenta escribir. */
  const base = (conv: unknown) => {
    const escrituras: string[] = [];
    const consulta = { select: () => consulta, eq: () => consulta, maybeSingle: async () => ({ data: conv, error: null }) };
    return { escrituras, db: { from: (t: string) => ({ ...consulta, upsert: () => { escrituras.push(t); throw new Error('escribió'); }, insert: () => { escrituras.push(t); throw new Error('escribió'); } }) } as never };
  };
  const mensaje = (texto: string) => ({ tipo: 'cliente' as const, id: 'w', telefono: '56911112222', texto });

  it('no guarda ni responde un chat que no partió en Tenute', async () => {
    const { db, escrituras } = base(null);
    await atender(db, mensaje('Papá, ¿me vas a buscar?'), 0);
    expect(escrituras).toEqual([]);
  });

  it('no entra si Enrique está escribiendo en ese chat', async () => {
    const { db, escrituras } = base({ activa_hasta: new Date(0).toISOString(), enrique_escribio: new Date().toISOString() });
    await atender(db, mensaje('Hola Tenute'), 0);
    expect(escrituras).toEqual([]);
  });

  it('sí parte con el saludo de tenute.cl', async () => {
    const { db, escrituras } = base(null);
    await expect(atender(db, mensaje('Hola Tenute'), 0)).rejects.toThrow('escribió');
    expect(escrituras).toEqual(['whatsapp_conversaciones']);
  });
});
