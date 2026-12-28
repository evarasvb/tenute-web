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

  it('usa la fila buena más nueva y salta las dañadas', () => {
    const nueva = con((d) => (d.revision = '2026-12-28T10:20:00-03:00'));
    const mala = con((d) => {
      d.revision = '2026-12-29T10:20:00-03:00';
      delete d.aviso;
    });
    const r = elegirDatos(csv(JSON.stringify(sitio()), JSON.stringify(nueva, null, 1), JSON.stringify(mala), '{"v":1,"rev'), AHORA);
    expect(r.datos).toEqual(nueva);
    expect(r.malas).toHaveLength(2);
  });

  it('sin ninguna fila buena no devuelve datos', () => {
    expect(elegirDatos('<!doctype html><title>Inicia sesión</title>', AHORA).datos).toBeNull();
    expect(elegirDatos('', AHORA).datos).toBeNull();
  });
});
