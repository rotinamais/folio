import { db, ls } from './db.js';
import { openReader, apagarMarcasDoLivro, apagarMarcadoresDoLivro } from './reader.js';
import { showStudies } from './course.js';
import { showHome } from './home.js';
import { masc, aviso } from './mascote.js';
import { preencherCapas, capaProvisoria, tituloLimpo, apagarCapa } from './capas.js';
import { showConta } from './conta.js';
import { verificarAtualizacao, nativo } from './nativo.js';
import { puxarBackupNuvem, subirLivros, apagarLivroNuvem } from './backup.js';
import { initAuth, puxarNuvem, syncLivro, removerLivroNuvem, pararTempo, chaveTitulo } from './cloud.js';

export const app = document.getElementById('app');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Preferências de leitura (valem para o app todo) ----------
export const FONTS = {
  Literata: "'Literata',Georgia,serif",
  Merriweather: "'Merriweather',Georgia,serif",
  Lora: "'Lora',Georgia,serif",
  Atkinson: "'Atkinson Hyperlegible',system-ui,sans-serif",
  Nunito: "'Nunito',system-ui,sans-serif",
  Comic: "'Comic Sans MS','Comic Neue',cursive",
};
export const FONT_NOMES = { Literata: 'Literata', Merriweather: 'Merriweather', Lora: 'Lora', Atkinson: 'Atkinson', Nunito: 'Nunito', Comic: 'Comic' };
const MARGENS = { estreita: 12, media: 22, larga: 40 };
export const prefs = Object.assign({ theme: 'escuro', font: 'Literata', size: 19, lh: 1.6, margem: 'media' }, ls.get('prefs', {}));
if (!FONTS[prefs.font]) prefs.font = 'Literata';
if (!ls.get('paletaV2')) { prefs.theme = 'escuro'; ls.set('paletaV2', 1); } // nova paleta: começa no escuro (dá para trocar no 🌙/☀️)
export function applyPrefs() {
  document.body.dataset.theme = prefs.theme;
  const r = document.documentElement.style;
  r.setProperty('--font', FONTS[prefs.font]);
  r.setProperty('--fs', prefs.size + 'px');
  r.setProperty('--lh', prefs.lh);
  r.setProperty('--mg', (MARGENS[prefs.margem] || 22) + 'px');
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--card').trim() || '#fff';
  ls.set('prefs', prefs);
}
applyPrefs();

// ---------- Navegação ----------
// Botão "voltar" do celular: volta uma tela dentro do app em vez de fechá-lo.
const pilha = []; let pulando = false, guarda = false, aba = 'inicio';
export function pushBack(fn, substituir) {
  if (substituir && pilha.length) { pilha[pilha.length - 1] = fn; return; }
  pilha.push(fn); history.pushState({ folio: pilha.length }, '');
}
export const voltar = () => history.back();
addEventListener('popstate', () => {
  if (pulando) { pulando = false; return; }
  const fn = pilha.pop();
  if (fn) return fn();
  guarda = false;
  if (aba !== 'inicio') go('inicio');
});
function limparPilha() {
  if (!pilha.length) return;
  const n = pilha.length; pilha.length = 0; pulando = true; history.go(-n);
}

const tabs = document.querySelectorAll('#tabbar button');
tabs.forEach(b => b.onclick = () => { b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); limparPilha(); go(b.dataset.tab); });
export function go(tab, soMarcar) {
  aba = tab;
  if (tab !== 'inicio' && !guarda) { guarda = true; history.pushState({ folio: 0 }, ''); }
  document.querySelector('.toastm')?.remove(); document.getElementById('livrop')?.remove();
  tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.body.classList.remove('reading');
  pararTempo();
  window.scrollTo(0, 0);
  if (soMarcar) return;
  if (tab === 'estudos') showStudies(); else if (tab === 'biblioteca') showLibrary(); else showHome();
}

// ---------- Peças comuns ao leitor e às aulas ----------
export function painelAjustes(extra = '') {
  const seg = (id, itens, atual) => `<div class="seg" id="${id}">${itens.map(([v, t, st]) => `<button data-v="${v}" class="${String(atual) === String(v) ? 'on' : ''}"${st ? ` style="${st}"` : ''}>${t}</button>`).join('')}</div>`;
  return `<div class="chrome bot">
    <div class="row ajh"><b>Ajustes de leitura</b><button class="link" id="ok">Concluído</button></div>
    <div class="row"><label>Tema</label>${seg('theme', [['claro', 'Claro'], ['sepia', 'Sépia'], ['escuro', 'Escuro']], prefs.theme)}</div>
    <div class="row fontes" id="fontrow"><label>Fonte</label>${seg('font', Object.keys(FONTS).map(f => [f, FONT_NOMES[f], `font-family:${FONTS[f]}`]), prefs.font)}</div>
    <div class="row" id="sizerow"><label>Tamanho</label><span style="font-size:13px">A</span><input type="range" id="size" min="14" max="30" step="1" value="${prefs.size}"><span style="font-size:22px">A</span></div>
    <div class="row" id="lhrow"><label>Linhas</label>${seg('lh', [[1.4, 'Justo'], [1.6, 'Normal'], [1.85, 'Amplo']], prefs.lh)}</div>
    <div class="row" id="mgrow"><label>Margens</label>${seg('mg', [['estreita', 'Estreita'], ['media', 'Média'], ['larga', 'Larga']], prefs.margem)}</div>
    ${extra}
  </div>`;
}
export function ligarAjustes(aoMudar) {
  const seg = (id, key, cast = v => v) => document.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => {
    prefs[key] = cast(b.dataset.v);
    document.querySelectorAll(`#${id} button`).forEach(x => x.classList.toggle('on', x === b));
    applyPrefs(); aoMudar?.();
  });
  seg('theme', 'theme'); seg('font', 'font'); seg('lh', 'lh', Number); seg('mg', 'margem');
  document.getElementById('ok').onclick = () => document.getElementById('rd')?.classList.remove('ui');
  document.getElementById('size').oninput = e => { prefs.size = +e.target.value; applyPrefs(); aoMudar?.(); };
}
export const barraNav = (rotulo = 'Página') => `<div class="navbar" id="navbar">
    <div class="pnav">
      <button id="bk" aria-label="Voltar">←</button>
      <button id="pv" aria-label="${rotulo} anterior">‹</button>
      <button id="foot" class="pc"></button>
      <button id="nx" aria-label="Próxima ${rotulo.toLowerCase()}">›</button>
      <button id="ix" aria-label="Índice">☰</button>
      <button id="aa" aria-label="Ajustes de leitura">Aa</button>
    </div>
  </div>`;
export const linhaPosicao = `<div class="row" id="posrow"><label>Posição</label><input type="range" class="scrub" id="scrub" min="0" max="1000" value="0" aria-label="Ir para a posição"></div>`;

// ---------- Biblioteca ----------
const picker = document.getElementById('filepick');
const metas = () => ls.get('books', []);
export const getMetas = metas;

function estadoLivro(p) {
  if (p >= 0.98) return 'Lido! ✓';
  if (p >= 0.75) return 'Quase lá!';
  if (p >= 0.25) return 'Em andamento';
  if (p > 0.005) return 'Começando…';
  return 'Novo na estante';
}
function haQuanto(t) {
  if (!t) return '';
  const d = Math.floor((Date.now() - t) / 864e5);
  return d <= 0 ? 'lido hoje' : d === 1 ? 'lido ontem' : `lido há ${d} dias`;
}
export function showLibrary() {
  const list = metas().sort((a, b) => (b.opened || b.added) - (a.opened || a.added));
  const modo = ls.get('bibModo', 'grade');
  const item = (b, i) => {
    const p = b.pct || 0, t = tituloLimpo(b.title);
    return `<div class="livro ${p >= 0.98 ? 'lido' : ''}" data-id="${b.id}" style="--i:${i}">
      <div class="capa3d"><div class="capa" data-capa="${b.id}" style="background-image:${capaProvisoria(t)}"><span class="capa-tit">${esc(t)}</span></div>
        <button class="del" data-del="${b.id}" aria-label="Remover ${esc(t)}">✕</button>${p >= 0.98 ? '<span class="selo">Lido!</span>' : ''}</div>
      <div class="info">
        <b class="tit">${esc(t)}</b>
        <span class="estado">${estadoLivro(p)}${modo === 'lista' && b.opened ? ` · ${haQuanto(b.opened)}` : ''}</span>
        <span class="lprog"><span class="bar"><i style="--w:${p * 100}%"></i></span><span class="pc">${Math.round(p * 100)}%</span></span>
      </div>
    </div>`;
  };
  app.innerHTML = `<section class="page biblioteca">
    <div class="bib-topo"><div><h1>Biblioteca</h1><p class="sub mao">${list.length ? `${list.length} livro(s) na sua estante` : 'Sua estante está esperando'}</p></div>
      <div class="bib-acoes">
        <div class="seg-mini"><button data-m="grade" class="${modo === 'grade' ? 'on' : ''}" aria-label="Grade">▦</button><button data-m="lista" class="${modo === 'lista' ? 'on' : ''}" aria-label="Lista">☰</button></div>
        <button class="btn redondo" id="add" aria-label="Adicionar livro">+</button>
      </div></div>
    ${list.length ? `<div class="estante ${modo}">${list.map(item).join('')}</div>`
    : `<p class="empty">${masc('folix-placa', 'vazio')}Nenhum livro ainda.<br>Toque em <b>+</b> para adicionar um PDF ou EPUB.<br><br>Dica: PDF escaneado? Abra antes no Google Drive como Google Docs (faz o OCR) ou converta no Calibre para EPUB.</p>`}
  </section>`;
  app.querySelector('#add').onclick = () => picker.click();
  app.querySelectorAll('.seg-mini button').forEach(b => b.onclick = () => { ls.set('bibModo', b.dataset.m); showLibrary(); });
  app.querySelectorAll('.livro').forEach(el => el.onclick = e => {
    const del = e.target.closest('[data-del]')?.dataset.del;
    if (del) { e.stopPropagation(); return removeBook(del); }
    el.classList.add('abrindo');
    setTimeout(() => openReader(el.dataset.id), 220);
  });
  preencherCapas(app, list);
  list.forEach(async b => { if (!(await db.get('books', b.id))) app.querySelector(`.livro[data-id="${b.id}"] .capa3d`)?.insertAdjacentHTML('beforeend', '<span class="nuvemsel" title="Arquivo no backup">☁️</span>'); });
}

picker.onchange = async () => {
  const repetidos = [];
  for (const f of picker.files) {
    const titulo = f.name.replace(/\.(pdf|epub)$/i, '').replace(/[_-]+/g, ' ');
    if (metas().some(b => chaveTitulo(b.title) === chaveTitulo(titulo))) { repetidos.push(titulo); continue; }
    const type = /\.epub$/i.test(f.name) || f.type.includes('epub') ? 'epub' : 'pdf';
    const id = 'b' + Date.now() + Math.random().toString(36).slice(2, 6);
    await db.put('books', { id, blob: f });
    const m = metas();
    m.push({ id, type, title: f.name.replace(/\.(pdf|epub)$/i, '').replace(/[_-]+/g, ' '), added: Date.now(), pct: 0, mode: 'leitura' });
    ls.set('books', m);
  }
  picker.value = '';
  subirLivros();
  showLibrary();
  if (repetidos.length) aviso('folix-curioso', 'Esse já está na estante', `${repetidos.join(', ')} já estava na biblioteca, então não adicionei de novo.`);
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
  if (!b || !confirm(`Remover "${tituloLimpo(b.title)}" deste aparelho?`)) return;
  await db.del('books', id); await db.del('texts', id); removerLivroNuvem(id); apagarLivroNuvem(b); apagarMarcasDoLivro(id); apagarCapa(id); apagarMarcadoresDoLivro(id);
  ls.set('books', metas().filter(x => x.id !== id));
  showLibrary();
}

// ---------- Início ----------
if ('serviceWorker' in navigator) {
  if (nativo) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {}); // no app nativo os arquivos já estão no APK
  else navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
}
if (navigator.storage?.persist) navigator.storage.persist();
initAuth().then(async () => {
  puxarNuvem(metas());
  if (ls.get('pendDrive')) { go('inicio', true); pushBack(() => go('inicio')); return showConta(); }
  go('inicio');
  const n = await puxarBackupNuvem().catch(() => 0);
  if (n) { aviso('', 'Backup restaurado', `${n} item(ns) trazido(s) da nuvem.`); if (aba === 'inicio' && !pilha.length) go('inicio'); }
  subirLivros();
  verificarAtualizacao(aviso);
});
