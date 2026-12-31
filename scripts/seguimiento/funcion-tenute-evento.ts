// Recibe los pasos de compra de tenute.cl y los guarda sin datos personales.
// BORRADOR: publicar en FirmaVB-PROD como `tenute-evento` (sin verificación de sesión) solo con el sí del dueño.
// La carpeta _shared es la del proyecto FirmaVB.
import { createClient, secretKey, supabaseUrl } from "../_shared/apiKeys.ts";

const ORIGENES = ["https://www.tenute.cl", "https://tenute.cl"];
const EVENTOS = ["visita", "producto", "agrega", "carro", "compra", "envio", "resumen", "pago", "pedido", "pagado", "whatsapp"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROBOT = /bot|crawl|spider|headless|lighthouse/i;

const texto = (v: unknown, largo: number) => (typeof v === "string" && v ? v.slice(0, largo) : null);
const numero = (v: unknown, tope: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= tope ? Math.round(v) : null;

const sb = createClient(supabaseUrl(), secretKey());

Deno.serve(async (req) => {
  const vacio = (s: number) => new Response(null, { status: s });
  if (req.method !== "POST" || !ORIGENES.includes(req.headers.get("origin") ?? "")) return vacio(403);
  if (ROBOT.test(req.headers.get("user-agent") ?? "")) return vacio(204);
  const crudo = await req.text();
  if (crudo.length > 2000) return vacio(413);
  let b: Record<string, unknown>;
  try { b = JSON.parse(crudo); } catch { return vacio(400); }
  if (typeof b?.visitante !== "string" || !UUID.test(b.visitante) || !EVENTOS.includes(b.evento as string)) return vacio(400);

  const { error } = await sb.from("tenute_eventos").insert({
    visitante: b.visitante, evento: b.evento, origen: texto(b.origen, 60), pagina: texto(b.pagina, 200),
    producto: texto(b.producto, 160), cantidad: numero(b.cantidad, 1e6), monto: numero(b.monto, 1e9),
    detalle: texto(b.detalle, 40), celular: typeof b.celular === "boolean" ? b.celular : null,
  });
  if (error) console.error("[tenute-evento]", error.message);
  return vacio(error ? 500 : 204);
});
