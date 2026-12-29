/* Antes de abrir la app busca datos más nuevos que los que vienen con el sitio (datos.js).
   Si no llegan a tiempo o no sirven, quedan los últimos buenos, con su fecha a la vista. */
(async()=>{
const K='casero-datos-v1',nuevo=d=>{if(d?.v===DATOS.v&&new Date(d.revision)>=new Date(DATOS.revision))DATOS=d};
try{nuevo(JSON.parse(localStorage.getItem(K)))}catch{}
const c=new AbortController(),t=setTimeout(()=>c.abort(),2500);
try{const r=await fetch('/api/casero',{signal:c.signal});if(r.ok){const d=await r.json();nuevo(d);if(DATOS===d)try{localStorage.setItem(K,JSON.stringify(d))}catch{}}}catch{}
clearTimeout(t);
const s=document.createElement('script');s.src='/casero/app.js';document.body.append(s)})();
