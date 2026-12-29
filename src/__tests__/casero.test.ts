import { readFileSync } from 'fs';
import vm from 'vm';
import { elegirDatos, leerCsv, revisarDatos } from '@/lib/casero';

const sitio = (): any => {
  const c: any = vm.createContext({});
  vm.runInContext(readFileSync('public/casero/datos.js', 'utf8'), c);
  return JSON.parse(JSON.stringify(c.DATOS));
};
const AHORA = Date.parse('2026-12-31T12:00:00-03:00');
const con = (f: (d: any) => void) => {
  const d = sitio();
  f(d);
  return d;
};
const csv = (...celdas: string[]) => ['fecha,datos', ...celdas.map((c) => `2026-12-28,"${c.replace(/"/g, '""')}"`)].join('\r\n');

describe('datos de /casero', () => {
  it('los datos que vienen con el sitio sirven', () => {
    expect(revisarDatos(sitio(), AHORA)).toBeNull();
  });

  it.each<[string, (d: any) => void]>([
    ['otra versión', (d) => (d.v = 2)],
    ['fecha del futuro', (d) => (d.revision = '2027-06-01T10:00:00-04:00')],
    ['fecha rara', (d) => (d.revision = 'ayer')],
    ['sin aviso', (d) => delete d.aviso],
    ['HTML en un texto', (d) => (d.aviso = 'Hola <img src=x onerror=alert(1)>')],
    ['enlace que no es https', (d) => (d.fuentes.gob[2] = 'javascript:alert(1)')],
    ['enlace con comillas', (d) => (d.fuentes.gob[2] = 'https://a.cl/"onclick="x')],
    ['fuente que no existe', (d) => (d.autoridades[0][1] = 'nadie')],
    ['fuente heredada', (d) => (d.autoridades[0][1] = 'constructor')],
    ['afirmación sin fuente', (d) => (d.autoridades[0] = ['Todo es seguro.'])],
    ['falta una respuesta', (d) => delete d.respuestas.abre],
    ['respuesta sin fuente', (d) => (d.respuestas.pozo.fuentes = [])],
    ['lista vacía', (d) => (d.cambio = [])],
    ['porcentaje como texto', (d) => (d.zona[0][1] = '21')],
  ])('rechaza: %s', (_n, f) => {
    expect(revisarDatos(con(f), AHORA)).not.toBeNull();
  });

  it.each([null, [], 'x', 3, {}])('rechaza %p sin romperse', (x) => {
    expect(revisarDatos(x, AHORA)).not.toBeNull();
  });

  it('lee celdas con comillas, comas y saltos de línea', () => {
    expect(leerCsv('a,"b ""c"", d\ne"\r\nf,g')).toEqual([['a', 'b "c", d\ne'], ['f', 'g']]);
  });

  const rev = (dia: string) => ({ revision: `2026-12-${dia}T12:00:00-03:00`, revision_texto: `${dia} de diciembre` });

  it('junta las filas en orden y salta las dañadas', () => {
    const r = elegirDatos(
      csv(
        JSON.stringify({ ...sitio(), ...rev('29') }),
        JSON.stringify({ ...rev('30'), aviso: 'Aviso nuevo.', fuentes: { nueva: ['Salud', '30 dic', 'https://www.minsal.cl/x'] } }),
        JSON.stringify({ ...rev('31'), aviso: '<b>malo</b>' }),
        JSON.stringify({ aviso: 'Sin fecha.' }),
        JSON.stringify({ ...rev('28'), aviso: 'Viejo.' }),
        '{"revision":"2026',
      ),
      AHORA,
    );
    expect(r.datos).toMatchObject({ ...rev('30'), aviso: 'Aviso nuevo.', viene: sitio().viene });
    expect(Object.keys(r.datos!.fuentes as object)).toHaveLength(Object.keys(sitio().fuentes).length + 1);
    expect(r.malas).toHaveLength(4);
  });

  it('un cambio sin datos completos antes no sirve', () => {
    expect(elegirDatos(csv(JSON.stringify({ ...rev('30'), aviso: 'Solo esto.' })), AHORA).datos).toBeNull();
  });

  it('sin ninguna fila buena no devuelve datos', () => {
    expect(elegirDatos('<!doctype html><title>Inicia sesión</title>', AHORA).datos).toBeNull();
    expect(elegirDatos('', AHORA).datos).toBeNull();
  });
});
