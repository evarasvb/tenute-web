import { detectSource } from '@/lib/tracking';

describe('origen de la visita', () => {
  it.each([
    ['?utm_source=Instagram&utm_medium=social', '', 'instagram/social'],
    ['?gclid=x', 'https://www.google.com/', 'google/anuncio'],
    ['?srsltid=x', 'https://www.google.cl/', 'google/shopping'],
    ['', 'https://www.google.cl/', 'google'],
    ['', 'https://l.instagram.com/?u=x', 'instagram'],
    ['', 'https://m.facebook.com/', 'facebook'],
    ['', 'https://www.tenute.cl/catalogo', 'directo'],
    ['', 'https://otro.cl/nota', 'otro.cl'],
    ['', '', 'directo'],
    ['', 'no es una dirección', 'directo'],
  ])('%s desde %s es %s', (search, referrer, source) => {
    expect(detectSource(search, referrer, 'www.tenute.cl')).toBe(source);
  });
});
