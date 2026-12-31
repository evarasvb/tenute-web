const NOTICE_URL = 'https://juiskeeutbaipwbeeezw.supabase.co/functions/v1/tenute-pedido-aviso';

/**
 * Avisa por correo al dueño que entró un pedido. Solo manda el identificador:
 * la función lee el pedido desde la tienda. Nunca lanza ni frena la compra.
 */
export async function notifyNewOrder(order: { order_number: string; id: string; payment_method?: string }) {
  try {
    const res = await fetch(NOTICE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: order.order_number,
        id: order.id,
        payment_method: order.payment_method,
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) console.error('Aviso de pedido rechazado:', order.order_number, res.status);
  } catch (error) {
    console.error('No se pudo avisar el pedido:', order.order_number, error);
  }
}
