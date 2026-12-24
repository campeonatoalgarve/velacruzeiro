/* Service worker da app (igual nos dois repositórios: velaligeira e velacruzeiro).
   Serve para a página se poder instalar como app e abrir sem internet.
   - A página (index.html) vem sempre da rede; sem rede (ou ao fim de 5 s), abre a cópia guardada.
   - app.js?v=... e cruzeiros.js?v=...: guardados por versão. Uma versão nova só substitui a cópia quando está toda descarregada.
   - Nunca toca nos pedidos ao servidor (Apps Script e Cloudflare): dados, sessões e gravações vão sempre direto à rede.
   Para desligar tudo: publicar um sw.js só com
   self.addEventListener('install',()=>self.skipWaiting()); self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister())); */
const BASE = new URL('./', self.location).href;               // cada app só mexe na sua cópia (a origem é a mesma nas duas)
const CACHE = 'arvs-app:' + new URL(BASE).pathname, INDEX = BASE + 'index.html';
const FIXOS = ['app-movel.js', 'app-192.png', 'diagrama.html'];
const FORA = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;   // letras e bibliotecas dos PDF

/* Guarda a página com os ficheiros da versão que ela pede; só depois apaga os da versão anterior. */
async function guardarPagina(resp) {
  const txt = await resp.clone().text(), v = (txt.match(/VERSAO = '([\w.-]+)'/) || [])[1];
  if (!v) return;                                              // não é a nossa página (ex.: portal de uma rede Wi-Fi)
  const c = await caches.open(CACHE), js = ['app.js'].concat(txt.includes("'cruzeiros.js?v='") ? ['cruzeiros.js'] : []).map(f => BASE + f + '?v=' + v);
  for (const u of js) if (!(await c.match(u))) { const r = await fetch(u); if (!r.ok) throw new Error(u); await c.put(u, r); }
  await c.put(INDEX, resp);
  for (const k of await c.keys()) if (/\/(app|cruzeiros)\.js\?v=/.test(k.url) && !js.includes(k.url)) await c.delete(k);
}
self.addEventListener('install', ev => ev.waitUntil((async () => {
  const r = await fetch(INDEX, { cache: 'no-cache' }); if (!r.ok) throw new Error('index');
  await guardarPagina(r);
  const c = await caches.open(CACHE); await Promise.all(FIXOS.map(f => c.add(BASE + f).catch(() => {})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()));

async function pagina(ev) {
  const rede = fetch(ev.request.url.split('#')[0], { cache: 'no-cache', credentials: 'same-origin' });
  ev.waitUntil(rede.then(r => r.ok ? guardarPagina(r.clone()) : 0).catch(() => {}));
  const copia = () => caches.open(CACHE).then(c => c.match(INDEX));
  try {
    const r = await Promise.race([rede, new Promise(ok => setTimeout(ok, 5000, null))]);
    if (r && r.ok) return r;
    return (await copia()) || r || await rede;
  } catch (e) { const c = await copia(); if (c) return c; throw e; }
}
/* chave !== pedido: diagrama.html?v=... guarda-se sem a versão, para haver sempre uma só cópia */
async function redePrimeiro(req, chave) {
  const c = await caches.open(CACHE);
  try { const r = await fetch(req); if (r.status === 200) c.put(chave, r.clone()).catch(() => {}); return r; }
  catch (e) { const g = await c.match(chave); if (g) return g; throw e; }
}
async function copiaPrimeiro(req, externo) {
  const c = await caches.open(CACHE), g = await c.match(req.url); if (g) return g;
  const r = externo ? await fetch(req.url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(req)) : await fetch(req);
  if (r.status === 200 && externo) c.put(req.url, r.clone()).catch(() => {});
  return r;
}
self.addEventListener('fetch', ev => {
  const q = ev.request, u = q.url; if (q.method !== 'GET' || q.headers.has('range')) return;
  if (q.mode === 'navigate' && (u.split(/[?#]/)[0] === BASE || u.split(/[?#]/)[0] === INDEX)) { ev.respondWith(pagina(ev)); return; }
  if (FORA.test(u)) { ev.respondWith(copiaPrimeiro(q, true)); return; }
  if (!u.startsWith(BASE) || q.cache === 'no-store') return;
  if (/\/(app|cruzeiros)\.js\?v=/.test(u)) { ev.respondWith(copiaPrimeiro(q, false)); return; }
  ev.respondWith(redePrimeiro(q, u.split(/[?#]/)[0]));
});
