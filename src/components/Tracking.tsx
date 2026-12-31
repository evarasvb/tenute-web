'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { track } from '@/lib/tracking';

/** Registra las páginas vistas que importan para la compra y los clics a WhatsApp. */
export default function Tracking() {
  const pathname = usePathname();

  useEffect(() => {
    try {
      if (!sessionStorage.getItem('tenute_visita')) {
        sessionStorage.setItem('tenute_visita', '1');
        track('visita');
      }
    } catch {
      return; // El navegador bloquea el almacenamiento: no se mide.
    }
    if (pathname.startsWith('/producto/')) track('producto', { producto: pathname.split('/')[2] });
    if (pathname === '/carro') track('carro');
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href*="wa.me/"]');
      if (link) track('whatsapp');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}
