/** @jest-environment node */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { createAdminSessionToken } from '@/lib/admin-auth';

// Las rutas que leen cookies() reciben la misma cookie que la petición.
let cookie: string | undefined;
jest.mock('next/headers', () => ({ cookies: () => ({ get: () => (cookie ? { value: cookie } : undefined) }) }));
// Si una ruta llega a la base sin sesión válida, la prueba falla.
const base = jest.fn(() => { throw new Error('llegó a la base'); });
jest.mock('@/lib/supabase', () => ({ createAdminClient: () => base(), createClient: () => base(), supabase: {} }));

// Dependencia en un formato que jest no lee; no cambia el control de sesión.
jest.mock('p-limit', () => () => (f: () => unknown) => f());

const api = join(__dirname, '../app/api');
const rutas = (readdirSync(api, { recursive: true }) as string[])
  .filter((r) => r.endsWith('route.ts'))
  .filter((r) => (r.startsWith('admin/') && !/^admin\/(login|logout)\//.test(r)) || (r.startsWith('ml/') && !r.startsWith('ml/webhook')));

describe('rutas del panel', () => {
  const env = process.env;
  beforeAll(() => { process.env = { ...env, ADMIN_SESSION_SECRET: 'x'.repeat(40), ADMIN_PASSWORD: 'clave-de-prueba' }; });
  afterAll(() => { process.env = env; });
  beforeEach(() => base.mockClear());

  it('encuentra las rutas', () => expect(rutas.length).toBeGreaterThan(35));

  it.each(rutas)('%s rechaza sin sesión y con la cookie falsificable de antes', async (ruta) => {
    const modulo = await import(join(api, ruta));
    const metodos = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].filter((m) => modulo[m]);
    expect(metodos.length).toBeGreaterThan(0);
    for (const metodo of metodos) {
      for (const valor of [undefined, 'authenticated']) {
        cookie = valor;
        const peticion = new NextRequest('https://www.tenute.cl/api', {
          method: metodo,
          headers: valor ? { cookie: `admin_session=${valor}` } : {},
          ...(metodo === 'GET' ? {} : { body: '{}' }),
        });
        const r: Response = await modulo[metodo](peticion, { params: { id: '1' } });
        expect([ruta, metodo, valor, r.status]).toEqual([ruta, metodo, valor, 401]);
      }
    }
    expect(base).not.toHaveBeenCalled();
  });

  it('la sesión firmada sí entra', async () => {
    const { GET } = await import('@/app/api/admin/check/route');
    const r = await GET(new NextRequest('https://www.tenute.cl/api', { headers: { cookie: `admin_session=${createAdminSessionToken()}` } }));
    expect(r.status).toBe(200);
  });
});
