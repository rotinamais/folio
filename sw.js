// Fólio offline: mostra a versão salva na hora e atualiza em segundo plano.
// Nunca guarda respostas do Supabase (dados e login sempre da rede).
const CACHE = 'folio-v24';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/reader.js', 'js/course.js', 'js/home.js', 'js/cloud.js', 'js/md.js', 'js/mascote.js', 'js/capas.js', 'js/cursos.js', 'js/criar.js', 'js/marcas-aula.js', 'js/nativo.js', 'js/backup.js', 'js/conta.js', 'js/livro.js', 'config.js', 'livro.html', 'css/livro.css',
  'vendor/supabase.js', 'vendor/jszip.min.js', 'vendor/epub.min.js', 'vendor/fontes/fontes.css', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs', 'vendor/mermaid/mermaid.esm.min.mjs', 'vendor/paged.polyfill.min.js', 'manifest.webmanifest', 'img/hero.webp', 'img/hero-escuro.webp', 'img/padrao-claro.webp', 'img/padrao-escuro.webp',
  'courses/index.json', 'courses/nbr5410/curso.json', 'courses/nbr5410/aula-01.md', 'courses/nbr5410/aula-02.md', 'courses/python/curso.json', 'courses/python/aula-01.md'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('folio-') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.endsWith('supabase.co') || u.hostname.endsWith('googleapis.com') || u.pathname.includes('/livros/') || u.search.includes('code=')) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: u.origin === location.origin });
    const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
