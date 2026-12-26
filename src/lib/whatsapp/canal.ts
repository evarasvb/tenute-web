import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Entrada y salida de WhatsApp, con el formato de Meta.
 *
 * El número sigue en la app del teléfono y además conectado a la API
 * ("coexistencia"). Meta solo lo permite a través de un proveedor; Kapso
 * reenvía los avisos tal como los manda Meta y firma cada uno.
 */
const API = 'https://api.kapso.ai/meta/whatsapp/v24.0';

export type Entrada =
  /** Mensaje de un cliente. `texto` es null si mandó audio, foto u otra cosa. */
  | { tipo: 'cliente'; id: string; telefono: string; texto: string | null }
  /** Enrique escribió a ese número desde su teléfono. */
  | { tipo: 'enrique'; telefono: string };

export function firmaValida(secreto: string | undefined, cuerpo: string, firma: string | null): boolean {
  if (!secreto || !firma) return false;
  const esperada = Buffer.from(createHmac('sha256', secreto).update(cuerpo).digest('hex'));
  const recibida = Buffer.from(firma);
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida);
}

interface MensajeMeta { id?: string; from?: string; to?: string; type?: string; text?: { body?: string } }
interface AvisoMeta {
  entry?: { changes?: { field?: string; value?: { messages?: MensajeMeta[]; message_echoes?: MensajeMeta[] } }[] }[];
}

/** Ignora estados de entrega, historial, contactos y reacciones. */
export function leerAviso(aviso: AvisoMeta): Entrada[] {
  const entradas: Entrada[] = [];
  for (const cambio of (aviso?.entry ?? []).flatMap((e) => e.changes ?? [])) {
    if (cambio.field === 'messages') {
      for (const m of cambio.value?.messages ?? []) {
        if (!m.id || !m.from || m.type === 'reaction' || m.type === 'system') continue;
        entradas.push({ tipo: 'cliente', id: m.id, telefono: m.from, texto: m.text?.body?.trim().slice(0, 1500) || null });
      }
    }
    if (cambio.field === 'smb_message_echoes') {
      for (const m of cambio.value?.message_echoes ?? []) if (m.to) entradas.push({ tipo: 'enrique', telefono: m.to });
    }
  }
  return entradas;
}

const soloNumero = (t: string) => t.replace(/\D/g, '');
const lista = (texto: string | undefined) => (texto ?? '').split(',').map(soloNumero).filter(Boolean);

/** Números que el agente nunca atiende (familia, amigos, otros negocios). */
export const excluido = (telefono: string) => lista(process.env.WHATSAPP_EXCLUIR).includes(soloNumero(telefono));

/** Solo WHATSAPP_MODO=produccion envía. Con lista de prueba, solo a esos números. */
export function puedeEnviar(telefono: string): boolean {
  if (process.env.WHATSAPP_MODO !== 'produccion') return false;
  const prueba = lista(process.env.WHATSAPP_NUMEROS_PRUEBA);
  return prueba.length === 0 || prueba.includes(soloNumero(telefono));
}

export async function enviarTexto(telefono: string, texto: string): Promise<void> {
  if (!puedeEnviar(telefono)) return;
  const r = await fetch(`${API}/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { 'X-API-Key': process.env.WHATSAPP_API_KEY ?? '', 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: telefono, type: 'text', text: { body: texto } }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`WhatsApp respondió ${r.status}`);
}
