import { NextResponse } from 'next/server';
import { HOJA, PESTANA, elegirDatos } from '@/lib/casero';

export const dynamic = 'force-dynamic';

// Si algo falla se responde 503 sin guardar: la app muestra los últimos datos buenos con su fecha.
const sinDatos = () => NextResponse.json({ error: 'sin datos nuevos' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });

export async function GET() {
  if (!HOJA) return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'public, s-maxage=3600' } });
  try {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${HOJA}/export?format=csv&gid=${PESTANA}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok || !r.headers.get('content-type')?.startsWith('text/csv')) throw new Error(`la hoja respondió ${r.status}`);
    const { datos, malas } = elegirDatos(await r.text());
    if (malas.length) console.error('casero: filas saltadas', malas.slice(-5));
    if (!datos) return sinDatos();
    return NextResponse.json(datos, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400' } });
  } catch (e) {
    console.error('casero: no se pudo leer la hoja', e instanceof Error ? e.message : e);
    return sinDatos();
  }
}
