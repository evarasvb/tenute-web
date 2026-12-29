/**
 * Datos de la app de verduras (/casero).
 *
 * La revisión diaria agrega una fila a una hoja de Google: columna A, la fecha; columna B, los datos que
 * cambian, en JSON. Aquí se juntan las filas en orden. Una fila dañada se salta, así que el sitio sigue
 * mostrando los últimos datos que estaban bien.
 */

// Id de la hoja (va en su enlace). Vacío = apagado: la app usa los datos que vienen con el sitio.
export const HOJA = '1cqteMn7CGsQIjfoqTFDl0zQpDoPtRqIR7OemLZRfQ8E';
// Id de la pestaña «datos».
export const PESTANA = 376781659;

const RESPUESTAS = ['fuera', 'proh', 'orig', 'reg', 'pozo', 'otra', 'antes', 'abre'];
const DICHO = ['lech', 'hoja', 'inta', 'indap', 'coll', 'vegal', 'vegac', 'vegas', 'cong'];
// Fuentes que app.js nombra directamente.
const FUENTES = ['gob', 'coll', 'mall', 'usach', 'ms', 'abre'];
const LARGO = 700;

type Obj = Record<string, unknown>;

const esObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const tiene = (o: Obj, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** Devuelve el primer problema encontrado, o null si los datos sirven. */
export function revisarDatos(d: unknown, ahora = Date.now()): string | null {
  try {
    if (!esObj(d)) return 'no es un objeto';
    const falla = (m: string): never => {
      throw new Error(m);
    };
    const texto = (x: unknown, donde: string, max = LARGO) => {
      if (typeof x !== 'string' || !x.trim() || x.length > max || /[<>]/.test(x)) falla(`texto: ${donde}`);
    };
    const lista = (x: unknown, donde: string, max = 60): unknown[] =>
      Array.isArray(x) && x.length > 0 && x.length <= max ? x : falla(`lista: ${donde}`);

    if (d.v !== 1) falla('versión');
    const rev = typeof d.revision === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d-0[34]:00$/.test(d.revision) ? Date.parse(d.revision) : NaN;
    if (!(rev <= ahora + 36e5)) falla('fecha de revisión');
    texto(d.revision_texto, 'revision_texto', 120);
    for (const k of ['aviso', 'viene', 'inicio', 'cambio_intro']) texto(d[k], k);

    const F = esObj(d.fuentes) ? d.fuentes : falla('fuentes');
    for (const [k, f] of Object.entries(F)) {
      const [nombre, fecha, url, ...resto] = lista(f, `fuentes.${k}`, 3);
      texto(nombre, `fuentes.${k}`, 120);
      texto(fecha, `fuentes.${k}`, 40);
      if (resto.length || typeof url !== 'string' || url.length > 500 || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[^\s"'<>]*$/i.test(url)) falla(`enlace: ${k}`);
    }
    for (const k of FUENTES) if (!tiene(F, k)) falla(`falta la fuente ${k}`);
    const fuente = (k: unknown, donde: string) => {
      if (typeof k !== 'string' || !tiene(F, k)) falla(`fuente desconocida en ${donde}`);
    };
    // Texto seguido de las claves de sus fuentes. '' = sin fuente, y solo donde se permite.
    const conFuente = (x: unknown, donde: string, vacia = false) => {
      const [t, ...ks] = lista(x, donde, 6);
      texto(t, donde);
      if (!ks.length) falla(`sin fuente: ${donde}`);
      for (const k of ks) if (!(vacia && k === '')) fuente(k, donde);
    };

    conFuente(d.lechuga, 'lechuga');
    const T = esObj(d.dicho) ? d.dicho : falla('dicho');
    for (const k of DICHO) if (!tiene(T, k)) falla(`falta dicho.${k}`);
    for (const [k, x] of Object.entries(T)) conFuente(x, `dicho.${k}`);

    const R = esObj(d.respuestas) ? d.respuestas : falla('respuestas');
    if (Object.keys(R).sort().join() !== [...RESPUESTAS].sort().join()) falla('respuestas: claves');
    for (const k of RESPUESTAS) {
      const r = R[k];
      if (!esObj(r) || !['', 'd', 'n'].includes(r.tono as string)) return `respuestas.${k}`;
      texto(r.titulo, `respuestas.${k}`, 80);
      if (!Array.isArray(r.puntos) || !Array.isArray(r.fuentes)) return `respuestas.${k}`;
      for (const p of r.puntos) conFuente(p, `respuestas.${k}`);
      for (const p of lista(r.parrafos, `respuestas.${k}`)) texto(p, `respuestas.${k}`);
      for (const f of r.fuentes) fuente(f, `respuestas.${k}`);
      if (!r.puntos.length && !r.fuentes.length) falla(`sin fuente: respuestas.${k}`);
    }

    for (const k of ['autoridades', 'especialistas', 'falta', 'dos']) for (const x of lista(d[k], k)) conFuente(x, k, k === 'falta');
    for (const z of lista(d.zona, 'zona')) {
      const [nombre, n] = lista(z, 'zona', 2);
      texto(nombre, 'zona', 60);
      if (typeof n !== 'number' || !(n > 0 && n <= 100)) falla('zona');
    }
    for (const c of lista(d.cambio, 'cambio', 120)) {
      const [dia, t, f, marca] = lista(c, 'cambio', 4);
      texto(dia, 'cambio', 20);
      texto(t, 'cambio');
      fuente(f, 'cambio');
      if (![undefined, 0, 1].includes(marca as number | undefined)) falla('cambio: marca');
    }
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : 'error';
  }
}

/** CSV de Google: celdas entre comillas, con comillas dobles repetidas y saltos de línea adentro. */
export function leerCsv(s: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = '';
  let dentro = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (dentro) {
      if (c !== '"') celda += c;
      else if (s[i + 1] === '"') celda += s[++i];
      else dentro = false;
    } else if (c === '"') dentro = true;
    else if (c === ',') {
      fila.push(celda);
      celda = '';
    } else if (c === '\n') {
      filas.push([...fila, celda]);
      fila = [];
      celda = '';
    } else if (c !== '\r') celda += c;
  }
  if (celda || fila.length) filas.push([...fila, celda]);
  return filas;
}

/** Pone los cambios de una fila sobre los datos anteriores. Las listas se reemplazan enteras. */
function juntar(base: Obj, cambios: Obj): Obj {
  const d: Obj = { ...base, ...cambios };
  for (const k of ['fuentes', 'dicho', 'respuestas']) {
    const [a, b] = [base[k], cambios[k]];
    if (esObj(a) && esObj(b)) d[k] = { ...a, ...b };
  }
  return d;
}

/**
 * Recorre la hoja en orden. La primera fila trae todos los datos; las siguientes, solo lo que cambia
 * (siempre con la fecha de revisión). Una fila que deja los datos mal, o más viejos, se salta entera.
 */
export function elegirDatos(csv: string, ahora = Date.now()): { datos: Obj | null; malas: string[] } {
  let datos: Obj | null = null;
  const malas: string[] = [];
  const filas = leerCsv(csv);
  for (let i = 0; i < filas.length; i++) {
    const celda = (filas[i][1] || '').trim();
    if (!celda || (i === 0 && !celda.startsWith('{'))) continue;
    let r: unknown;
    try {
      r = JSON.parse(celda);
    } catch {
      malas.push(`fila ${i + 1}: no es JSON`);
      continue;
    }
    if (!esObj(r) || typeof r.revision !== 'string' || typeof r.revision_texto !== 'string') {
      malas.push(`fila ${i + 1}: sin fecha de revisión`);
      continue;
    }
    const d: Obj = datos ? juntar(datos, r) : r;
    const problema = revisarDatos(d, ahora);
    if (problema) malas.push(`fila ${i + 1}: ${problema}`);
    else if (datos && Date.parse(d.revision as string) < Date.parse(datos.revision as string)) malas.push(`fila ${i + 1}: más vieja que la anterior`);
    else datos = d;
  }
  return { datos, malas };
}
