import Anthropic from '@anthropic-ai/sdk';
import { HERRAMIENTAS, INSTRUCCIONES, crearTurno, paraWhatsapp } from './agente';

const MODELO = process.env.WHATSAPP_MODELO || 'claude-opus-5-6';
const MAX_VUELTAS = 8;

export interface Mensaje { role: 'user' | 'assistant'; content: string }

/**
 * Una respuesta del agente. `historial` termina en el mensaje del cliente.
 * Lanza un error si no logra una respuesta que se pueda enviar.
 */
export async function responder(
  historial: Mensaje[],
  turno: ReturnType<typeof crearTurno>,
  cliente: Pick<Anthropic, 'beta'> = new Anthropic({ timeout: 60_000 }),
): Promise<string> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [...historial];
  for (let vuelta = 0; vuelta < MAX_VUELTAS; vuelta++) {
    const r = await cliente.beta.messages.create({
      model: MODELO,
      max_tokens: 8000,
      output_config: { effort: 'low' },
      // Si un filtro de seguridad rechaza la consulta por error, responde otro modelo. Haiku no lo admite.
      ...(MODELO.includes('haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
      system: [
        { type: 'text', text: INSTRUCCIONES, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: turno.estado },
      ],
      tools: HERRAMIENTAS,
      messages,
    });
    messages.push({ role: 'assistant', content: r.content });

    if (r.stop_reason === 'tool_use') {
      messages.push({
        role: 'user',
        content: r.content.flatMap((b) => (b.type === 'tool_use'
          ? [{ type: 'tool_result' as const, tool_use_id: b.id, content: turno.ejecutar(b.name, b.input as Record<string, unknown>) }]
          : [])),
      });
      continue;
    }
    if (r.stop_reason !== 'end_turn') throw new Error(`el modelo se detuvo: ${r.stop_reason}`);

    const texto = paraWhatsapp(r.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n'));
    const correccion = texto ? turno.revisar(texto) : 'Tu mensaje llegó vacío. Escríbelo de nuevo.';
    if (!correccion) return texto;
    messages.push({ role: 'user', content: correccion });
  }
  throw new Error('sin respuesta que se pueda enviar');
}
