import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { CAMPOS_INVENTARIO, aInventario, leerTodo } from '@/lib/inventario';

// Precio y stock siempre desde la base, igual que la ficha del producto.
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    const filas = await leerTodo((desde, hasta) =>
      supabase.from('products').select(CAMPOS_INVENTARIO).eq('active', true).order('id').range(desde, hasta)
    );
    if (!filas.length) throw new Error('sin productos');
    return NextResponse.json({ total: filas.length, productos: filas.map(aInventario) });
  } catch (e) {
    // Con un error FirmaVB conserva lo que tiene; con una lista vacía creería que no hay nada.
    console.error('[inventario]', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Inventario no disponible' }, { status: 503 });
  }
}
