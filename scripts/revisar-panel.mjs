/**
 * Detiene el despliegue de producción si el panel quedaría sin acceso.
 * Así sigue en línea la versión anterior y nadie queda fuera.
 * Nunca muestra valores, solo si están o no.
 */
if (process.env.VERCEL_ENV === 'production') {
  const clave = process.env.ADMIN_PASSWORD ?? '';
  const secreto = (process.env.ADMIN_SESSION_SECRET ?? '').length >= 32 || (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').length >= 32;
  if (!clave || !secreto) {
    console.error(`[panel] despliegue detenido: falta ${!clave ? 'ADMIN_PASSWORD' : 'el secreto de la sesión'}`);
    process.exit(1);
  }
  // Valores que estuvieron escritos en el código público.
  const publica = ['tenute2026', 'cambia_esto_en_produccion'].includes(clave);
  console.log(`[panel] clave propia: ${publica ? 'NO, es una que estuvo en el código público; hay que cambiarla' : 'sí'}; larga: ${clave.length >= 12 ? 'sí' : 'no'}`);
}
