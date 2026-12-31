/**
 * Publicación única de lo contado en el local el 31-dic-2026, aprobada por el dueño ese día.
 *
 * Corre antes de `next build`, solo en el despliegue de producción. Nunca hace fallar el build.
 *
 * - Los que ya están: cambia precio, stock, foto y textos solo si precio y stock siguen como se
 *   leyeron. Si alguien vendió o editó, lo deja y lo registra. El respaldo queda en el registro.
 * - Los nuevos: se crean solo si no existe otro con el mismo código o dirección.
 * - La cantidad es la del local, por eso todo el stock queda en `stock_local21`.
 * - Al cambiar un precio borra `compare_price`, para no mostrar un descuento falso.
 * - Deja de actuar después de VENCE, para no pisar ventas ni cambios posteriores.
 */
import { pathToFileURL } from 'node:url';

const VENCE = '2026-12-31T20:00:00-03:00';
const FOTOS = 'https://www.tenute.cl/productos/';
const OFICINA = 'Artículos de oficina';
const PAPEL = 'Papelería';

/** `antes` = [precio, stock] leídos el 31-dic. */
export const EXISTENTES = [
  { sku: 'torr27352', antes: [2890, 22], price: 2890, stock: 10 },
  { sku: 'ACB70167', antes: [3990, 139], price: 1180, stock: 10, foto: 'acuarela-barrilito-acp12.jpg' },
  { sku: 'ARTEL2001-15/07', antes: [2000, 24], price: 1690, stock: 10, foto: 'marcadores-artel-12.jpg' },
  { sku: 'MARZ084', antes: [700, 43], price: 1200, stock: 10, foto: 'arpillera-natural-marzu.jpg', brand: 'MARZÚ', name: 'Arpillera natural Marzú 40 x 25 cm' },
  { sku: 'MARZ463', antes: [815, 10], price: 1200, stock: 30, foto: 'arpillera-colores-marzu.jpg', brand: 'MARZÚ', name: 'Arpillera de color Marzú 40 x 25 cm',
    description: 'Arpillera de color Marzú, trozo de 40 x 25 cm. Hay roja, verde y azul: indica el color al comprar. Para manualidades, trabajos escolares y decoración. Se vende por unidad.' },
  { sku: 'JMIBANDHOL001', antes: [436, 328], price: 990, stock: 50, foto: 'banderitas-flecha-jm-import.jpg', brand: 'JM IMPORT', name: 'Banderitas adhesivas flecha JM Import, 5 colores, 125 hojas' },
  { sku: 'TOR28090', antes: [2610, 16], price: 2610, stock: 5, foto: 'banderitas-torre-soho-160.jpg', name: 'Banderitas adhesivas pop up Torre Soho, 160 hojas en 4 colores',
    description: 'Banderitas adhesivas pop up Torre Soho de 1,2 x 4,5 cm, 160 hojas en 4 colores, con dispensador. Para marcar páginas y separar temas. Se vende por blíster.' },
  { sku: 'TOR30244', antes: [2790, 54], price: 2790, stock: 20, foto: 'torre-stick-115g.jpg' },
  { sku: 'JMIADHESHI017', antes: [961, 52], price: 1280, stock: 30, foto: 'barras-silicona-jm-import-12.jpg', brand: 'JM IMPORT', name: 'Barras de silicona JM Import 7,4 mm x 15 cm, 12 piezas',
    description: 'Barras de silicona delgadas JM Import de 7,4 mm x 15 cm, paquete de 12 piezas. Repuesto para pistola de silicona. Se vende por paquete.' },
  { sku: 'JAM7202002', antes: [3190, 26], price: 3150, stock: 3, foto: 'cola-fria-fultons-1kg.jpg' },
  { sku: 'JMIADHEBEI009', antes: [2300, 24], price: 2100, stock: 4, foto: 'cola-fria-jm-import-500ml.jpg', brand: 'JM IMPORT' },
  // El destacador y el bolígrafo gel se contaron en cajas de 12: la ficha por unidad queda en 0.
  { sku: 'PNB101407', antes: [438, 12], price: 438, stock: 0 },
  { sku: 'JMIBOLIBEI005', antes: [512, 44], price: 512, stock: 0, brand: 'JM IMPORT' },
  { sku: 'ACB27324', antes: [1980, 60], price: 2490, stock: 40, foto: 'archivador-wilson-jones-carta-burdeo.jpg',
    description: 'Archivador de palanca Wilson Jones Premium, tamaño carta, lomo ancho, color burdeo. Para guardar y ordenar documentos. Se vende por unidad.' },
  { sku: 'PRI80772', antes: [6320, 33], price: 6320, stock: 20, foto: 'libro-actas-aron-200.jpg' },
  { sku: 'TOR35312', antes: [3280, 8], price: 3140, stock: 50, foto: 'correspondencia-torre-100.jpg' },
  { sku: 'PRI82870', antes: [6200, 15], price: 4280, stock: 50, foto: 'correspondencia-orgarex-oficio.jpg' },
  { sku: 'TOR11649', antes: [1820, 40], price: 1590, stock: 20, foto: 'block-anillado-colon-80.jpg' },
  { sku: 'TOR11653', antes: [2000, 60], price: 1590, stock: 10, foto: 'block-prepicado-colon-carta-80.jpg', name: 'Block prepicado perforado Colón carta, matemática 7 mm, 80 hojas' },
  { sku: 'PRI11418M7', antes: [2000, 10], price: 2000, stock: 0 }, // repetida de TOR11653
  { sku: 'TOR22464', antes: [2164, 25], price: 1390, stock: 20, foto: 'block-apuntes-auca-oficio-80.jpg', brand: 'AUCA' },
  { sku: 'TOR35266', antes: [1990, 192], price: 1990, stock: 5, foto: 'set-escritura-torre-4.jpg', name: 'Set de escritura universitario Torre, 4 piezas' },
  { sku: 'TOR35285', antes: [3280, 20], price: 3990, stock: 10, foto: 'fundas-torre-carta-100.jpg' },
  { sku: 'DNLST2-280-50R', antes: [1384, 56], price: 1390, stock: 100, foto: 'film-tami-28cm-50m.jpg', brand: 'TAMI', name: 'Film para alimentos Tami 28 cm x 50 m',
    description: 'Film de PVC para alimentos Tami (tipo alusa), 28 cm x 50 m. Para cubrir y envolver alimentos. Se vende por rollo.' },
  { sku: 'GOMASHI098', antes: [1890, 50], price: 1790, stock: 30 },
  { sku: 'ADIACTP124101', antes: [5900, 3], price: 1690, stock: 20, foto: 'portapapeles-selloffice-a4.jpg', brand: 'SELLOFFICE', name: 'Portapapeles con clip Selloffice A4, madera',
    description: 'Portapapeles Selloffice de madera con clip de acero, tamaño A4 (32 x 23 cm). Para escribir de pie o en terreno. Se vende por unidad.' },
  { sku: '10121', antes: [7999, 12], price: 5225, stock: 10, foto: 'tempera-playcolor-metallic-12.jpg', name: 'Témpera sólida Playcolor Metallic, 12 colores',
    description: 'Témpera sólida en barra Playcolor Metallic One, 12 colores metalizados de 10 g. Pinta sin agua ni pincel. Se vende por caja.' },
  { sku: 'TOR34196', antes: [2490, 190], price: 2490, stock: 30, foto: 'set-escolar-torre-5.jpg', name: 'Set escolar Torre, 5 piezas' },
  { sku: '556632', antes: [690, 168], price: 590, stock: 10, brand: 'ARTE & COR', name: 'Minas para portaminas Arte & Cor 0,7 mm HB, tubo de 30',
    description: 'Minas Arte & Cor HB de 0,7 mm x 60 mm para portaminas. Se vende por tubo de 30 minas.' },
  // Vistos en las fotos de los muebles: cantidad mínima a la vista.
  { sku: 'LIB15152-1', antes: [6160, 30], price: 6020, stock: 1 },
  { sku: 'ACB15263', antes: [2660, 6], price: 3590, stock: 3, foto: 'archivador-wilson-jones-carta-1-5.jpg', name: 'Archivador Wilson Jones carta 2 aros, 1 1/2 pulgada, blanco' },
  { sku: 'TOR27372', antes: [1013, 45], price: 990, stock: 20 },
  { sku: 'PNB349771', antes: [1737, 30], price: 1000, stock: 3 },
  { sku: 'ACB676', antes: [770, 56], price: 700, stock: 2, foto: 'doble-clip-acco-32mm.jpg' },
  { sku: 'TOR11714', antes: [420, 30], price: 410, stock: 2, foto: 'clip-triangular-torre-32mm.jpg' },
  { sku: 'PRI11001', antes: [1001, 108], price: 990, stock: 7, foto: 'taco-papel-blanco-500.jpg', brand: 'HALLEY' },
];

const n = (sku, slug, name, description, brand, unit, price, stock, foto, categoria = OFICINA) =>
  ({ sku, slug, name, description, brand, unit, price, stock, foto, categoria });

export const NUEVOS = [
  n('TENUTE-NOTAS-STICKWRITE-38X51', 'notas-adhesivas-stick-write-38x51-300-hojas', 'Notas adhesivas Stick & Write 38 x 51 mm, 300 hojas',
    'Notas adhesivas Stick & Write de 38 x 51 mm, 3 colores pastel, 300 hojas. Para dejar recordatorios y marcar páginas. Se vende por paquete.', 'STICK & WRITE', 'PACK', 790, 50, 'notas-stick-write-38x51.jpg', PAPEL),
  n('TENUTE-BANDERITAS-LAVORO-POPUP', 'banderitas-pop-up-lavoro-25x45-6-colores', 'Banderitas adhesivas pop up Lavoro 25 x 45 mm, 6 colores',
    'Banderitas adhesivas pop up Lavoro de 25 x 45 mm con dispensador, 6 colores de 20 hojas cada uno. Para marcar páginas y separar temas. Se vende por blíster.', 'LAVORO', 'PACK', 1670, 50, 'banderitas-popup-lavoro.jpg', PAPEL),
  n('TENUTE-SILICONA-TORRE-30ML', 'silicona-liquida-torre-30-ml', 'Silicona líquida Torre 30 ml',
    'Silicona líquida Torre de 30 ml, adhesivo de contacto para cartón, goma eva y manualidades. Advertencia del envase: producto tóxico e inflamable; no se vende a menores de 18 años y se debe evitar el contacto con los ojos. Se vende por unidad.', 'TORRE', 'UN', 679, 50, 'silicona-liquida-torre-30ml.jpg'),
  n('TENUTE-DESTACADOR-FULTONS-VERDE-X12', 'destacador-fultons-verde-caja-12', 'Destacador Fultons verde punta biselada, caja de 12',
    'Destacador de escritorio Fultons color verde, punta biselada. Para resaltar texto. Se vende por caja de 12 destacadores.', 'FULTONS', 'CAJA', 4990, 4, 'destacador-fultons-verde-caja-12.jpg'),
  n('TENUTE-CORCHETES-SWINGLINE-26-6-X5000', 'corchetes-swingline-26-6-caja-5000', 'Corchetes Swingline 26/6, caja de 5.000',
    'Corchetes estándar Swingline 26/6 con punta cincel, para corcheteras de escritorio, hasta 25 hojas. Se vende por caja de 5.000 corchetes.', 'SWINGLINE', 'CAJA', 990, 5000, 'corchetes-swingline-26-6-5000.jpg'),
  n('TENUTE-CINTA-MAGICA-SCOTCH-12X33', 'cinta-magica-scotch-12-7-mm-x-32-9-m', 'Cinta mágica Scotch 3M 12,7 mm x 32,9 m',
    'Cinta mágica Scotch de 3M, de 12,7 mm x 32,9 m. No se nota sobre el papel y se puede escribir encima. Se vende por rollo.', '3M SCOTCH', 'UN', 5190, 50, 'cinta-magica-scotch-12-7.jpg'),
  n('TENUTE-ETIQUETA-HAND-6600FECH-X10', 'etiquetas-hand-fecha-elaboracion-vencimiento-10-rollos', 'Etiquetas Hand fecha de elaboración y vencimiento, 10 rollos',
    'Etiquetas adhesivas blancas Hand 6600FECH de 23 x 16 mm, con fecha de elaboración y de vencimiento. Se vende por paquete de 10 rollos de 800 etiquetas.', 'HAND', 'PACK', 6870, 10, 'etiquetas-hand-6600fech.jpg'),
  n('TENUTE-BOLIGRAFO-GEL-JM-AZUL-X12', 'boligrafo-gel-jm-import-azul-caja-12', 'Bolígrafo gel azul JM Import 0,5 mm, caja de 12',
    'Bolígrafo gel azul JM Import, punta fina de 0,5 mm y escritura suave. Para escribir en oficina, colegio o casa. Se vende por caja de 12 bolígrafos.', 'JM IMPORT', 'CAJA', 5990, 200, 'boligrafo-gel-jm-azul-caja-12.jpg'),
  n('TENUTE-BOLIGRAFO-PASTA-JM-NEGRO-X50', 'boligrafo-pasta-jm-import-negro-caja-50', 'Bolígrafo pasta negro JM Import 0,7 mm, caja de 50',
    'Bolígrafo de pasta negro JM Import, punta de 0,7 mm. Para escribir en oficina, colegio o casa. Se vende por caja de 50 bolígrafos.', 'JM IMPORT', 'CAJA', 4790, 10, 'boligrafo-pasta-jm-negro-caja-50.jpg'),
  n('TOR26829', 'libro-asistencia-auca-50-hojas', 'Libro de asistencia Auca, 50 hojas',
    'Libro de asistencia Auca de 50 hojas. Para llevar el registro de asistencia en papel. Se vende por unidad.', 'AUCA', 'UN', 2680, 50, 'libro-asistencia-auca-50.jpg', PAPEL),
  n('TOR17877', 'croquera-torre-oficio-100-hojas', 'Croquera Torre oficio 21 x 32 cm, 100 hojas',
    'Croquera anillada Torre tamaño oficio, 21 x 32 cm, 100 hojas de papel bond de 80 g. Para dibujo y pintura. Se vende por unidad.', 'TORRE', 'UN', 3130, 20, 'croquera-torre-oficio-100.jpg', PAPEL),
  n('TENUTE-PERMANENTE-FULTONS-VERDE-X12', 'marcador-permanente-fultons-verde-caja-12', 'Marcador permanente Fultons verde punta redonda, caja de 12',
    'Marcador permanente Fultons color verde, punta redonda. Para marcar cartón, plástico y otras superficies. Se vende por caja de 12 marcadores.', 'FULTONS', 'CAJA', 3470, 10, 'permanente-fultons-verde-caja-12.jpg'),
  n('TENUTE-PAPEL-LUSTRE-PROARTE', 'carpeta-papel-lustre-proarte-20-hojas', 'Carpeta papel lustre Proarte, 20 hojas en 15 colores',
    'Carpeta de papel lustre Proarte, 20 hojas en 15 colores, 26,5 x 37,5 cm. Para manualidades y trabajos escolares. Se vende por carpeta.', 'PROARTE', 'UN', 1490, 100, 'papel-lustre-proarte-20.jpg', PAPEL),
  n('TENUTE-HUELLERO-HAND-NEGRO', 'huellero-dactilar-hand-negro', 'Huellero dactilar Hand negro',
    'Huellero dactilar Hand con tinta negra. Para estampar la huella en documentos. Se vende por unidad.', 'HAND', 'UN', 1290, 20, 'huellero-hand-negro.jpg'),
  n('TENUTE-PILAS-DURACELL-AA-X2', 'pilas-duracell-aa-blister-2', 'Pilas alcalinas Duracell AA, blíster de 2',
    'Pilas alcalinas Duracell AA de 1,5 V. Revisa que tu equipo use esta medida. Se vende por blíster de 2 pilas.', 'DURACELL', 'PACK', 2690, 20, 'pilas-duracell-aa-2.jpg', 'Tecnología'),
  n('TENUTE-PILAS-DURACELL-AAA-X2', 'pilas-duracell-aaa-blister-2', 'Pilas alcalinas Duracell AAA, blíster de 2',
    'Pilas alcalinas Duracell AAA de 1,5 V. Revisa que tu equipo use esta medida. Se vende por blíster de 2 pilas.', 'DURACELL', 'PACK', 2490, 20, 'pilas-duracell-aaa-2.jpg', 'Tecnología'),
  n('TENUTE-PILAS-DURACELL-RECARGABLES-AA-X2', 'pilas-recargables-duracell-aa-blister-2', 'Pilas recargables Duracell AA 2.500 mAh, blíster de 2',
    'Pilas recargables Duracell AA de 2.500 mAh. Necesitan cargador, que no viene incluido. Se vende por blíster de 2 pilas.', 'DURACELL', 'PACK', 6890, 1, 'pilas-duracell-recargables-aa-2.jpg', 'Tecnología'),
  n('JMIFUNDHOL001', 'fundas-transparentes-oficio-jm-import-100', 'Fundas transparentes oficio JM Import, 100 unidades',
    'Fundas transparentes JM Import tamaño oficio, 35 micras, con perforación universal para archivador. Se vende por paquete de 100 fundas.', 'JM IMPORT', 'PACK', 2790, 20, 'fundas-jm-import-oficio-100.jpg', PAPEL),
  n('TENUTE-ACEITE-GBC-DESTRUCTORA-473ML', 'aceite-lubricante-gbc-destructora-473-ml', 'Aceite lubricante GBC para destructora de papel, 473 ml',
    'Aceite sintético lubricante GBC para destructoras de papel, 473 ml. Para lubricar las cuchillas. Mantener fuera del alcance de los niños. Se vende por unidad.', 'GBC', 'UN', 12490, 2, 'aceite-destructora-gbc-473ml.jpg'),
  n('PNB507040', 'goma-eva-fluor-art-craft-20x30-6-laminas', 'Goma eva flúor Art & Craft 20 x 30 cm, 6 láminas',
    'Goma eva en colores flúor Art & Craft de 20 x 30 cm y 2 mm, 6 láminas de colores surtidos. Para manualidades y trabajos escolares. Se vende por paquete.', 'ART & CRAFT', 'PACK', 1490, 10, 'goma-eva-fluor-art-craft-6.jpg'),
  n('TENUTE-PASTEL-OLEO-TORRE-24', 'pasteles-al-oleo-torre-24-colores', 'Pasteles al óleo Torre Sense of Color, 24 colores',
    'Lápices pasteles al óleo artísticos Torre Sense of Color, 24 colores. Para dibujo y pintura. Se vende por caja.', 'TORRE', 'CAJA', 11690, 10, 'pasteles-oleo-torre-24.jpg'),
  n('TENUTE-NOTAS-NEON-STICKWRITE-76X76', 'notas-adhesivas-neon-stick-write-76x76-150-hojas', 'Notas adhesivas neón Stick & Write 76 x 76 mm, 150 hojas',
    'Notas adhesivas neón Stick & Write de 76 x 76 mm, 150 hojas. Para dejar recordatorios y marcar páginas. Se vende por paquete.', 'STICK & WRITE', 'PACK', 1390, 100, 'notas-neon-stick-write-76x76.jpg', PAPEL),
  n('TENUTE-CARTON-PIEDRA-HAND-20X30-X6', 'set-carton-piedra-hand-20x30-6-hojas', 'Set cartón piedra Hand 20 x 30 cm, 6 hojas',
    'Set de cartón piedra Hand de 20 x 30 cm y 1,5 mm de grosor, 6 hojas. Para maquetas, encuadernación y manualidades. Se vende por set.', 'HAND', 'PACK', 1990, 10, 'set-carton-piedra-hand-6.jpg', PAPEL),
  n('JMIMINABEI003', 'minas-portaminas-jm-import-0-9-hb-tubo-12', 'Minas para portaminas JM Import 0,9 mm HB, tubo de 12',
    'Minas JM Import HB de 0,9 mm para portaminas. Se vende por tubo de 12 minas.', 'JM IMPORT', 'UN', 250, 10, 'minas-jm-import-09.jpg'),
  n('TENUTE-CORCHETERA-ISOFIT-CP30', 'corchetera-isofit-cp-30', 'Corchetera Isofit CP-30',
    'Corchetera Isofit CP-30, hasta 25 hojas, usa corchetes 26/6. Para unir hojas en oficina, colegio o casa. Se vende por unidad.', 'ISOFIT', 'UN', 2890, 4, 'corchetera-isofit-cp30.jpg'),
  n('TENUTE-FECHADOR-TRODAT-4729', 'fechador-trodat-printy-4729', 'Timbre fechador Trodat Printy 4729, 50 x 30 mm, sin grabar',
    'Timbre fechador automático Trodat Printy 4729, área de 50 x 30 mm con fecha al centro. Viene sin grabar: el texto se manda a hacer aparte. Se vende por unidad.', 'TRODAT', 'UN', 29990, 2, 'fechador-trodat-4729.jpg'),
  n('TENUTE-TIMBRE-TRODAT-4923', 'timbre-trodat-printy-4923', 'Timbre automático Trodat Printy 4923, 30 x 30 mm, sin grabar',
    'Timbre automático Trodat Printy 4923, área cuadrada de 30 x 30 mm. Viene sin grabar: el texto o logo se manda a hacer aparte. Se vende por unidad.', 'TRODAT', 'UN', 15990, 1, 'timbre-trodat-4923.jpg'),
  // Vistos en las fotos de los muebles: cantidad mínima a la vista.
  n('TENUTE-CORCHETERA-REXEL-GOLIATH', 'corchetera-industrial-rexel-goliath', 'Corchetera industrial Rexel Goliath, hasta 100 hojas',
    'Corchetera de trabajo pesado Rexel Goliath, hasta 100 hojas, usa corchetes N° 66. Se vende por unidad.', 'REXEL', 'UN', 29990, 3, 'corchetera-rexel-goliath.jpg'),
  n('TENUTE-CORCHETERA-ISOFIT-CI1000L', 'corchetera-industrial-isofit-ci-1000l', 'Corchetera industrial Isofit CI-1000L',
    'Corchetera de trabajo pesado Isofit CI-1000L. Para unir documentos de muchas hojas. Se vende por unidad.', 'ISOFIT', 'UN', 24990, 2, 'corchetera-isofit-ci1000l.jpg'),
  n('TENUTE-CORCHETERA-TORRE-B7', 'corchetera-metalica-torre-b7', 'Corchetera metálica Torre B7 negra, 30 hojas',
    'Corchetera metálica Torre B7 color negro, hasta 30 hojas, con corcheteo plano. Se vende por unidad.', 'TORRE', 'UN', 11890, 2, 'corchetera-torre-b7.jpg'),
  n('TENUTE-CORCHETERA-RAPID-K1', 'corchetera-alicate-rapid-k1-classic', 'Corchetera alicate Rapid K1 Classic',
    'Corchetera metálica tipo alicate Rapid K1 Classic. Para corchetear con una mano hojas, bolsas y etiquetas. Se vende por unidad.', 'RAPID', 'UN', 24560, 2, 'corchetera-rapid-k1.jpg'),
  n('TENUTE-CORCHETERA-TORRE-SOFT-TOUCH', 'corchetera-torre-soft-touch-50-hojas', 'Corchetera Torre Soft Touch, 50 hojas',
    'Corchetera Torre Soft Touch, hasta 50 hojas, con 50% de menor esfuerzo según el fabricante. Se vende por unidad.', 'TORRE', 'UN', 8490, 1, 'corchetera-torre-soft-touch.jpg'),
  n('TOR30306', 'archivador-vinilo-torre-oficio-azul', 'Archivador de vinilo Torre oficio azul, 2 anillos',
    'Archivador de vinilo Torre tamaño oficio, color azul, 2 anillos. Para guardar y ordenar documentos. Se vende por unidad.', 'TORRE', 'UN', 3870, 2, 'archivador-vinilo-torre-oficio.jpg', PAPEL),
  n('TENUTE-ARCHIVADOR-WJ-OFICIO-2P', 'archivador-wilson-jones-oficio-2-aros-2-pulgadas', 'Archivador Wilson Jones oficio 2 aros, 2 pulgadas, blanco',
    'Archivador de presentación Wilson Jones tamaño oficio, 2 aros, 2 pulgadas, color blanco, capacidad de 520 hojas, con doble bolsillo interior. Se vende por unidad.', 'WILSON JONES', 'UN', 5140, 3, 'archivador-wilson-jones-oficio-2.jpg', PAPEL),
  n('TENUTE-MACETERO-YESO-NINA', 'macetero-yeso-nina', 'Macetero de yeso con forma de niña',
    'Macetero de yeso sin pintar con forma de niña con corona de flores. Para pintar y decorar. Se vende por unidad.', null, 'UN', 1000, 5, 'macetero-yeso-nina.jpg', 'Varios'),
  n('TENUTE-MACETERO-YESO-FURGONETA', 'macetero-yeso-furgoneta', 'Macetero de yeso con forma de furgoneta',
    'Macetero de yeso sin pintar con forma de furgoneta. Para pintar y decorar. Se vende por unidad.', null, 'UN', 1500, 6, 'macetero-yeso-furgoneta.jpg', 'Varios'),
  n('TENUTE-BLOCK-LICEO60-TORRE', 'block-dibujo-torre-liceo-60', 'Block de dibujo Torre Liceo 60, 20 hojas',
    'Block de dibujo Torre Liceo 60, 20 hojas, 21,1 x 26,5 cm. Para dibujo y trabajos escolares. Se vende por unidad.', 'TORRE', 'UN', 890, 8, 'block-liceo-60-torre.jpg', PAPEL),
  n('TENUTE-ESPIRAL-10MM-NEGRO-X100', 'espirales-encuadernacion-10-mm-negro-100', 'Espirales para encuadernar 10 mm negro, bolsa de 100',
    'Espirales plásticos negros de 10 mm para encuadernación. Se vende por bolsa de 100 espirales.', null, 'PACK', 4150, 4, 'espiral-10mm-negro-100.jpg'),
  n('TENUTE-ESPIRAL-26MM-BLANCO-X25', 'espirales-encuadernacion-gbc-26-mm-blanco-25', 'Espirales para encuadernar GBC 26 mm blanco, bolsa de 25',
    'Espirales plásticos blancos GBC de 26 mm para encuadernación. Se vende por bolsa de 25 espirales.', 'GBC', 'PACK', 6990, 4, 'espiral-26mm-blanco-25.jpg'),
  n('TENUTE-ESPIRAL-32MM-NEGRO-X25', 'espirales-encuadernacion-gbc-32-mm-negro-25', 'Espirales para encuadernar GBC 32 mm negro, bolsa de 25',
    'Espirales plásticos negros GBC de 32 mm para encuadernación. Se vende por bolsa de 25 espirales.', 'GBC', 'PACK', 5690, 4, 'espiral-32mm-negro-25.jpg'),
  n('TENUTE-APRETADOR-JM-25MM-X12', 'apretador-doble-clip-jm-import-25-mm-caja-12', 'Apretador doble clip JM Import 25 mm, caja de 12',
    'Apretador doble clip negro JM Import de 25 mm. Para sujetar hojas sin perforarlas. Se vende por caja de 12 unidades.', 'JM IMPORT', 'CAJA', 790, 4, 'apretador-jm-25mm.jpg'),
  n('TENUTE-DOBLE-CLIP-FULTONS-32MM-X12', 'doble-clip-fultons-32-mm-caja-12', 'Doble clip Fultons 32 mm, caja de 12',
    'Doble clip negro Fultons de 32 mm (1 1/4 pulgada). Para sujetar hojas sin perforarlas. Se vende por caja de 12 unidades.', 'FULTONS', 'CAJA', 700, 4, 'doble-clip-fultons-32mm.jpg'),
  n('TENUTE-APRETADOR-JM-41MM-X12', 'apretador-doble-clip-jm-import-41-mm-caja-12', 'Apretador doble clip JM Import 41 mm, caja de 12',
    'Apretador doble clip negro JM Import de 41 mm. Para sujetar documentos gruesos sin perforarlos. Se vende por caja de 12 unidades.', 'JM IMPORT', 'CAJA', 2720, 5, 'apretador-jm-41mm.jpg'),
  n('TOR11720', 'clips-torre-33-mm-1-kilo', 'Clips Torre 33 mm punta redonda, caja de 1 kilo',
    'Clips metálicos Torre de 33 mm, punta redonda. Para sujetar hojas sin perforarlas. Se vende por caja de 1 kilo.', 'TORRE', 'CAJA', 5440, 4, 'clips-torre-33mm-1kg.jpg'),
  n('TENUTE-NOTAS-OFFILINE', 'notas-adhesivas-offiline-75x127', 'Notas adhesivas amarillas Offiline 75 x 127 mm',
    'Block de notas adhesivas amarillas Offiline de 75 x 127 mm. Para dejar recordatorios y marcar páginas. Se vende por block.', 'OFFILINE', 'UN', 1000, 6, 'notas-offiline-75x127.jpg', PAPEL),
];

export async function publicar(supabase, log = console.log, existentes = EXISTENTES, nuevos = NUEVOS) {
  const r = { cambiados: 0, creados: 0, yaEstaban: 0, distintos: 0, errores: 0 };
  const falla = (codigo, motivo) => {
    r.errores++;
    log(`[conteo] ${codigo}: ${motivo}`);
  };

  for (const { sku, antes: [precioAntes, stockAntes], price, stock, foto, ...textos } of existentes) {
    const { data, error } = await supabase
      .from('products').select('id, name, brand, price, compare_price, stock, stock_ocoa, stock_local21, image_url').eq('sku', sku);
    if (error || data.length !== 1) { falla(sku, error?.message || `${data.length} filas`); continue; }
    const [p] = data;
    if (Number(p.price) === price && Number(p.stock) === stock) { r.yaEstaban++; continue; }
    if (Number(p.price) !== precioAntes || Number(p.stock) !== stockAntes) {
      r.distintos++;
      log(`[conteo] ${sku}: en vivo ${p.price} y ${p.stock}, esperado ${precioAntes} y ${stockAntes}; no se toca`);
      continue;
    }
    const cambio = { ...textos, stock, stock_ocoa: 0, stock_local21: stock };
    if (foto) cambio.image_url = FOTOS + foto;
    if (price !== precioAntes) Object.assign(cambio, { price, compare_price: null });
    const { data: hecho, error: err } = await supabase
      .from('products').update(cambio).eq('id', p.id).eq('price', p.price).eq('stock', p.stock).select('price, stock');
    if (err || hecho.length !== 1) { falla(sku, err?.message || 'sin cambio'); continue; }
    r.cambiados++;
    log(`[conteo] ${sku}: ${price} y ${stock} | antes: ${p.price} (${p.compare_price}) y ${p.stock} (Ocoa ${p.stock_ocoa}, Local 21 ${p.stock_local21}) | ${p.name} | ${p.brand} | ${p.image_url}`);
  }

  const { data: cats, error: errCat } = await supabase.from('categories').select('id, name');
  if (errCat) log(`[conteo] categorías: ${errCat.message}`);
  const idCategoria = new Map((cats || []).map((c) => [c.name, c.id]));

  for (const { foto, categoria, ...producto } of nuevos) {
    const lecturas = [];
    for (const campo of ['sku', 'slug']) {
      lecturas.push(await supabase.from('products').select('id').eq(campo, producto[campo]).limit(1));
    }
    const mala = lecturas.find((l) => l.error);
    if (mala) { falla(producto.sku, mala.error.message); continue; }
    if (lecturas.some((l) => l.data.length > 0)) { r.yaEstaban++; log(`[conteo] ${producto.sku}: ya existe`); continue; }
    const fila = {
      ...producto, category_id: idCategoria.get(categoria) ?? null,
      stock_ocoa: 0, stock_local21: producto.stock, image_url: FOTOS + foto, active: true,
    };
    const { data, error } = await supabase.from('products').insert(fila).select('price, stock');
    if (error) { falla(producto.sku, error.message); continue; }
    r.creados++;
    log(`[conteo] ${producto.sku} creado: ${data[0].price} y ${data[0].stock}`);
  }

  log(`[conteo] cambiados ${r.cambiados}, creados ${r.creados}, ya estaban ${r.yaEstaban}, distintos ${r.distintos}, errores ${r.errores}, total ${existentes.length + nuevos.length}`);
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') return console.log('[conteo] omitido: no es producción');
  if (Date.now() > Date.parse(VENCE)) return console.log('[conteo] omitido: carga vencida');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return console.log('[conteo] omitido: falta configuración de la base');
  const { createClient } = await import('@supabase/supabase-js');
  await publicar(createClient(url, key, { auth: { persistSession: false } }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => console.log(`[conteo] no se aplicó: ${e.message}`));
}
