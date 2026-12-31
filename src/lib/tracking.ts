/**
 * Seguimiento propio de la compra, del clic al pedido.
 * No guarda nombre, teléfono, correo, RUT ni dirección IP: solo un número al azar
 * por navegador, el paso, el producto y el monto.
 */
const TRACKING_URL = 'https://juiskeeutbaipwbeeezw.supabase.co/functions/v1/tenute-evento';
const VISITOR_KEY = 'tenute_visitante';
const SOURCE_KEY = 'tenute_origen';

export type TrackingEvent =
  | 'visita' | 'producto' | 'agrega' | 'carro' | 'compra' | 'envio' | 'resumen'
  | 'pago' | 'pedido' | 'pagado' | 'whatsapp';

const GOOGLE_EVENT: Partial<Record<TrackingEvent, string>> = {
  producto: 'view_item', agrega: 'add_to_cart', carro: 'view_cart',
  compra: 'begin_checkout', pago: 'add_payment_info', pedido: 'purchase', whatsapp: 'contact',
};

export interface TrackingData {
  producto?: string;
  cantidad?: number;
  monto?: number;
  detalle?: string;
}

const HOSTS: [RegExp, string][] = [
  [/(^|\.)google\./, 'google'], [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook'], [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'],
  [/(^|\.)bing\.com$/, 'bing'],
];

/** De dónde viene la visita: primero las marcas del enlace, después el sitio anterior. */
export function detectSource(search: string, referrer: string, ownHost: string): string {
  const params = new URLSearchParams(search);
  const utm = params.get('utm_source');
  if (utm) {
    const medium = params.get('utm_medium') || params.get('utm_campaign');
    return (medium ? `${utm}/${medium}` : utm).toLowerCase().slice(0, 60);
  }
  if (params.has('gclid')) return 'google/anuncio';
  if (params.has('srsltid')) return 'google/shopping';
  if (params.has('fbclid')) return 'facebook';
  if (!referrer) return 'directo';
  try {
    const host = new URL(referrer).hostname;
    if (host === ownHost) return 'directo';
    return HOSTS.find(([pattern]) => pattern.test(host))?.[1] ?? host.slice(0, 60);
  } catch {
    return 'directo';
  }
}

function visitorId(): string {
  let id = localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

function visitSource(): string {
  let source = sessionStorage.getItem(SOURCE_KEY);
  if (!source) {
    source = detectSource(location.search, document.referrer, location.hostname);
    sessionStorage.setItem(SOURCE_KEY, source);
  }
  return source;
}

/** Nunca lanza ni espera respuesta: si falla, la persona no lo nota. */
export function track(evento: TrackingEvent, data: TrackingData = {}) {
  if (typeof window === 'undefined' || location.pathname.startsWith('/admin')) return;
  try {
    // Como texto simple, sendBeacon no pide permiso previo al servidor y llega aunque se cierre la página.
    navigator.sendBeacon(TRACKING_URL, JSON.stringify({
      evento, visitante: visitorId(), origen: visitSource(), pagina: location.pathname.slice(0, 200),
      celular: window.matchMedia('(max-width: 767px)').matches, ...data,
    }));
    const googleEvent = GOOGLE_EVENT[evento];
    if (googleEvent && window.gtag) {
      window.gtag('event', googleEvent, {
        currency: 'CLP', value: data.monto,
        ...(evento === 'pedido' ? { transaction_id: data.detalle } : {}),
        ...(data.producto ? { items: [{ item_id: data.producto, quantity: data.cantidad ?? 1 }] } : {}),
      });
    }
  } catch {
    // Sin almacenamiento o bloqueado por el navegador: no se mide.
  }
}
