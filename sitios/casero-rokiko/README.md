# De dónde viene, casero (casero.rokiko.com)

La misma app de `public/casero`, sin la marca de la tienda, como sitio aparte. `public/` son archivos estáticos y `api/casero.mjs` entrega los datos del día desde la hoja pública de Google. Las reglas de esos datos se cambian en `src/lib/casero.ts` y de ahí se arma este archivo. No depende de la tienda ni la modifica.
