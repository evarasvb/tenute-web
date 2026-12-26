import { NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { createAdminClient } from '@/lib/supabase';
import { atender } from '@/lib/whatsapp/atender';
import { firmaValida, leerAviso } from '@/lib/whatsapp/canal';

export const maxDuration = 300;

/** Avisos de WhatsApp. Responde de inmediato y atiende después. */
export async function POST(request: Request) {
  const cuerpo = await request.text();
  if (!firmaValida(process.env.WHATSAPP_WEBHOOK_SECRET, cuerpo, request.headers.get('x-webhook-signature'))) {
    return NextResponse.json({ error: 'Firma no válida' }, { status: 401 });
  }
  let entradas;
  try {
    entradas = leerAviso(JSON.parse(cuerpo));
  } catch {
    return NextResponse.json({ error: 'Aviso ilegible' }, { status: 400 });
  }
  if (entradas.length > 0) {
    const db = createAdminClient();
    waitUntil(Promise.all(entradas.map((e) =>
      atender(db, e).catch((error) => console.error('[whatsapp]', error instanceof Error ? error.message : error)))));
  }
  return NextResponse.json({ ok: true });
}
