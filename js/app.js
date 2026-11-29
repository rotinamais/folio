import { db, ls } from './db.js';
import { openReader } from './reader.js';
import { showStudies } from './course.js';
import { showHome } from './home.js';
import { initAuth, puxarNuvem, syncLivro, removerLivroNuvem, pararTempo } from './cloud.js';

export const app = document.getElementById('app');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Preferências de leitura (valem para o app todo) ----------
export const FONTS = {
  Literata: "'Literata',Georgia,serif",
  Merriweather: "'Merriweather',Georgia,serif",
  Lora: "'Lora',Georgia,serif",
  Atkinson: "'Atkinson Hyperlegible',system-ui,sans-serif",
};
export const prefs = Object.assign({ theme: 'claro', font: 'Literata', size: 19, lh: 1.6 }, ls.get('prefs', {}));
export function applyPrefs() {
  document.body.dataset.theme = prefs.theme;
  const r = document.documentElement.style;
  r.setProperty('--font', FONTS[prefs.font]);
  r.setProperty('--fs', prefs.size + 'px');
  r.setProperty('--lh', prefs.lh);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--card').trim() || '#fff';
  ls.set('prefs', prefs);
}
applyPrefs();

// ---------- Navegação ----------
const tabs = document.querySelectorAll('#tabbar button');
tabs.forEach(b => b.onclick = () => go(b.dataset.tab));
export function go(tab, soMarcar) {
  tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.body.classList.remove('reading');
  pararTempo();
  window.scrollTo(0, 0);
  if (soMarcar) return;
  if (tab === 'estudos') showStudies(); else if (tab === 'biblioteca') showLibrary(); else showHome();
}

// ---------- Biblioteca ----------
const picker = document.getElementById('filepick');
const metas = () => ls.get('books', []);
export const getMetas = metas;

export function showLibrary() {
  const list = metas().sort((a, b) => (b.opened || b.added) - (a.opened || a.added));
  app.innerHTML = `<section class="page">
    <h1>Biblioteca</h1>
    <p class="sub">PDF ou EPUB. Os arquivos ficam só neste aparelho.</p>
    <button class="btn" id="add">+ Adicionar arquivo</button>
    ${list.length ? `<div class="books">${list.map(b => `
      <button class="book" data-id="${b.id}">
        <span class="del" data-del="${b.id}" title="Remover">×</span>
        <span class="cover">${esc(b.title)}</span>
        <span class="meta">${b.type.toUpperCase()} · ${Math.round((b.pct || 0) * 100)}%</span>
        <span class="bar"><i style="width:${(b.pct || 0) * 100}%"></i></span>
      </button>`).join('')}</div>`
    : `<p class="empty">Nenhum livro ainda.<br>Toque em <b>Adicionar arquivo</b> para começar.<br><br>Dica: PDF escaneado? Abra antes no Google Drive como Google Docs (faz o OCR) ou converta no Calibre para EPUB.</p>`}
  </section>`;
  app.querySelector('#add').onclick = () => picker.click();
  app.querySelectorAll('.book').forEach(el => el.onclick = e => {
    const del = e.target.dataset.del;
    if (del) { e.stopPropagation(); return removeBook(del); }
    openReader(el.dataset.id);
  });
}

picker.onchange = async () => {
  for (const f of picker.files) {
    const type = /\.epub$/i.test(f.name) || f.type.includes('epub') ? 'epub' : 'pdf';
    const id = 'b' + Date.now() + Math.random().toString(36).slice(2, 6);
    await db.put('books', { id, blob: f });
    const m = metas();
    m.push({ id, type, title: f.name.replace(/\.(pdf|epub)$/i, '').replace(/[_-]+/g, ' '), added: Date.now(), pct: 0, mode: 'leitura' });
    ls.set('books', m);
  }
  picker.value = '';
  showLibrary();
};

export function updateMeta(id, patch) {
  const m = metas(), b = m.find(x => x.id === id);
  if (b) {
    Object.assign(b, patch);
    if ((b.pct || 0) >= 0.98 && !b.concluido) b.concluido = new Date().toISOString();
    ls.set('books', m);
    if ('pct' in patch) syncLivro(b);
  }
  return b;
}
export const getMeta = id => metas().find(x => x.id === id);

async function removeBook(id) {
  const b = getMeta(id);
  if (!b || !confirm(`Remover "${b.title}" deste aparelho?`)) return;
  await db.del('books', id); await db.del('texts', id); removerLivroNuvem(id);
  ls.set('books', metas().filter(x => x.id !== id));
  showLibrary();
}

// ---------- Início ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
if (navigator.storage?.persist) navigator.storage.persist();
initAuth().then(() => { puxarNuvem(metas()); go('inicio'); });
