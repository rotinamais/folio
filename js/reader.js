import { db, ls } from './db.js';
import { app, esc, prefs, FONTS, getMeta, updateMeta, go, pushBack, voltar, painelAjustes, ligarAjustes, barraNav } from './app.js';
import { iniciarTempo } from './cloud.js';
import { baixarLivro } from './backup.js';
import { masc, aviso, sorteio, CAPITULO } from './mascote.js';

const PDFJS = new URL('../vendor/pdfjs/', import.meta.url).href;
let pdfjsLib;
async function loadPdfJs() {
  if (!pdfjsLib) {
    pdfjsLib = await import(PDFJS + 'pdf.min.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  }
  return pdfjsLib;
}

const CORES = { amarelo: '#FFD84D', rosa: '#FF8FA0', verde: '#7FD99A', azul: '#8DB8FF' };
let cur = null; // estado do leitor aberto

export async function openReader(id) {
  const meta = getMeta(id);
  let rec = await db.get('books', id);
  if (meta && !rec) {
    aviso('', 'Baixando do backup…', 'O arquivo deste livro não está no aparelho. Buscando na nuvem/Drive.', 8000);
    const blob = await baixarLivro(meta).catch(() => null);
    if (blob) { rec = { id, blob }; await db.put('books', rec); document.querySelector('.toastm')?.remove(); }
  }
  if (!meta || !rec) return aviso('', 'Arquivo não encontrado', 'Este livro não está no aparelho nem no backup. Adicione o PDF/EPUB de novo pelo +.', 7000);
  updateMeta(id, { opened: Date.now() });
  document.body.classList.add('reading');
  iniciarTempo('leitura');
  cur = { id, meta, blob: rec.blob, mode: meta.type === 'epub' ? 'epub' : (meta.mode || 'leitura') };
  const marcos = meta.marcos || {};
  [25, 50, 75, 100].forEach(m => { if ((meta.pct || 0) * 100 >= m - 2) marcos[m] = 1; }); // não repete marcos já passados
  updateMeta(id, { marcos });
  pushBack(closeReader);
  renderShell();
  await startMode();
  if (!meta.boasVindas) { updateMeta(id, { boasVindas: 1 }); setTimeout(() => cur?.id === id && aviso('folix-acenando', 'Boa leitura!', 'Toque nas laterais para virar a página e no centro para o menu. Eu apareço nos marcos do livro.'), 900); }
  cur.pausa = setTimeout(() => cur && aviso(sorteio(['folix-cafe', 'folix-meditando', 'folix-bocejando']), 'Que tal uma pausa?', 'Você está lendo há 30 minutos. Descanse os olhos um pouquinho.', 6000), 30 * 60000);
}

const MARCOS = {
  25: ['folix-joinha', 'Um quarto do livro!', 'Você já leu 25%. Continue nesse ritmo.'],
  50: ['folix-bandeira', 'Metade do caminho!', 'Você chegou a 50% do livro.'],
  75: ['folix-chama', 'Reta final!', 'Já são 75%. Falta pouco.'],
  100: ['folix-trofeu', 'Livro concluído! 🎉', 'Parabéns! Mais um livro para a sua estante.'],
};
function checarMarcos(pct) {
  const m = getMeta(cur.id)?.marcos || {};
  const novos = [25, 50, 75, 100].filter(k => !m[k] && pct * 100 >= (k === 100 ? 98 : k));
  if (!novos.length) return;
  novos.forEach(k => m[k] = 1); updateMeta(cur.id, { marcos: m });
  if (!cur.saltou) aviso(...MARCOS[novos[novos.length - 1]]); // pulos não contam como marco lido
}

// ---------- Marcações (marca-texto + observações), guardadas por livro ----------
const chaveMk = () => 'marcas:' + cur.id;
const lerMarcas = () => ls.get(chaveMk(), []);
const gravarMarcas = m => ls.set(chaveMk(), m);
export const apagarMarcasDoLivro = id => { try { localStorage.removeItem('folio:marcas:' + id); } catch {} };

function renderShell() {
  const isPdf = cur.meta.type === 'pdf';
  app.innerHTML = `<div class="reader" id="rd">
    <div id="content"></div>
    <div class="tapzones" id="taps"><div data-a="prev"></div><div class="mid"></div><div data-a="next"></div></div>
    ${barraNav('Página')}
    <div class="selbar" id="selbar" hidden>
      ${Object.keys(CORES).map(c => `<button class="cor" data-cor="${c}" style="background:${CORES[c]}" aria-label="Marcar ${c}"></button>`).join('')}
      <button class="selnota" id="selnota">📝 Nota</button>
    </div>
    <div class="indice" id="indice" hidden>
      <div class="ih"><div class="tabs"><button data-t="ix">Índice</button><button data-t="bm">Marcadores</button><button data-t="mk">Marcações</button></div><button class="ic" id="fx" aria-label="Fechar">✕</button></div>
      <div id="ixlist"></div>
    </div>
    <div class="indice notaed" id="notaed" hidden></div>
    <div class="chrome top">
      <button class="ic" id="close" aria-label="Voltar">←</button>
      <span class="t">${esc(cur.meta.title)}</span>
      ${isPdf ? `<button class="ic" id="mode" title="Alternar modo">${cur.mode === 'leitura' ? '📄' : '📝'}</button>` : ''}
    </div>
    <div class="fita" id="fita" hidden></div>
    <button class="voltachip" id="volta" hidden></button>
    ${painelAjustes()}
  </div>`;
  const rd = document.getElementById('rd');
  document.getElementById('nx').insertAdjacentHTML('afterend', `<button id="bmk" aria-label="Marcar esta página">${ICONE_FITA}</button>`);
  document.getElementById('bmk').onclick = alternarMarcador;
  document.getElementById('volta').onclick = voltarParaTrava;
  document.getElementById('close').onclick = voltar;
  document.getElementById('bk').onclick = voltar;
  document.getElementById('pv').onclick = () => { rd.classList.remove('ui'); navegar(-1); };
  document.getElementById('nx').onclick = () => { rd.classList.remove('ui'); navegar(1); };
  document.getElementById('aa').onclick = () => rd.classList.toggle('ui');
  document.getElementById('foot').onclick = document.getElementById('ix').onclick = () => abrirIndice('ix');
  document.getElementById('fx').onclick = () => document.getElementById('indice').hidden = true;
  document.querySelectorAll('#indice .tabs button').forEach(b => b.onclick = () => abrirIndice(b.dataset.t));
  document.querySelectorAll('#selbar .cor').forEach(b => b.onclick = () => criarMarca(b.dataset.cor));
  document.getElementById('selnota').onclick = () => criarMarca('amarelo', true);
  const mb = document.getElementById('mode');
  if (mb) mb.onclick = async () => {
    cur.mode = cur.mode === 'leitura' ? 'original' : 'leitura';
    updateMeta(cur.id, { mode: cur.mode });
    mb.textContent = cur.mode === 'leitura' ? '📄' : '📝';
    await startMode();
  };
  document.getElementById('taps').onclick = e => {
    const a = e.target.dataset.a; if (!a) return;
    rd.classList.remove('ui'); navegar(a === 'next' ? 1 : -1);
  };
  // deslizar para virar (ignora quando está selecionando texto)
  let sx = null, st = 0;
  rd.addEventListener('touchstart', e => { sx = e.touches[0].clientX; st = Date.now(); }, { passive: true });
  rd.addEventListener('touchend', e => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Date.now() - st > 450 || temSelecao() || e.target.closest('.indice, .chrome, .navbar, .selbar')) return;
    if (Math.abs(dx) > 50 && cur.mode !== 'original') navegar(dx < 0 ? 1 : -1);
  }, { passive: true });
  ligarAjustes(changed);
}

const temSelecao = () => { const s = getSelection(); return s && !s.isCollapsed && s.toString().trim().length > 0; };
function alternarUI() { if (!temSelecao()) document.getElementById('rd')?.classList.toggle('ui'); }
function mostrarSelbar(v) { const b = document.getElementById('selbar'); if (b) b.hidden = !v; }

let deb;
function changed() { clearTimeout(deb); deb = setTimeout(() => cur.relayout?.(), 120); }

window.addEventListener('keydown', e => {
  if (!cur || e.target.closest?.('textarea')) return;
  if (e.key === 'ArrowRight') navegar(1);
  if (e.key === 'ArrowLeft') navegar(-1);
});
window.addEventListener('resize', () => { clearTimeout(deb); deb = setTimeout(() => cur?.relayout?.(), 200); });

function closeReader() { clearTimeout(cur?.pausa); cur?.destroy?.(); cur = null; go('biblioteca'); }

function setFoot(text, pct) {
  const f = document.getElementById('foot'); if (f) f.textContent = text || '•••';
  if (pct != null) { const a = document.getElementById('pv'), b = document.getElementById('nx'); if (a) a.disabled = pct <= 0.0001; if (b) b.disabled = pct >= 0.9999; }
  if (pct != null) { updateMeta(cur.id, { pct }); checarMarcos(pct); }
  mostrarSelbar(false);
  clearTimeout(cur._fita); cur._fita = setTimeout(atualizarFita, 60);
}

// ---------- Marcadores de página e trava da última lida ----------
const ICONE_FITA = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 3h12v18l-6-4.5L6 21z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const chaveBm = () => 'marcadores:' + cur.id;
const lerBm = () => ls.get(chaveBm(), []);
const gravarBm = b => ls.set(chaveBm(), b);
export const apagarMarcadoresDoLivro = id => { try { localStorage.removeItem('folio:marcadores:' + id); } catch {} };

// virar página normalmente = continuar lendo; atualiza a trava
async function navegar(dir) {
  await (dir > 0 ? cur.next?.() : cur.prev?.());
  if (!cur) return;
  if (cur.saltou) { if (++cur.passos < 3) return; cur.saltou = false; document.getElementById('volta').hidden = true; }
  setTimeout(salvarTrava, 80);
}
function salvarTrava() { if (cur?.pos && !cur.saltou) { const p = cur.pos(); if (p) updateMeta(cur.id, { trava: p }); } }
// pular (índice, marcador, marcação) não mexe na trava; aparece o botão para voltar
async function saltar(fn) {
  if (!cur.saltou) {
    salvarTrava(); cur.saltou = true;
    const t = getMeta(cur.id)?.trava;
    const v = document.getElementById('volta');
    v.textContent = `↩ Voltar para onde parei${t?.pct != null ? ` (${Math.round(t.pct * 100)}%)` : ''}`;
    v.hidden = false;
  }
  cur.passos = 0;
  await fn();
}
async function voltarParaTrava() {
  const t = getMeta(cur.id)?.trava;
  cur.saltou = false; document.getElementById('volta').hidden = true;
  if (t) await irPosicao(t);
}
async function irPosicao(p) { if (!(await cur.irAncora?.(p.ancora))) cur.seek?.(p.pct || 0); }

function atualizarFita() {
  if (!document.getElementById('fita')) return;
  if (!cur?.naPagina) { document.getElementById('fita').hidden = true; return; }
  const tem = lerBm().some(b => cur.naPagina(b.ancora));
  document.getElementById('fita').hidden = !tem;
  document.getElementById('bmk')?.classList.toggle('on', tem);
}
function alternarMarcador() {
  if (!cur.pos) return;
  const bs = lerBm(), aqui = bs.filter(b => cur.naPagina?.(b.ancora));
  if (aqui.length) { gravarBm(bs.filter(b => !aqui.includes(b))); aviso('folix-marca-texto', 'Marcador removido', 'Esta página não está mais marcada.', 2200); }
  else {
    const p = cur.pos();
    gravarBm([...bs, { id: 'b' + Date.now().toString(36), ...p, data: new Date().toISOString() }]);
    aviso('folix-joinha', 'Página marcada 🔖', 'Encontre seus marcadores no ☰.', 2200);
  }
  atualizarFita();
}

async function startMode() {
  cur.destroy?.();
  Object.assign(cur, { next: null, prev: null, seek: null, relayout: null, destroy: null, marcador: null, sumario: null, irSumario: null });
  const original = cur.mode === 'original';
  document.getElementById('taps').style.display = original ? 'none' : 'flex';
  ['fontrow', 'sizerow', 'lhrow', 'mgrow'].forEach(r => document.getElementById(r).style.display = original ? 'none' : 'flex');
  const content = document.getElementById('content');
  content.innerHTML = '<div class="loading" id="ld">Abrindo…</div>';
  try {
    if (cur.mode === 'epub') await epubMode(content);
    else if (original) await originalMode(content);
    else await reflowMode(content);
  } catch (err) {
    console.error(err);
    content.innerHTML = `<div class="loading">Não consegui abrir este arquivo.<br><small>${esc(err.message)}</small></div>`;
  }
}

// ---------- Índice e lista de marcações ----------
async function abrirIndice(aba) {
  const box = document.getElementById('indice'), lista = document.getElementById('ixlist');
  document.getElementById('rd').classList.remove('ui');
  document.querySelectorAll('#indice .tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === aba));
  box.hidden = false;
  if (aba === 'bm') {
    const bs = lerBm().sort((a, b) => (a.pct || 0) - (b.pct || 0));
    lista.innerHTML = bs.length ? `<ul class="mklist">${bs.map(b => `<li><button data-id="${b.id}"><i style="background:var(--accent)"></i>
      <span><b>${Math.round((b.pct || 0) * 100)}% do livro</b><q>${esc(b.rotulo || '')}</q></span></button></li>`).join('')}</ul>`
      : '<p class="sub">Nenhum marcador ainda.<br>Toque na fitinha 🔖 da barra para marcar a página em que você está.</p>';
    lista.querySelectorAll('button[data-id]').forEach(b => b.onclick = () => {
      box.hidden = true; const bm = lerBm().find(x => x.id === b.dataset.id); if (bm) saltar(() => irPosicao(bm));
    });
    return;
  }
  if (aba === 'mk') {
    const ms = lerMarcas().sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
    lista.innerHTML = ms.length ? `<ul class="mklist">${ms.map(m => `<li><button data-id="${m.id}"><i style="background:${CORES[m.cor]}"></i>
      <span><q>${esc(m.texto)}</q>${m.nota ? `<em>📝 ${esc(m.nota)}</em>` : ''}</span></button></li>`).join('')}</ul>`
      : `<p class="sub">Nenhuma marcação ainda.<br>Pressione e arraste sobre o texto para selecionar e escolha uma cor ou 📝 Nota.${cur.mode === 'original' ? '<br>As marcações funcionam no modo Leitura (📝 no topo).' : ''}</p>`;
    lista.querySelectorAll('button[data-id]').forEach(b => b.onclick = async () => {
      box.hidden = true;
      const m = lerMarcas().find(x => x.id === b.dataset.id);
      if (!cur.marcador && cur.meta.type === 'pdf') { cur.mode = 'leitura'; updateMeta(cur.id, { mode: 'leitura' }); const mb = document.getElementById('mode'); if (mb) mb.textContent = '📄'; await startMode(); }
      saltar(() => cur.marcador?.ir(m));
    });
    return;
  }
  lista.innerHTML = '<p class="sub">Carregando…</p>';
  const itens = (await cur.sumario?.()) || [];
  lista.innerHTML = itens.length ? `<ol class="sumario">${itens.map((it, i) => `<li class="n${it.nivel}"><button data-i="${i}">${esc(it.titulo)}</button></li>`).join('')}</ol>`
    : '<p class="sub">Este livro não tem sumário nem títulos identificados.</p>';
  lista.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => { box.hidden = true; saltar(() => cur.irSumario?.(itens[+b.dataset.i])); });
}

// ---------- Criar e editar marcações ----------
async function criarMarca(cor, comNota) {
  const sel = (await cur.marcador?.selecao()) || cur._sel;
  cur._sel = null;
  mostrarSelbar(false);
  if (!sel) return;
  const m = { id: 'm' + Date.now().toString(36), ancora: sel.ancora, ordem: sel.ordem, texto: sel.texto, cor, nota: '', data: new Date().toISOString() };
  gravarMarcas([...lerMarcas(), m]);
  cur.marcador.aplicar(m);
  cur.marcador.limpar();
  if (comNota) abrirNota(m.id);
}

function abrirNota(id) {
  const m = lerMarcas().find(x => x.id === id); if (!m) return;
  const ed = document.getElementById('notaed');
  ed.innerHTML = `<div class="ih"><b>Marcação</b><button class="ic" id="nfx" aria-label="Fechar">✕</button></div>
    <blockquote>${esc(m.texto)}</blockquote>
    <div class="cores">${Object.keys(CORES).map(c => `<button class="cor ${c === m.cor ? 'on' : ''}" data-cor="${c}" style="background:${CORES[c]}"></button>`).join('')}</div>
    <textarea id="ntx" rows="4" placeholder="Escreva sua observação…">${esc(m.nota)}</textarea>
    <div class="acoes"><button class="btn ghost" id="ndel">Excluir</button><button class="btn" id="nsv">Salvar</button></div>`;
  ed.hidden = false;
  let cor = m.cor;
  ed.querySelectorAll('.cor').forEach(b => b.onclick = () => { cor = b.dataset.cor; ed.querySelectorAll('.cor').forEach(x => x.classList.toggle('on', x === b)); });
  document.getElementById('nfx').onclick = () => ed.hidden = true;
  document.getElementById('nsv').onclick = () => {
    const ms = lerMarcas(), x = ms.find(k => k.id === id); if (!x) return;
    if (x.cor !== cor) { cur.marcador?.remover(x); x.cor = cor; cur.marcador?.aplicar(x); }
    x.nota = document.getElementById('ntx').value.trim(); gravarMarcas(ms); ed.hidden = true;
  };
  document.getElementById('ndel').onclick = () => {
    if (!confirm('Excluir esta marcação?')) return;
    cur.marcador?.remover(m); gravarMarcas(lerMarcas().filter(k => k.id !== id)); ed.hidden = true;
  };
}

// ================= PDF: modo Leitura (texto reorganizado) =================
async function getPdf() {
  const lib = await loadPdfJs();
  if (!cur.pdf) cur.pdf = await lib.getDocument({ data: await cur.blob.arrayBuffer() }).promise;
  return cur.pdf;
}

// Sumário do próprio PDF (marcadores), com o número da página
async function sumarioPdf(pdf) {
  if (cur.outline) return cur.outline;
  const ol = await pdf.getOutline().catch(() => null), out = [];
  const walk = async (items, nivel) => {
    for (const it of items || []) {
      let pg = null;
      try { let d = it.dest; if (typeof d === 'string') d = await pdf.getDestination(d); if (d?.[0]) pg = (await pdf.getPageIndex(d[0])) + 1; } catch {}
      out.push({ titulo: it.title, nivel, pg });
      if (nivel < 3) await walk(it.items, nivel + 1);
    }
  };
  await walk(ol, 1);
  return (cur.outline = out);
}

async function extractText(pdf, onProg) {
  const out = [];
  let para = null, capitular = null; // parágrafo aberto (pode continuar na próxima página)
  const flush = () => { if (para) { out.push(`<p>${esc(para)}</p>`); para = null; } };
  let totalChars = 0;
  for (let n = 1; n <= pdf.numPages; n++) {
    onProg(n, pdf.numPages);
    const page = await pdf.getPage(n);
    const tc = await page.getTextContent();
    const lines = []; let line = null;
    for (const it of tc.items) {
      if (!('str' in it)) continue;
      const y = it.transform[5], h = Math.abs(it.transform[3]) || it.height || 10;
      if (!line || Math.abs(y - line.y) > h * 0.5) { line = { y, h, t: '' }; lines.push(line); }
      if (it.str) { line.t += it.str; line.h = Math.max(line.h, h); }
      if (it.hasEOL) line = null;
    }
    const L = lines.map(l => ({ ...l, t: l.t.replace(/\s+/g, ' ').trim() }))
      .filter(l => l.t && !/^\d{1,4}$/.test(l.t)); // remove números de página
    out.push(`<a class="pm" data-p="${n}"></a>`); // marca de página (para o índice)
    if (!L.length) continue;
    totalChars += L.reduce((s, l) => s + l.t.length, 0);
    const hs = L.map(l => l.h).sort((a, b) => a - b), medH = hs[Math.floor(hs.length / 2)];
    const gaps = []; for (let i = 1; i < L.length; i++) { const g = L[i - 1].y - L[i].y; if (g > 0) gaps.push(g); }
    gaps.sort((a, b) => a - b);
    const gap = gaps[Math.floor(gaps.length / 2)] || medH * 1.3;
    const lens = L.map(l => l.t.length).sort((a, b) => a - b), maxLen = lens[Math.floor(lens.length * 0.9)] || 60;
    L.forEach((l, i) => {
      const prev = L[i - 1];
      // letra capitular (primeira letra grande do parágrafo): junta ao texto seguinte
      if (/^\p{L}{1,2}$/u.test(l.t) && l.h > medH * 1.2) { flush(); capitular = l.t; return; }
      if (capitular) { flush(); para = capitular + l.t; capitular = null; return; }
      let nivel = l.t.length < 120 ? (l.h > medH * 1.6 ? 2 : l.h > medH * 1.2 ? 3 : 0) : 0;
      if (!nivel && l.t.length >= 4 && l.t.length < 70 && l.t === l.t.toLocaleUpperCase('pt-BR') && /\p{Lu}{3}/u.test(l.t) && !/^https?:/i.test(l.t)) nivel = 3;
      if (nivel) { flush(); out.push(`<h${nivel}>${esc(l.t)}</h${nivel}>`); return; }
      const bigGap = prev && (prev.y - l.y) > gap * 1.45;
      const prevShort = prev && prev.t.length < maxLen * 0.75 && /[.!?:;"”)]$/.test(prev.t);
      const startPage = i === 0 && para && /[.!?:"”]$/.test(para);
      if (!para || bigGap || prevShort || startPage) { flush(); para = l.t; }
      else if (/[a-zà-ú]-$/i.test(para)) para = para.slice(0, -1) + l.t;
      else para += ' ' + l.t;
    });
    page.cleanup();
  }
  flush();
  return { html: out.join(''), scanned: totalChars < pdf.numPages * 30 };
}

async function reflowMode(content) {
  const pdf = await getPdf();
  let cache = await db.get('texts', cur.id);
  if (!cache || cache.v !== 4) {
    const ld = document.getElementById('ld');
    ld.innerHTML = `${masc('folix-virando-pagina', 'carregando')}<p id="ldt">Preparando a leitura…</p>`;
    const ldt = document.getElementById('ldt');
    const r = await extractText(pdf, (n, t) => ldt.textContent = `Preparando a leitura… página ${n} de ${t}`);
    cache = { id: cur.id, v: 4, ...r };
    await db.put('texts', cache);
  }
  if (cache.scanned) {
    content.innerHTML = `<div class="loading">Este PDF parece escaneado (imagem), sem texto para reorganizar.<br><br>Use o modo Original (📄 no topo) ou faça o OCR antes no Google Drive.</div>`;
    return;
  }
  content.innerHTML = `<div class="flowwrap"><div class="flow" id="flow">${cache.html}</div></div>`;
  const flow = document.getElementById('flow');
  // o Fólix abre cada capítulo (títulos principais)
  const caps = flow.querySelectorAll('h2');
  if (false && caps.length && caps.length <= 80) caps.forEach((h, i) => h.insertAdjacentHTML('beforebegin', `<figure class="cap-masc">${masc(CAPITULO[i % CAPITULO.length])}</figure>`));
  const G = 48;
  let page = 0, pages = 1, W = 0;
  const layout = (keepPct) => {
    W = Math.floor(flow.parentElement.getBoundingClientRect().width);
    flow.style.width = W + 'px'; // largura inteira: evita o deslocamento acumulado entre páginas
    flow.style.columnWidth = W + 'px'; flow.style.columnGap = G + 'px';
    pages = Math.max(1, Math.round((flow.scrollWidth + G) / (W + G)));
    page = Math.min(pages - 1, Math.round(keepPct * (pages - 1)));
    show();
  };
  const show = () => {
    flow.scrollLeft = page * (W + G);
    const pct = pages > 1 ? page / (pages - 1) : 1;
    setFoot(`${page + 1}/${pages} · ${Math.round(pct * 100)}%`, pct);
  };
  const paginaDe = el => {
    const x = el.getBoundingClientRect().left - flow.getBoundingClientRect().left + flow.scrollLeft;
    return Math.max(0, Math.min(pages - 1, Math.floor((x + 4) / (W + G))));
  };
  const irPara = el => { if (el) { page = paginaDe(el); show(); } };
  cur.next = () => { if (page < pages - 1) { page++; show(); } };
  cur.prev = () => { if (page > 0) { page--; show(); } };
  cur.seek = p => { page = Math.round(p * (pages - 1)); show(); };
  // posição exata pelo texto (não muda com fonte, tamanho ou margem)
  let nos = null, inicios = null;
  const indexar = () => { nos = []; inicios = []; let pos = 0; const tw = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.nodeValue.length) continue; nos.push(n); inicios.push(pos); pos += n.nodeValue.length; } };
  const pagDe = (n, k = 0) => { const r = document.createRange(); r.setStart(n, k); r.setEnd(n, Math.min(k + 1, n.nodeValue.length)); const rc = r.getClientRects()[0] || r.getBoundingClientRect(); return Math.floor((rc.left - flow.getBoundingClientRect().left + flow.scrollLeft + 2) / (W + G)); };
  const noDoOffset = off => { if (!nos) indexar(); let lo = 0, hi = inicios.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (inicios[m] <= off) lo = m; else hi = m - 1; } return lo; };
  const pagDoOffset = off => { const i = noDoOffset(off); return nos[i] ? pagDe(nos[i], Math.min(Math.max(0, off - inicios[i]), nos[i].nodeValue.length - 1)) : 0; };
  const offDaPagina = () => {
    if (!nos) indexar(); if (!nos.length) return 0;
    let lo = 0, hi = nos.length - 1, ans = nos.length - 1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (pagDe(nos[m]) >= page) { ans = m; hi = m - 1; } else lo = m + 1; }
    return inicios[ans];
  };
  const trecho = off => { const i = noDoOffset(off); let t = (nos[i]?.nodeValue || '').slice(off - inicios[i]); for (let j = i + 1; t.length < 90 && j < nos.length; j++) t += ' ' + nos[j].nodeValue; return t.replace(/\s+/g, ' ').trim().slice(0, 90) + '…'; };
  cur.pos = () => { const off = offDaPagina(); return { ancora: { off }, pct: pages > 1 ? page / (pages - 1) : 0, rotulo: trecho(off) }; };
  cur.irAncora = a => { if (a?.off == null) return false; page = Math.max(0, Math.min(pages - 1, pagDoOffset(a.off))); show(); return true; };
  cur.naPagina = a => a?.off != null && pagDoOffset(a.off) === page;
  cur.relayout = () => { const off = offDaPagina(); layout(0); cur.irAncora({ off }); };

  // Índice: sumário do PDF; se não houver, os títulos encontrados no texto
  cur.sumario = async () => {
    const ol = (await sumarioPdf(pdf)).filter(x => x.pg);
    if (ol.length) return ol.map(x => ({ ...x, el: () => flow.querySelector(`a.pm[data-p="${x.pg}"]`) }));
    return [...flow.querySelectorAll('h2, h3')].slice(0, 400).map(h => ({ titulo: h.textContent, nivel: h.tagName === 'H2' ? 1 : 2, el: () => h }));
  };
  cur.irSumario = it => irPara(it.el());

  // Marca-texto: posição guardada como início/fim no texto do livro
  const offsetDe = (node, off) => { const r = document.createRange(); r.setStart(flow, 0); r.setEnd(node, off); return r.toString().length; };
  const envolver = m => {
    const { ini, fim } = m.ancora, tw = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT), alvos = [];
    let pos = 0, n;
    while ((n = tw.nextNode())) {
      const a = pos, b = pos + n.nodeValue.length; pos = b;
      if (b <= ini) continue; if (a >= fim) break;
      alvos.push([n, Math.max(0, ini - a), Math.min(n.nodeValue.length, fim - a)]);
    }
    for (const [node, s, e] of alvos) {
      let t = node; if (s > 0) t = t.splitText(s); if (e - s < t.nodeValue.length) t.splitText(e - s);
      const mk = document.createElement('mark'); mk.className = 'mk'; mk.dataset.id = m.id; mk.style.setProperty('--c', CORES[m.cor]);
      t.parentNode.insertBefore(mk, t); mk.appendChild(t);
    }
  };
  cur.marcador = {
    aplicar: m => { envolver(m); nos = null; },
    remover: m => { flow.querySelectorAll(`mark[data-id="${m.id}"]`).forEach(k => k.replaceWith(...k.childNodes)); flow.normalize(); nos = null; },
    ir: m => irPara(flow.querySelector(`mark[data-id="${m.id}"]`)),
    limpar: () => { getSelection().removeAllRanges(); show(); },
    selecao: () => {
      const s = getSelection(); if (!s || s.isCollapsed || !flow.contains(s.anchorNode)) return null;
      const r = s.getRangeAt(0), ini = offsetDe(r.startContainer, r.startOffset), fim = offsetDe(r.endContainer, r.endOffset);
      const texto = r.toString().replace(/\s+/g, ' ').trim();
      return fim > ini && texto ? { ancora: { ini, fim }, ordem: ini, texto: texto.slice(0, 400) } : null;
    },
  };
  lerMarcas().forEach(m => { try { envolver(m); } catch {} });

  // mantém a página alinhada (seleção de texto ou gestos podem rolar a coluna)
  flow.addEventListener('scroll', () => { if (!temSelecao() && Math.abs(flow.scrollLeft - page * (W + G)) > 1) flow.scrollLeft = page * (W + G); });
  flow.addEventListener('click', e => {
    const mk = e.target.closest('mark.mk');
    if (mk && !temSelecao()) return abrirNota(mk.dataset.id);
    alternarUI();
  });
  const onSel = () => {
    const sel = cur?.marcador?.selecao();
    if (sel) { cur._sel = sel; clearTimeout(cur._st); mostrarSelbar(true); }
    else { clearTimeout(cur._st); cur._st = setTimeout(() => { mostrarSelbar(false); const f = document.getElementById('flow'); if (f && cur.relayout) f.dispatchEvent(new Event('scroll')); }, 400); }
  };
  document.addEventListener('selectionchange', onSel);
  cur.destroy = () => document.removeEventListener('selectionchange', onSel);
  await document.fonts.ready;
  layout(cur.meta.pct || 0);
  if (cur.meta.trava?.ancora?.off != null) cur.irAncora(cur.meta.trava.ancora);
}

// ================= PDF: modo Original (página como está) =================
async function originalMode(content) {
  const pdf = await getPdf();
  const first = await pdf.getPage(1);
  const vp1 = first.getViewport({ scale: 1 });
  content.innerHTML = `<div class="orig" id="orig"></div>`;
  const box = document.getElementById('orig');
  box.onclick = () => alternarUI();
  const ratio = vp1.height / vp1.width;
  for (let n = 1; n <= pdf.numPages; n++) {
    const c = document.createElement('canvas');
    c.dataset.n = n; c.style.aspectRatio = `1 / ${ratio}`;
    box.appendChild(c);
  }
  const render = async c => {
    if (c.dataset.done) return; c.dataset.done = 1;
    const pg = await pdf.getPage(+c.dataset.n);
    const w = Math.min(box.clientWidth, 900) * Math.min(devicePixelRatio || 1, 2.5);
    const vp = pg.getViewport({ scale: w / pg.getViewport({ scale: 1 }).width });
    c.width = vp.width; c.height = vp.height; c.style.aspectRatio = '';
    await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  };
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && render(e.target)), { root: box, rootMargin: '150% 0px' });
  box.querySelectorAll('canvas').forEach(c => io.observe(c));
  const onScroll = () => {
    const max = box.scrollHeight - box.clientHeight;
    const pct = max > 0 ? box.scrollTop / max : 0;
    setFoot(`pág. ${Math.min(pdf.numPages, Math.floor(pct * pdf.numPages) + 1)}/${pdf.numPages}`, pct);
  };
  box.addEventListener('scroll', () => { clearTimeout(box._t); box._t = setTimeout(onScroll, 150); });
  cur.seek = p => box.scrollTop = p * (box.scrollHeight - box.clientHeight);
  cur.next = () => box.scrollBy({ top: box.clientHeight * 0.9, behavior: 'smooth' });
  cur.prev = () => box.scrollBy({ top: -box.clientHeight * 0.9, behavior: 'smooth' });
  cur.sumario = async () => (await sumarioPdf(pdf)).filter(x => x.pg);
  cur.irSumario = it => { const c = box.querySelector(`canvas[data-n="${it.pg}"]`); if (c) box.scrollTop = c.offsetTop - 10; };
  cur.destroy = () => io.disconnect();
  const pagAtual = () => { const y = box.scrollTop + 40; let n = 1; box.querySelectorAll('canvas').forEach(c => { if (c.offsetTop <= y) n = +c.dataset.n; }); return n; };
  cur.pos = () => { const n = pagAtual(); return { ancora: { pg: n }, pct: (n - 1) / Math.max(1, pdf.numPages - 1), rotulo: `Página ${n} do PDF` }; };
  cur.irAncora = a => { if (!a?.pg) return false; const c = box.querySelector(`canvas[data-n="${a.pg}"]`); if (c) box.scrollTop = c.offsetTop - 10; return !!c; };
  cur.naPagina = a => a?.pg === pagAtual();
  box.addEventListener('scroll', () => { clearTimeout(box._tv); box._tv = setTimeout(() => { if (!cur.saltou) salvarTrava(); }, 800); });
  requestAnimationFrame(() => { if (!(cur.meta.trava?.ancora?.pg && cur.irAncora(cur.meta.trava.ancora))) cur.seek(cur.meta.pct || 0); onScroll(); });
}

// ================= EPUB =================
async function epubMode(content) {
  content.innerHTML = `<div class="epubbox" id="ep"></div>`;
  const book = ePub(await cur.blob.arrayBuffer());
  const rendition = book.renderTo('ep', { width: '100%', height: '100%', spread: 'none', flow: 'paginated' });
  const fontsCss = new URL('../vendor/fontes/fontes.css', import.meta.url).href;
  rendition.hooks.content.register(c => c.addStylesheet(fontsCss));
  const theme = () => {
    const cs = getComputedStyle(document.body);
    rendition.themes.override('color', cs.getPropertyValue('--fg').trim(), true);
    rendition.themes.override('background', cs.getPropertyValue('--bg').trim(), true);
    rendition.themes.override('font-family', FONTS[prefs.font], true);
    rendition.themes.override('line-height', String(prefs.lh), true);
    rendition.themes.fontSize(prefs.size + 'px');
  };
  theme();
  await rendition.display(cur.meta.trava?.ancora?.cfi || cur.meta.cfi || undefined);
  let ready = false;
  book.ready.then(() => book.locations.generate(1600)).then(() => { ready = true; });
  rendition.on('relocated', loc => {
    const cfi = loc.start.cfi; updateMeta(cur.id, { cfi });
    const pct = ready ? book.locations.percentageFromCfi(cfi) : null;
    setFoot(pct != null ? `${Math.round(pct * 100)}%` : '', pct);
  });
  // toque no centro abre/fecha o menu (as laterais viram a página)
  rendition.on('click', () => { if (!cur.selEpub) alternarUI(); });
  cur.next = () => rendition.next();
  cur.prev = () => rendition.prev();
  cur.seek = p => ready && rendition.display(book.locations.cfiFromPercentage(p));
  cur.relayout = theme;
  cur.sumario = async () => {
    const nav = await book.loaded.navigation, out = [];
    const walk = (items, nivel) => (items || []).forEach(t => { out.push({ titulo: (t.label || '').trim(), nivel, href: t.href }); if (nivel < 3) walk(t.subitems, nivel + 1); });
    walk(nav.toc, 1); return out;
  };
  cur.irSumario = it => rendition.display(it.href);
  const CFI = new ePub.CFI();
  cur.pos = () => { const l = rendition.currentLocation(); const cfi = l?.start?.cfi; if (!cfi) return null; return { ancora: { cfi }, pct: ready ? book.locations.percentageFromCfi(cfi) : (cur.meta.pct || 0), rotulo: (l.start.href || '').split('/').pop() }; };
  cur.irAncora = async a => { if (!a?.cfi) return false; await rendition.display(a.cfi); return true; };
  cur.naPagina = a => { const l = rendition.currentLocation(); if (!a?.cfi || !l?.start) return false; try { return CFI.compare(a.cfi, l.start.cfi) >= 0 && CFI.compare(a.cfi, l.end.cfi) <= 0; } catch { return false; } };
  // marca-texto no EPUB (posição guardada como CFI)
  rendition.on('selected', (cfi, contents) => { cur.selEpub = { cfi, contents }; mostrarSelbar(true); });
  const aplicar = m => rendition.annotations.highlight(m.ancora, { id: m.id }, () => abrirNota(m.id), 'mk', { fill: CORES[m.cor], 'fill-opacity': '0.4', 'mix-blend-mode': 'multiply' });
  cur.marcador = {
    aplicar,
    remover: m => rendition.annotations.remove(m.ancora, 'highlight'),
    ir: m => rendition.display(m.ancora),
    limpar: () => { try { cur.selEpub?.contents.window.getSelection().removeAllRanges(); } catch {} cur.selEpub = null; },
    selecao: async () => {
      if (!cur.selEpub) return null;
      const r = await book.getRange(cur.selEpub.cfi).catch(() => null);
      const texto = (r?.toString() || '').replace(/\s+/g, ' ').trim();
      return texto ? { ancora: cur.selEpub.cfi, ordem: ready ? book.locations.percentageFromCfi(cur.selEpub.cfi) : Date.now(), texto: texto.slice(0, 400) } : null;
    },
  };
  lerMarcas().forEach(m => { try { aplicar(m); } catch {} });
  cur.destroy = () => book.destroy();
}
