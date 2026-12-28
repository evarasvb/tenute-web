/* Datos que cambian con las noticias, en JSON puro: solo texto, **negrita** y enlaces https. Las reglas están en src/lib/casero.ts del sitio de Tenute. */
var DATOS={
"v":1,
"revision":"2026-12-27T10:15:00-03:00",
"revision_texto":"27 de diciembre de 2026, 10:15",
"aviso":"Se pueden vender de nuevo las lechugas regadas con el Mapocho, salvo las de un predio de María Pinto.",
"viene":"El Ministerio de Salud espera una contramuestra del predio con restricción para decidir qué sigue ahí. Salud y Agricultura seguirán tomando muestras durante varios meses. También dijo el Gobierno que revisará el riego si hay otro derrame.",
"inicio":"El 26 de diciembre el Gobierno levantó la prohibición de vender lechugas regadas con el Mapocho, salvo en un predio de María Pinto. El origen y el agua de riego son lo que más ayuda a decidir, y eso lo sabe quien te vende.",
"lechuga":[
"El 25 de diciembre se informó de 36 productores que debían eliminar 18 hectáreas de lechugas. Según T13, esa orden quedó suspendida, salvo en el predio de la muestra con cobre.",
"c36",
"t13"
],
"cambio_intro":"En tres días se pasó de “no hay restricciones” a prohibir un tipo de lechuga, y dos días después se levantó la prohibición, salvo en un predio. Por eso importa la fecha de cada dato.",
"fuentes":{
"lev":["Ministro de Minería, en ADN","26 dic, 10:02","https://www.adnradio.cl/2026/12/26/tras-apertura-de-bocatomas-gobierno-levanta-restriccion-a-la-venta-de-lechugas-regadas-con-aguas-del-rio-mapocho/"],
"ms":["Ministerio de Salud","26 dic","https://www.minsal.cl/ministerio-de-salud-restringe-venta-de-lechugas-solo-del-predio-donde-se-detecto-muestra-contaminada/"],
"cnn":["Ministra de Salud, en CNN Chile","26 dic","https://www.cnnchile.com/pais/crisis-ambiental-por-los-bronces-gobierno-levanta-prohibicion-de-venta-de-lechugas-con-excepcion-de-un-predio-de-maria-pinto/"],
"t13":["T13","26 dic","https://www.t13.cl/noticia/nacional/ministro-agricultura-responde-cuestionamientos-por-orden-eliminar-lechugas-tras-26-12-2026"],
"dup3":["Duplos","27 dic","https://duplos.cl/actualidad/lechugas-mapocho-maria-pinto-predio-restriccion-venta-productos-autorizados/298696/2026/12/27/"],
"gob":["Gobierno de Chile, Reporte Mapocho","26 dic","https://www.gob.cl/reportemapocho/"],
"min":["Ministerio de Salud","24 dic","https://www.minsal.cl/minsal-prohibe-venta-de-lechugas-regadas-con-agua-del-rio-mapocho-como-medida-preventiva-y-autoriza-la-apertura-de-la-bocatoma-mallarauco/"],
"m21":["Ministerio de Salud, en 24 Horas","21 dic","https://www.24horas.cl/actualidad/nacional/rio-mapocho-minsal-aclara-que-alimentos-pueden-consumir"],
"abre":["Ministra de Salud, en BioBioChile","25 dic, 21:00","https://www.biobiochile.cl/noticias/nacional/region-metropolitana/2026/12/25/mas-y-responsabilidad-de-anglo-american-vamos-a-exigirle-reparacion-hasta-las-ultimas-consecuencias.shtml"],
"pozo":["Subsecretario de Agricultura, en Cooperativa","25 dic","https://www.cooperativa.cl/noticias/pais/medioambiente/contaminacion/gobierno-monitorea-eliminacion-de-lechugas-de-36-productores-que-regaron/2026-12-25/103951.html"],
"ach":["Minuta de Achipia, en Meganoticias","24 dic","https://www.meganoticias.cl/nacional/539450-es-seguro-consumir-hortalizas-derrames-los-bronces-achipia-megainvestiga-24-12-2026.html"],
"campos":["Ministro de Agricultura, en La Tercera","22 dic","https://www.latercera.com/pulso/noticia/los-bronces-ministro-campos-confirma-que-cultivos-si-fueron-regados-con-agua-contaminada-pero-no-a-niveles-perjudiciales-para-la-salud/"],
"col":["Colegio Médico, en La Tercera","23 dic","https://www.latercera.com/nacional/noticia/colmed-sugiere-preferir-verduras-congeladas-ante-falta-de-datos-concluyentes-por-agua-contaminada-en-el-rio-mapocho/"],
"hoja":["Roberto Campusano, IP Santo Tomás, en 24 Horas","23 dic","https://www.24horas.cl/actualidad/nacional/contaminacion-rio-mapocho-agricultura-agronomia-lechugas"],
"alb":["Francisco Albornoz, Agronomía UC, en 24 Horas","23 dic","https://www.24horas.cl/actualidad/nacional/contaminacion-rio-mapocho-agricultura-agronomia-lechugas"],
"inta":["Igor Pacheco, INTA U. de Chile, en Meganoticias","21 dic","https://www.meganoticias.cl/nacional/539197-es-seguro-comer-frutas-verduras-contaminacion-rio-mapocho-alzas-precios-21-12-2026.html"],
"vega":["La Vega Central, en Meganoticias","21 dic","https://www.meganoticias.cl/nacional/539197-es-seguro-comer-frutas-verduras-contaminacion-rio-mapocho-alzas-precios-21-12-2026.html"],
"indap":["Ministerio de Agricultura, en El Desconcierto","24 dic","https://eldesconcierto.cl/actualidad/que-ensalada-comprar-navidad-minsal-pide-frenar-venta-lechugas-del-mapocho-cobre-la-norma-n5465233"],
"coll":["Colliers y GPS Property, en Emol","22 dic","https://www.emol.com/noticias/Economia/2026/12/22/1220739/danos-cultivos-descarga-rio-mapocho.html"],
"mall":["Portal Agro Chile","25 dic","https://www.portalagrochile.cl/2026/12/25/bocatoma-canal-mallarauco-reabre-lechugas/"],
"usach":["Cristina Villamar, Usach, en Meteored","21 dic","https://www.meteored.cl/noticias/actualidad/derrame-de-los-bronces-por-que-urge-analizar-las-frutas-y-verduras-regadas-con-agua-del-mapocho.html"],
"suelo":["Humberto Aponte, U. de O’Higgins, en BioBioChile","23 dic","https://www.biobiochile.cl/noticias/nacional/region-metropolitana/2026/12/23/mapocho-en-crisis-y-riegos-advierten-que-metales-pesados-pueden-permanecer-decadas-en-suelo-agricola.shtml"],
"dup":["Duplos","25 dic","https://duplos.cl/actualidad/ministra-salud-lechugas-mapocho-que-dijo-22-diciembre-venta-restriccion-24-diciembre/297631/2026/12/25/"],
"cron":["Portal Agro Chile","24 dic","https://www.portalagrochile.cl/2026/12/24/cronologia-emergencia-agricola-mapocho/"],
"tvn":["24 Horas","25 dic","https://www.24horas.cl/tendencias/redes-sociales/contaminacion-rio-mapocho-alimentos-"],
"seremi":["Seremi de Salud RM, en TVN","21 dic","https://www.tvn.cl/noticias/se-pueden-comer-frutas-y-verduras-tras-la-contaminacion-del-mapocho"],
"c36":["Subsecretario de Agricultura, en El Dínamo","25 dic","https://www.eldinamo.cl/pais/2026/12/25/contaminacion-del-mapocho-gobierno-identifica-a-36-agricultores-que-deberan-eliminar-lechugas/"]
},
"dicho":{
"lech":["En una de 12 muestras tomadas el 11 de diciembre, una lechuga tenía cobre sobre lo esperado. Era de un predio de María Pinto, el único que sigue sin poder vender. No hay certeza de que el cobre venga del río: también podría ser del suelo.","min","cnn"],
"hoja":["Las hojas y hierbas (lechuga, acelga, espinaca, kale, cilantro y perejil) son las de mayor preocupación.","hoja"],
"inta":["Las más sensibles serían lechuga, acelga, espinaca, papas, betarragas y zanahorias, con un riesgo “moderado o bajo” aún sin confirmar.","inta"],
"indap":["432 pequeños agricultores riegan con el Mapocho 142 hectáreas de hortalizas, entre ellas repollos, zanahorias, alcachofas y lechugas.","indap"],
"coll":["Lechugas, acelgas, apio, tomates, choclos, porotos verdes y papas están entre los cultivos de la zona que riega el Mapocho.","coll"],
"vegal":["A Santiago llegan lechugas de fuera: las carola desde Arica y Coquimbo, y otras desde el sur.","vega"],
"vegac":["A Santiago llegan apio y repollo desde Arica y Coquimbo.","vega"],
"vegas":["A Santiago llegan zanahorias y choclos desde el sur.","vega"],
"cong":["El Colegio Médico sugirió comprarlas mientras no hubiera resultados claros. Lo dijo antes del anuncio sobre las lechugas.","col"]
},
"respuestas":{
"fuera":{"tono":"","titulo":"No depende del Mapocho","puntos":[],"parrafos":["El Reporte Mapocho dice que es seguro comer lechugas hidropónicas, regadas con pozo o con otras fuentes que no sean el Mapocho."],"fuentes":["gob"]},
"proh":{"tono":"d","titulo":"Se puede vender, salvo la de un predio","puntos":[["**El Ministerio de Salud** mantiene la restricción solo en el predio donde apareció la muestra con cobre, en María Pinto. En los demás la suspendió el 26 de diciembre.","ms","cnn"],["**La ministra de Salud** citó una estimación de Achipia: riesgo de efectos adversos menor al 1%, incluso comiendo mucho. Es un cálculo con modelos, no una prueba de cada lechuga.","ms","dup3"],["**El Reporte Mapocho** dice que es seguro comer las que no se riegan con el Mapocho. También dice que el riesgo de intoxicarse por comer lechugas con cobre elevado es muy bajo.","gob"],["**Falta saber** el resultado de la contramuestra. Tampoco se ha dicho qué predio es, así que si viene de María Pinto, pregunta por el productor.","dup3"]],"parrafos":["Con esto, la decisión es tuya."],"fuentes":[]},
"orig":{"tono":"n","titulo":"No se sabe con qué agua se regó","puntos":[],"parrafos":["El 24 de diciembre el Ministerio de Salud pidió no comprar lechugas sin origen certificado. El 26 dejó la restricción solo en un predio de María Pinto. No encontramos si ese consejo sigue."],"fuentes":["min","ms"]},
"reg":{"tono":"","titulo":"No es de la zona del Mapocho","puntos":[],"parrafos":["La emergencia es por el agua del río Mapocho, en la Región Metropolitana. No hay restricción para este producto."],"fuentes":["gob"]},
"pozo":{"tono":"","titulo":"No depende del Mapocho","puntos":[],"parrafos":["Según el Ministerio de Agricultura, las hortalizas regadas con agua de pozo no tienen problemas para el consumo."],"fuentes":["pozo"]},
"otra":{"tono":"","titulo":"No depende del Mapocho","puntos":[],"parrafos":["La duda es por el agua del Mapocho. No hay restricción para este producto."],"fuentes":["gob"]},
"antes":{"tono":"","titulo":"Es anterior al primer derrame","puntos":[],"parrafos":["El primer derrame fue el 25 de noviembre. Lo cosechado antes no alcanzó a regarse con esa agua."],"fuentes":["cron"]},
"abre":{"tono":"d","titulo":"Sin prohibición, pero faltan análisis","puntos":[["**El Gobierno** dice que las hortalizas a la venta son seguras.","gob"],["**Achipia** estima un riesgo “insignificante” por cadmio, pero con modelos: falta medirlo en las verduras.","ach"],["**El Colegio Médico** sugirió verduras congeladas mientras no haya datos claros.","col"]],"parrafos":["Con esto, la decisión es tuya."],"fuentes":[]}
},
"autoridades":[
["Las lechugas regadas con el Mapocho se pueden vender otra vez, salvo las del predio donde apareció la muestra con cobre.","ms"],
["El riesgo de efectos adversos por comer estas hortalizas es menor al 1%, según una estimación de Achipia.","ms"],
["Se pueden comer lechugas hidropónicas, regadas con pozo o con otras fuentes que no sean el Mapocho.","gob"],
["Las hortalizas que hoy están en los puntos de venta son seguras.","gob"],
["Achipia, la agencia de inocuidad de alimentos, califica el riesgo como “insignificante”. Aclara que es “una predicción bien fundada” y no una verificación.","ach"],
["El agua del río ya es segura para regar, y por eso se reabrieron todas las tomas de los canales.","abre"],
["No hay pacientes con síntomas de intoxicación por cobre.","min"]
],
"especialistas":[
["El Colegio Médico sugirió verduras congeladas: “No hay claridad y por lo tanto no hay seguridad”.","col"],
["Las hojas y hierbas son las de mayor preocupación.","hoja"],
["Las hojas, papas, betarragas y zanahorias serían las más sensibles, con un riesgo “moderado o bajo” aún sin confirmar.","inta"],
["Mirarla no basta: la apariencia de una planta no permite saber si está contaminada.","alb"],
["El cloro no elimina los metales, y lavar no saca lo que la planta absorbió.","usach"],
["Los metales pueden quedarse décadas en el suelo.","suelo"]
],
"falta":[
["Cuánto cobre tenía la lechuga.","dup"],
["Qué predio de María Pinto sigue con restricción y quién es el productor.","dup3"],
["Qué dirá la contramuestra de ese predio.","ms"],
["Si ese cobre vino del río o ya estaba en el suelo.","min"],
["Qué puestos o marcas venden verduras regadas con el Mapocho. No hay una lista pública.","tvn"],
["Qué otras verduras había en las 12 muestras. No lo encontramos publicado.",""]
],
"dos":[
["El Gobierno dice que las tomas se cerraron antes de que llegara el derrame del 19 de diciembre, así que los cultivos no se regaron con esa agua.","gob"],
["El ministro de Agricultura confirmó que antes, desde el 25 de noviembre, sí se regó con agua contaminada, y que no fue a niveles riesgosos para la salud.","campos"]
],
"zona":[
["El Monte",21],
["Talagante",18],
["Peñaflor",14],
["Maipú",10],
["Padre Hurtado",9],
["Pudahuel",8]
],
"cambio":[
["25 nov","Primer derrame ácido desde la mina Los Bronces hacia un afluente del Mapocho. Los canales siguen regando.","cron",0],
["11 dic","Salud toma 12 muestras de suelo y hortalizas.","min",0],
["19 dic","Tras una descarga mayor se cierran las 19 tomas de agua de riego y se decreta alerta sanitaria.","cron",0],
["21 dic","Salud: no hay restricciones para comprar alimentos ni motivo para evitar comunas.","m21",0],
["22 dic","Agricultura confirma que se regó con agua contaminada desde el 25 de noviembre y descarta riesgo para la salud.","campos",0],
["23 dic","El Colegio Médico pide los resultados y sugiere verduras congeladas.","col",0],
["24 dic","Llegan los resultados del día 11. Salud frena la venta de lechugas regadas con el Mapocho.","min",1],
["25 dic","Agricultura identifica a 36 productores que deben eliminar 18 hectáreas de lechugas.","c36",1],
["25 dic","A las 21:00 se anuncia la reapertura de todas las tomas de riego. La prohibición de las lechugas sigue.","abre",1],
["26 dic","El Gobierno levanta la prohibición de vender lechugas regadas con el Mapocho.","lev",1],
["26 dic","Salud aclara que la restricción sigue en un solo predio, donde apareció la muestra con cobre, y espera una contramuestra.","ms",1],
["26 dic","Queda suspendida la orden de eliminar lechugas, salvo en ese predio.","t13",0]
]
};
