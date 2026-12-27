import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Entrada y salida de WhatsApp, con el formato de Meta.
 *
 * El número sigue en la app del teléfono y además conectado a la API
 * ("coexistencia"). Meta solo lo permite a través de un proveedor; Kapso
 * reenvía los avisos tal como los manda Meta y firma cada uno.
 */
const API = 'https://api.kapso.ai';

export type Entrada =
  /** Mensaje de un cliente. `texto` es null si mandó audio, foto u otra cosa. */
  | { tipo: 'cliente'; linea: string; id: string; telefono: string; texto: string | null }
  /** Enrique escribió a ese número desde su teléfono. */
  | { tipo: 'enrique'; linea: string; telefono: string };

/**
 * apagado: no atiende a nadie.
 * prueba: atiende solo los chats que parten con "Hola Tenute, prueba".
 * produccion: atiende todos los que parten con "Hola Tenute".
 */
export const modo = () => process.env.WHATSAPP_MODO || 'prueba';

/** Secreto de los avisos. Sale de la clave de Kapso para no pedir otra; scripts/conectar-whatsapp.mjs registra el mismo. */
export const secretoAvisos = (claveApi: string | undefined) =>
  claveApi ? createHmac('sha256', claveApi).update('tenute-avisos-whatsapp').digest('hex') : undefined;

export function firmaValida(secreto: string | undefined, cuerpo: string, firma: string | null): boolean {
  if (!secreto || !firma) return false;
  const esperada = Buffer.from(createHmac('sha256', secreto).update(cuerpo).digest('hex'));
  const recibida = Buffer.from(firma);
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida);
}

interface MensajeMeta { id?: string; from?: string; to?: string; type?: string; text?: { body?: string } }
interface AvisoMeta {
  entry?: { changes?: { field?: string; value?: { metadata?: { phone_number_id?: string }; messages?: MensajeMeta[]; message_echoes?: MensajeMeta[] } }[] }[];
}

/** Ignora estados de entrega, historial, contactos y reacciones. */
export function leerAviso(aviso: AvisoMeta): Entrada[] {
  const entradas: Entrada[] = [];
  for (const cambio of (aviso?.entry ?? []).flatMap((e) => e.changes ?? [])) {
    const linea = cambio.value?.metadata?.phone_number_id;
    if (!linea) continue;
    if (cambio.field === 'messages') {
      for (const m of cambio.value?.messages ?? []) {
        if (!m.id || !m.from || m.type === 'reaction' || m.type === 'system') continue;
        entradas.push({ tipo: 'cliente', linea, id: m.id, telefono: m.from, texto: m.text?.body?.trim().slice(0, 1500) || null });
      }
    }
    if (cambio.field === 'smb_message_echoes') {
      for (const m of cambio.value?.message_echoes ?? []) if (m.to) entradas.push({ tipo: 'enrique', linea, telefono: m.to });
    }
  }
  return entradas;
}

const soloNumero = (t: string) => t.replace(/\D/g, '');
const lista = (texto: string | undefined) => (texto ?? '').split(',').map(soloNumero).filter(Boolean);

/** Números que el agente nunca atiende (familia, amigos, otros negocios). */
export const excluido = (telefono: string) => lista(process.env.WHATSAPP_EXCLUIR).includes(soloNumero(telefono));

const kapso = (ruta: string, init: RequestInit) => fetch(`${API}${ruta}`, {
  ...init,
  headers: { 'X-API-Key': process.env.WHATSAPP_API_KEY ?? '', 'Content-Type': 'application/json' },
  signal: AbortSignal.timeout(15_000),
});

export async function enviarTexto(linea: string, telefono: string, texto: string): Promise<void> {
  const r = await kapso(`/meta/whatsapp/v24.0/${linea}/messages`, {
    method: 'POST',
    body: JSON.stringify({ messaging_product: 'whatsapp', to: telefono, type: 'text', text: { body: texto } }),
  });
  if (!r.ok) throw new Error(`WhatsApp respondió ${r.status}`);
}

/** Borra la copia que Kapso guarda de un chat personal. En el teléfono de Enrique no cambia nada. */
export async function olvidarEnKapso(telefono: string): Promise<void> {
  const r = await kapso(`/platform/v1/whatsapp/contacts/${encodeURIComponent(`+${soloNumero(telefono)}`)}`, { method: 'DELETE' });
  if (!r.ok && r.status !== 404) throw new Error(`Kapso no borró el chat personal: ${r.status}`);
}
