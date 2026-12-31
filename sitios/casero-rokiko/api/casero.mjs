/* Datos del día de la app de verduras. Función de Vercel: responde en /api/casero. Lee la hoja pública de Google, sin claves.
   Archivo armado desde src/lib/casero.ts del repo tenute-web: los cambios de reglas van allá. */
var HOJA = "1cqteMn7CGsQIjfoqTFDl0zQpDoPtRqIR7OemLZRfQ8E";
var PESTANA = 376781659;
var RESPUESTAS = ["fuera", "proh", "orig", "reg", "pozo", "otra", "antes", "abre"];
var DICHO = ["lech", "hoja", "inta", "indap", "coll", "vegal", "vegac", "vegas", "cong"];
var FUENTES = ["gob", "coll", "mall", "usach", "ms", "abre"];
var LARGO = 700;
var esObj = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
var tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function revisarDatos(d, ahora = Date.now()) {
  try {
    if (!esObj(d)) return "no es un objeto";
    const falla = (m) => {
      throw new Error(m);
    };
    const texto = (x, donde, max = LARGO) => {
      if (typeof x !== "string" || !x.trim() || x.length > max || /[<>]/.test(x)) falla(`texto: ${donde}`);
    };
    const lista = (x, donde, max = 60) => Array.isArray(x) && x.length > 0 && x.length <= max ? x : falla(`lista: ${donde}`);
    if (d.v !== 1) falla("versión");
    const rev = typeof d.revision === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d-0[34]:00$/.test(d.revision) ? Date.parse(d.revision) : NaN;
    if (!(rev <= ahora + 36e5)) falla("fecha de revisión");
    texto(d.revision_texto, "revision_texto", 120);
    for (const k of ["aviso", "viene", "inicio", "cambio_intro"]) texto(d[k], k);
    const F = esObj(d.fuentes) ? d.fuentes : falla("fuentes");
    for (const [k, f] of Object.entries(F)) {
      const [nombre, fecha, url, ...resto] = lista(f, `fuentes.${k}`, 3);
      texto(nombre, `fuentes.${k}`, 120);
      texto(fecha, `fuentes.${k}`, 40);
      if (resto.length || typeof url !== "string" || url.length > 500 || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[^\s"'<>]*$/i.test(url)) falla(`enlace: ${k}`);
    }
    for (const k of FUENTES) if (!tiene(F, k)) falla(`falta la fuente ${k}`);
    const fuente = (k, donde) => {
      if (typeof k !== "string" || !tiene(F, k)) falla(`fuente desconocida en ${donde}`);
    };
    const conFuente = (x, donde, vacia = false) => {
      const [t, ...ks] = lista(x, donde, 6);
      texto(t, donde);
      if (!ks.length) falla(`sin fuente: ${donde}`);
      for (const k of ks) if (!(vacia && k === "")) fuente(k, donde);
    };
    conFuente(d.lechuga, "lechuga");
    const T = esObj(d.dicho) ? d.dicho : falla("dicho");
    for (const k of DICHO) if (!tiene(T, k)) falla(`falta dicho.${k}`);
    for (const [k, x] of Object.entries(T)) conFuente(x, `dicho.${k}`);
    const R = esObj(d.respuestas) ? d.respuestas : falla("respuestas");
    if (Object.keys(R).sort().join() !== [...RESPUESTAS].sort().join()) falla("respuestas: claves");
    for (const k of RESPUESTAS) {
      const r = R[k];
      if (!esObj(r) || !["", "d", "n"].includes(r.tono)) return `respuestas.${k}`;
      texto(r.titulo, `respuestas.${k}`, 80);
      if (!Array.isArray(r.puntos) || !Array.isArray(r.fuentes)) return `respuestas.${k}`;
      for (const p of r.puntos) conFuente(p, `respuestas.${k}`);
      for (const p of lista(r.parrafos, `respuestas.${k}`)) texto(p, `respuestas.${k}`);
      for (const f of r.fuentes) fuente(f, `respuestas.${k}`);
      if (!r.puntos.length && !r.fuentes.length) falla(`sin fuente: respuestas.${k}`);
    }
    for (const k of ["autoridades", "especialistas", "falta", "dos"]) for (const x of lista(d[k], k)) conFuente(x, k, k === "falta");
    for (const z of lista(d.zona, "zona")) {
      const [nombre, n] = lista(z, "zona", 2);
      texto(nombre, "zona", 60);
      if (typeof n !== "number" || !(n > 0 && n <= 100)) falla("zona");
    }
    for (const c of lista(d.cambio, "cambio", 120)) {
      const [dia, t, f, marca] = lista(c, "cambio", 4);
      texto(dia, "cambio", 20);
      texto(t, "cambio");
      fuente(f, "cambio");
      if (![void 0, 0, 1].includes(marca)) falla("cambio: marca");
    }
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : "error";
  }
}
function leerCsv(s) {
  const filas = [];
  let fila = [];
  let celda = "";
  let dentro = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (dentro) {
      if (c !== '"') celda += c;
      else if (s[i + 1] === '"') celda += s[++i];
      else dentro = false;
    } else if (c === '"') dentro = true;
    else if (c === ",") {
      fila.push(celda);
      celda = "";
    } else if (c === "\n") {
      filas.push([...fila, celda]);
      fila = [];
      celda = "";
    } else if (c !== "\r") celda += c;
  }
  if (celda || fila.length) filas.push([...fila, celda]);
  return filas;
}
function juntar(base, cambios) {
  const d = { ...base, ...cambios };
  for (const k of ["fuentes", "dicho", "respuestas"]) {
    const [a, b] = [base[k], cambios[k]];
    if (esObj(a) && esObj(b)) d[k] = { ...a, ...b };
  }
  return d;
}
function elegirDatos(csv, ahora = Date.now()) {
  let datos = null;
  const malas = [];
  const filas = leerCsv(csv);
  for (let i = 0; i < filas.length; i++) {
    const celda = (filas[i][1] || "").trim();
    if (!celda || i === 0 && !celda.startsWith("{")) continue;
    let r;
    try {
      r = JSON.parse(celda);
    } catch {
      malas.push(`fila ${i + 1}: no es JSON`);
      continue;
    }
    if (!esObj(r) || typeof r.revision !== "string" || typeof r.revision_texto !== "string") {
      malas.push(`fila ${i + 1}: sin fecha de revisión`);
      continue;
    }
    const d = datos ? juntar(datos, r) : r;
    const problema = revisarDatos(d, ahora);
    if (problema) malas.push(`fila ${i + 1}: ${problema}`);
    else if (datos && Date.parse(d.revision) < Date.parse(datos.revision)) malas.push(`fila ${i + 1}: más vieja que la anterior`);
    else datos = d;
  }
  return { datos, malas };
}

var dar = (d, status, cache) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache } });
async function GET() {
  try {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${HOJA}/export?format=csv&gid=${PESTANA}`, { signal: AbortSignal.timeout(5e3) });
    if (!r.ok || !r.headers.get("content-type")?.startsWith("text/csv")) throw new Error(`la hoja respondió ${r.status}`);
    const { datos, malas } = elegirDatos(await r.text());
    if (malas.length) console.error("casero: filas saltadas", malas.slice(-5));
    if (!datos) throw new Error("sin filas buenas");
    return dar(datos, 200, "public, s-maxage=300, stale-while-revalidate=86400");
  } catch (e) {
    console.error("casero:", e instanceof Error ? e.message : e);
    return dar({ error: "sin datos nuevos" }, 503, "no-store");
  }
}
export {
  GET
};
