jest.mock('@/lib/supabase', () => ({ createAdminClient: jest.fn() }));
jest.mock('@/lib/ga-events', () => ({ trackPurchaseEvent: jest.fn() }));

import { POST } from '@/app/api/orders/route';
import { createAdminClient } from '@/lib/supabase';

function post(item: object) {
  return POST(new Request('http://localhost/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      customer_name: 'Prueba', customer_phone: '+56900000000', shipping_method: 'pickup', items: [item],
    }),
  }));
}

describe('POST /api/orders: precio desde la base', () => {
  const insert = jest.fn();

  beforeEach(() => {
    insert.mockReset().mockReturnValue({
      select: () => ({ single: async () => ({ data: { id: 'o1', order_number: 'TEN-1' }, error: null }) }),
    });
    (createAdminClient as jest.Mock).mockReturnValue({
      rpc: jest.fn().mockResolvedValue({ data: 'TEN-1', error: null }),
      from: () => ({
        select: () => ({ eq: () => ({ in: async () => ({ data: [{ id: 'p1', price: 11900 }], error: null }) }) }),
        insert,
      }),
    });
  });

  it.each([
    ['precio alterado', { product_id: 'p1', product_name: 'x', quantity: 1, unit_price: 28 }],
    ['cantidad negativa', { product_id: 'p1', product_name: 'x', quantity: -1, unit_price: 11900 }],
    ['producto inexistente', { product_id: 'p2', product_name: 'x', quantity: 1, unit_price: 11900 }],
  ])('rechaza %s sin crear el pedido', async (_, item) => {
    expect((await post(item)).status).toBe(409);
    expect(insert).not.toHaveBeenCalled();
  });

  it('acepta el precio vigente', async () => {
    const res = await post({ product_id: 'p1', product_name: 'x', quantity: 2, unit_price: 11900 });
    expect(res.status).toBe(200);
    expect(insert.mock.calls[0][0]).toMatchObject({ subtotal: 23800, total: 23800 });
  });
});
