/* Fait marcher l'application sans réseau. La page s'ouvre tout de suite depuis le téléphone et se renouvelle derrière ;
   les séances viennent du réseau d'abord, sinon de la dernière copie. */
const CACHE = 'theatres-1';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'seances.json', 'manifest.webmanifest', 'icone-192.png'])).then(() => self.skipWaiting())));
// le domaine github.io est commun à plusieurs projets : on ne touche qu'à nos propres copies
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(t => Promise.all(t.filter(k => k.startsWith('theatres-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const cle = e.request.mode === 'navigate' ? './' : u.pathname;
  const reseau = caches.open(CACHE).then(async c => { const r = await fetch(cle, { cache: 'no-cache' }); if (r.ok) await c.put(cle, r.clone()); return r; });
  e.waitUntil(reseau.catch(() => {}));
  const copie = () => caches.open(CACHE).then(c => c.match(cle));
  if (u.pathname.endsWith('/seances.json')) {
    const lent = new Promise(ok => setTimeout(ok, 4000));
    e.respondWith(Promise.race([reseau.then(r => r.ok ? r : null, () => null), lent]).then(async r => r || await copie() || reseau));
  } else e.respondWith(copie().then(r => r || reseau));
});
