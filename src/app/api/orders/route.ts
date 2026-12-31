import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { trackPurchaseEvent } from '@/lib/ga-events';
import { notifyNewOrder } from '@/lib/order-notice';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customer_name,
      customer_phone,
      customer_email,
      customer_rut,
      shipping_method,
      shipping_address,
      shipping_commune,
      shipping_city,
      shipping_region,
      shipping_cost,
      payment_method,
      items: requestedItems,
      notes,
    } = body;

    if (!customer_name || !customer_phone) {
      return NextResponse.json(
        { error: 'Nombre y teléfono son obligatorios' },
        { status: 400 }
      );
    }

    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      return NextResponse.json(
        { error: 'El pedido debe tener al menos un producto' },
        { status: 400 }
      );
    }

    if (!shipping_method) {
      return NextResponse.json(
        { error: 'Debes seleccionar un método de envío' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // El precio lo pone la base, no el navegador: así nadie paga menos editando
    // el pedido ni con un carro guardado de antes de un cambio de precio.
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, price')
      .eq('active', true)
      .in('id', requestedItems.map((item: { product_id: string }) => item.product_id));
    if (productsError) {
      console.error('Error loading product prices:', productsError);
      return NextResponse.json({ error: 'Error al revisar los precios' }, { status: 500 });
    }
    const prices = new Map((products ?? []).map((p) => [p.id, Number(p.price)]));
    const invalid = requestedItems.some(
      (item: { product_id: string; unit_price: number; quantity: number }) =>
        !Number.isInteger(item.quantity) || item.quantity < 1 ||
        !prices.get(item.product_id) || prices.get(item.product_id) !== Number(item.unit_price)
    );
    if (invalid) {
      return NextResponse.json(
        { error: 'El precio de un producto cambió. Vacía el carro y agrégalo de nuevo.' },
        { status: 409 }
      );
    }
    const items = requestedItems;

    // Calculate subtotal from items
    const subtotal = items.reduce(
      (sum: number, item: { unit_price: number; quantity: number }) =>
        sum + item.unit_price * item.quantity,
      0
    );
    const finalShippingCost = shipping_cost || 0;
    const total = subtotal + finalShippingCost;

    // Generate order number
    let orderNumber: string;
    try {
      const { data: seqData, error: seqError } = await supabase.rpc('generate_order_number');
      if (seqError || !seqData) throw new Error('RPC failed');
      orderNumber = seqData;
    } catch {
      // Fallback: count existing orders and generate number
      const { count } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true });
      const nextNum = 1001 + (count || 0);
      orderNumber = `TEN-${nextNum}`;
    }

    // Create the order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_name,
        customer_phone,
        customer_email: customer_email || null,
        customer_rut: customer_rut || null,
        shipping_method,
        shipping_address: shipping_address || null,
        shipping_commune: shipping_commune || null,
        shipping_city: shipping_city || null,
        shipping_region: shipping_region || null,
        shipping_cost: finalShippingCost,
        subtotal,
        total,
        status: 'pending',
        payment_method: payment_method || 'whatsapp',
        notes: notes || null,
      })
      .select()
      .single();

    if (orderError) {
      console.error('Error creating order:', orderError);
      return NextResponse.json(
        { error: 'Error al crear el pedido: ' + orderError.message },
        { status: 500 }
      );
    }

    // Create order items
    const orderItems = items.map(
      (item: {
        product_id: string;
        product_name: string;
        product_sku?: string;
        product_image_url?: string;
        quantity: number;
        unit_price: number;
      }) => ({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product_name,
        product_sku: item.product_sku || null,
        product_image_url: item.product_image_url || null,
        quantity: item.quantity,
        unit_price: item.unit_price,
        subtotal: item.unit_price * item.quantity,
      })
    );

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems);

    if (itemsError) {
      console.error('Error creating order items:', itemsError);
    }

    // Decrement stock for each product
    for (const item of items) {
      try {
        await supabase.rpc('decrement_stock', {
          p_product_id: item.product_id,
          p_quantity: item.quantity,
        });
      } catch {
        // Fallback: direct update
        const { data: product } = await supabase
          .from('products')
          .select('stock')
          .eq('id', item.product_id)
          .single();
        if (product) {
          await supabase
            .from('products')
            .update({ stock: Math.max((product.stock || 0) - item.quantity, 0) })
            .eq('id', item.product_id);
        }
      }
    }


        // Fire GA purchase event
        trackPurchaseEvent({
                order_id: order.order_number,
                value: total,
                currency: 'CLP',
                items: orderItems.map(item => ({
                          product_id: item.product_id,
                          product_name: item.product_name,
                          product_sku: item.product_sku,
                          quantity: item.quantity,
                          unit_price: item.unit_price,
                })),
                shipping_cost: finalShippingCost,
        });

    await notifyNewOrder(order);

    return NextResponse.json({ order: { ...order, items: orderItems } });
  } catch (error) {
    console.error('Unexpected error creating order:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
