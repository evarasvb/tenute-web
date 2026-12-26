/**
 * Conecta tenute.cl con el número de WhatsApp de Kapso.
 *
 * Corre antes de `next build`, solo en el despliegue de producción y solo si
 * está la clave de Kapso. Nunca hace fallar el build. Se puede repetir.
 *
 * - Usa el único número que sigue en la app del teléfono; si hay dudas, no hace nada.
 * - Registra la dirección de avisos o actualiza la que ya puso.
 * - No envía mensajes ni toca avisos que apunten a otro lugar.
 */
import { createHmac } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const API = 'https://api.kapso.ai/platform/v1/whatsapp/phone_numbers';
export const AVISOS = 'https://www.tenute.cl/api/whatsapp/webhook';

export async function conectar(clave, pedir = fetch) {
  const kapso = async (ruta, method = 'GET', cuerpo) => {
    const r = await pedir(`${API}${ruta}`, {
      method,
      headers: { 'X-API-Key': clave, 'Content-Type': 'application/json' },
      ...(cuerpo && { body: JSON.stringify({ whatsapp_webhook: cuerpo }) }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) throw new Error(`Kapso respondió ${r.status} a ${method}`);
    return r.status === 204 ? null : (await r.json()).data;
  };

  const numeros = (await kapso('?per_page=100')).filter((n) => n.is_coexistence);
  if (numeros.length !== 1) return `sin cambios: hay ${numeros.length} números conectados desde la app`;
  const linea = `/${encodeURIComponent(numeros[0].phone_number_id)}/webhooks`;

  // El mismo cálculo que secretoAvisos() en src/lib/whatsapp/canal.ts.
  const secret_key = createHmac('sha256', clave).update('tenute-avisos-whatsapp').digest('hex');
  const actual = (await kapso(linea)).find((w) => w.kind === 'meta');
  if (!actual) {
    await kapso(linea, 'POST', { url: AVISOS, kind: 'meta', secret_key, active: true });
    return 'avisos registrados';
  }
  if (actual.url !== AVISOS) return 'sin cambios: los avisos del número apuntan a otro lugar';
  if (actual.active && actual.secret_key === secret_key) return 'ya estaba conectado';
  await kapso(`${linea}/${encodeURIComponent(actual.id)}`, 'PATCH', { secret_key, active: true });
  return 'avisos actualizados';
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[whatsapp] omitido: no es producción');
  if (!process.env.WHATSAPP_API_KEY) return console.log('[whatsapp] omitido: falta la clave de Kapso');
  try {
    console.log(`[whatsapp] ${await conectar(process.env.WHATSAPP_API_KEY)}`);
  } catch (e) {
    console.warn(`[whatsapp] no se pudo conectar: ${e instanceof Error ? e.message : e}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
