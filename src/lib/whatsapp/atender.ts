import type { SupabaseClient } from '@supabase/supabase-js';
import { sendEmailViaResend } from '../resend-client';
import { aProducto, crearTurno, resumenPedido, type Aviso, type FilaProducto, type Pedido, type ProductoAgente } from './agente';
import { enviarTexto, excluido, modo, olvidarEnKapso, type Entrada } from './canal';
import { responder } from './modelo';

const HORA = 3_600_000;
/** Sin mensajes por este tiempo, el agente deja la conversación. */
const DURA = 48 * HORA;
/** Si Enrique escribió hace menos que esto, el agente no entra aunque lo saluden. */
const TURNO_DE_ENRIQUE = 12 * HORA;
/** Espera por si el cliente escribe en varios mensajes seguidos. */
const ESPERA_MS = 4000;
/** Tope diario por cliente, para que nadie dispare el gasto. */
const MAX_DIARIO = 60;

/** Los botones de tenute.cl parten con este saludo. Lo demás es personal y no se lee ni se guarda. */
export const esParaTenute = (texto: string | null) => /^[\s¡!]*hola[\s,]+tenute\b/i.test(texto ?? '');

/** true si a este chat nuevo le toca el asistente según el modo. */
const leToca = (texto: string | null) => esParaTenute(texto)
  && (modo() === 'produccion' || (modo() === 'prueba' && /tenute[\s,.:]+prueba\b/i.test(texto ?? '')));

const SOLO_TEXTO = 'Por ahora solo puedo leer texto. ¿Me lo escribes?';
const FALLA = 'Tuve un problema para responderte. Enrique verá tu mensaje y te contestará por este mismo chat.';

let guardado: { catalogo: ProductoAgente[]; vence: number } | null = null;

async function leerCatalogo(db: SupabaseClient): Promise<ProductoAgente[]> {
  if (guardado && guardado.vence > Date.now()) return guardado.catalogo;
  const { data, error } = await db
    .from('products')
    .select('sku, slug, name, price, cost_price, stock, condition, metadata, categories(name)')
    .eq('active', true)
    .limit(5000);
  if (error) throw new Error(`catálogo: ${error.message}`);
  guardado = { catalogo: (data as FilaProducto[]).map(aProducto), vence: Date.now() + 5 * 60_000 };
  return guardado.catalogo;
}

const escapar = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

async function avisarEnrique(telefono: string, aviso: Aviso, pedido: Pedido, catalogo: ProductoAgente[]) {
  const titulo = aviso.motivo === 'pedido' ? 'Pedido por confirmar' : 'Un cliente necesita que lo veas';
  const lineas = [
    aviso.resumen,
    aviso.nombre && `Nombre: ${aviso.nombre}`,
    `WhatsApp: +${telefono}`,
    aviso.entrega && `Entrega: ${aviso.entrega}`,
    pedido.items.length > 0 && resumenPedido(pedido, catalogo),
    'Cuando le escribas desde tu teléfono, el asistente se retira de ese chat.',
  ].filter((l): l is string => Boolean(l));
  const r = await sendEmailViaResend({
    from: process.env.RESEND_FROM || 'Tenute <onboarding@resend.dev>',
    to: process.env.TENUTE_NOTIFICATION_EMAIL || 'tenute@gmail.com',
    subject: `${titulo}: ${aviso.nombre || `+${telefono}`}`,
    html: `<h2>${titulo}</h2>${lineas.map((l) => `<p>${escapar(l).replace(/\n/g, '<br>')}</p>`).join('')}`
      + `<p><a href="https://wa.me/${telefono}">Abrir el chat</a></p>`,
  });
  if (r.error) throw new Error(`correo: ${r.error.message}`);
}

export async function atender(db: SupabaseClient, entrada: Entrada, espera = ESPERA_MS): Promise<void> {
  const { telefono, linea } = entrada;
  const conversaciones = () => db.from('whatsapp_conversaciones');
  const mensajes = () => db.from('whatsapp_mensajes');

  /** Espera a que Kapso termine de guardar el mensaje y borra su copia. */
  const olvidar = async () => {
    await new Promise((listo) => setTimeout(listo, espera));
    await olvidarEnKapso(telefono);
  };

  if (entrada.tipo === 'enrique') {
    // Solo cambia conversaciones de Tenute; de los demás chats no queda registro.
    const ahora = new Date().toISOString();
    const { data, error } = await conversaciones()
      .update({ enrique_escribio: ahora, activa_hasta: ahora }).eq('telefono', telefono).select('telefono');
    if (error) throw new Error(`conversación: ${error.message}`);
    return data.length === 0 ? olvidar() : undefined;
  }
  if (excluido(telefono)) return olvidar();

  const { data: conv, error } = await conversaciones().select('*').eq('telefono', telefono).maybeSingle();
  if (error) throw new Error(`conversación: ${error.message}`);
  const activa = modo() !== 'apagado' && conv && Date.parse(conv.activa_hasta) > Date.now();
  if (!activa) {
    const loVeEnrique = conv?.enrique_escribio && Date.now() - Date.parse(conv.enrique_escribio) < TURNO_DE_ENRIQUE;
    if (loVeEnrique || !leToca(entrada.texto)) return conv || esParaTenute(entrada.texto) ? undefined : olvidar();
  }
  // Una conversación nueva parte sin el pedido viejo.
  const { error: errorConv } = await conversaciones().upsert({
    telefono,
    activa_hasta: new Date(Date.now() + DURA).toISOString(),
    ...(activa ? {} : { items: [], enviado: false }),
  });
  if (errorConv) throw new Error(`conversación: ${errorConv.message}`);

  const { data: nuevo, error: errorMensaje } = await mensajes()
    .insert({ wamid: entrada.id, telefono, rol: 'user', texto: entrada.texto ?? '(envió un audio, foto o archivo)' })
    .select('id').single();
  if (errorMensaje?.code === '23505') return; // aviso repetido
  if (errorMensaje) throw new Error(`mensaje: ${errorMensaje.message}`);

  /** true si ya no toca responder: llegó otro mensaje, que responderá por todos, o entró Enrique. */
  const superado = async () => {
    const [ultimo, estado] = await Promise.all([
      mensajes().select('id').eq('telefono', telefono).eq('rol', 'user').order('id', { ascending: false }).limit(1).single(),
      conversaciones().select('activa_hasta').eq('telefono', telefono).single(),
    ]);
    return ultimo.data?.id !== nuevo.id || Date.parse(estado.data?.activa_hasta) <= Date.now();
  };
  const contestar = async (texto: string) => {
    await enviarTexto(linea, telefono, texto);
    await mensajes().insert({ telefono, rol: 'assistant', texto });
  };

  const pasar = (resumen: string) =>
    avisarEnrique(telefono, { motivo: 'consulta', nombre: '', entrega: '', resumen }, { items: [], enviado: false }, []);

  await new Promise((listo) => setTimeout(listo, espera));
  if (await superado()) return;
  if (entrada.texto === null) return contestar(SOLO_TEXTO);

  const { count } = await mensajes().select('id', { count: 'exact', head: true })
    .eq('telefono', telefono).eq('rol', 'user').gt('creado_en', new Date(Date.now() - 24 * HORA).toISOString());
  if ((count ?? 0) > MAX_DIARIO) {
    if (count === MAX_DIARIO + 1) await pasar(`Llegó al tope de ${MAX_DIARIO} mensajes en un día. El asistente dejó de responderle hasta mañana.`);
    return;
  }

  try {
    const [catalogo, previos] = await Promise.all([
      leerCatalogo(db),
      mensajes().select('rol, texto').eq('telefono', telefono).order('id', { ascending: false }).limit(30),
    ]);
    const historial = (previos.data ?? []).reverse().map((m) => ({ role: m.rol as 'user' | 'assistant', content: m.texto as string }));
    while (historial[0]?.role === 'assistant') historial.shift();

    const turno = crearTurno(
      catalogo,
      activa ? { items: conv.items, enviado: conv.enviado } : { items: [], enviado: false },
      historial.filter((m) => m.role === 'assistant').map((m) => m.content),
    );
    const texto = await responder(historial, turno);
    if (await superado()) return;
    // Primero se avisa: el cliente solo lee "ya le avisé a Enrique" si es cierto.
    for (const aviso of turno.avisos) await avisarEnrique(telefono, aviso, turno.pedido, catalogo);
    const { error: errorPedido } = await conversaciones().update({ ...turno.pedido }).eq('telefono', telefono);
    if (errorPedido) throw new Error(`pedido: ${errorPedido.message}`);
    await contestar(texto);
  } catch (e) {
    console.error('[whatsapp] no se pudo responder:', e instanceof Error ? e.message : e);
    if (await superado()) return;
    await pasar(`El asistente no pudo responder. El cliente escribió: ${entrada.texto}`).catch((x) => console.error('[whatsapp] aviso:', x));
    await contestar(FALLA);
  }
}
