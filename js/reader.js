import { db } from './db.js';
import { app, esc, prefs, applyPrefs, FONTS, getMeta, updateMeta, go } from './app.js';
import { iniciarTempo } from './cloud.js';

const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/';
let pdfjsLib;
async function loadPdfJs() {
  if (!pdfjsLib) {
    pdfjsLib = await import(PDFJS + 'pdf.min.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  }
  return pdfjsLib;
}

let cur = null; // estado do leitor aberto

export async function openReader(id) {
  const meta = getMeta(id);
  const rec = await db.get('books', id);
  if (!meta || !rec) return alert('Arquivo não encontrado neste aparelho.');
  updateMeta(id, { opened: Date.now() });
  document.body.classList.add('reading');
  iniciarTempo('leitura');
  cur = { id, meta, blob: rec.blob, mode: meta.type === 'epub' ? 'epub' : (meta.mode || 'leitura') };
  renderShell();
  await startMode();
}

function renderShell() {
  const isPdf = cur.meta.type === 'pdf';
  app.innerHTML = `<div class="reader" id="rd">
    <div id="content"></div>
    <div class="tapzones" id="taps"><div data-a="prev"></div><div class="mid" data-a="ui"></div><div data-a="next"></div></div>
    <div class="pnav" id="pnav"><button id="pv" aria-label="Página anterior">‹</button><button id="foot" class="pc" aria-label="Ajustes e posição"></button><button id="nx" aria-label="Próxima página">›</button></div>
    <div class="chrome top">
      <button class="ic" id="close" aria-label="Voltar">←</button>
      <span class="t">${esc(cur.meta.title)}</span>
      ${isPdf ? `<button class="ic" id="mode" title="Alternar modo">${cur.mode === 'leitura' ? '📄' : '📝'}</button>` : ''}
    </div>
    <div class="chrome bot">
      <div class="row"><label>Tema</label><div class="seg" id="theme">
        ${['claro', 'sepia', 'escuro'].map(t => `<button data-v="${t}" class="${prefs.theme === t ? 'on' : ''}">${{ claro: 'Claro', sepia: 'Sépia', escuro: 'Escuro' }[t]}</button>`).join('')}
      </div></div>
      <div class="row" id="fontrow"><label>Fonte</label><div class="seg" id="font">
        ${Object.keys(FONTS).map(f => `<button data-v="${f}" class="${prefs.font === f ? 'on' : ''}" style="font-family:${FONTS[f]}">Aa</button>`).join('')}
      </div></div>
      <div class="row" id="sizerow"><label>Tamanho</label><span style="font-size:13px">A</span><input type="range" id="size" min="14" max="30" step="1" value="${prefs.size}"><span style="font-size:22px">A</span></div>
      <div class="row" id="lhrow"><label>Linhas</label><div class="seg" id="lh">
        ${[1.4, 1.6, 1.85].map(v => `<button data-v="${v}" class="${prefs.lh == v ? 'on' : ''}">${{ 1.4: 'Justo', 1.6: 'Normal', 1.85: 'Amplo' }[v]}</button>`).join('')}
      </div></div>
      <div class="row"><label>Posição</label><input type="range" id="pos" min="0" max="1000" value="0"></div>
    </div>
  </div>`;
  const rd = document.getElementById('rd');
  document.getElementById('close').onclick = closeReader;
  document.getElementById('pv').onclick = () => { rd.classList.remove('ui'); cur.prev?.(); };
  document.getElementById('nx').onclick = () => { rd.classList.remove('ui'); cur.next?.(); };
  document.getElementById('foot').onclick = () => rd.classList.toggle('ui');
  const mb = document.getElementById('mode');
  if (mb) mb.onclick = async () => {
    cur.mode = cur.mode === 'leitura' ? 'original' : 'leitura';
    updateMeta(cur.id, { mode: cur.mode });
    mb.textContent = cur.mode === 'leitura' ? '📄' : '📝';
    await startMode();
  };
  document.getElementById('taps').onclick = e => {
    const a = e.target.dataset.a;
    if (a === 'ui') rd.classList.toggle('ui');
    else { rd.classList.remove('ui'); a === 'next' ? cur.next?.() : cur.prev?.(); }
  };
  // swipe
  let sx = null;
  rd.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
  rd.addEventListener('touchend', e => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50 && cur.mode !== 'original') dx < 0 ? cur.next?.() : cur.prev?.();
  }, { passive: true });
  const seg = (sel, key, cast = v => v) => document.querySelectorAll(`#${sel} button`).forEach(b => b.onclick = () => {
    prefs[key] = cast(b.dataset.v);
    document.querySelectorAll(`#${sel} button`).forEach(x => x.classList.toggle('on', x === b));
    changed();
  });
  seg('theme', 'theme'); seg('font', 'font'); seg('lh', 'lh', Number);
  document.getElementById('size').oninput = e => { prefs.size = +e.target.value; changed(); };
  document.getElementById('pos').onchange = e => cur.seek?.(e.target.value / 1000);
}

let deb;
function changed() { applyPrefs(); clearTimeout(deb); deb = setTimeout(() => cur.relayout?.(), 120); }

window.addEventListener('keydown', e => {
  if (!cur) return;
  if (e.key === 'ArrowRight' || e.key === ' ') cur.next?.();
  if (e.key === 'ArrowLeft') cur.prev?.();
});
window.addEventListener('resize', () => { clearTimeout(deb); deb = setTimeout(() => cur?.relayout?.(), 200); });

function closeReader() { cur?.destroy?.(); cur = null; go('biblioteca'); }

function setFoot(text, pct) {
  const f = document.getElementById('foot'); if (f) f.textContent = text || '•••';
  if (pct != null) { const a = document.getElementById('pv'), b = document.getElementById('nx'); if (a) a.disabled = pct <= 0.0001; if (b) b.disabled = pct >= 0.9999; }
  const p = document.getElementById('pos'); if (p && pct != null) p.value = Math.round(pct * 1000);
  if (pct != null) updateMeta(cur.id, { pct });
}

async function startMode() {
  cur.destroy?.();
  Object.assign(cur, { next: null, prev: null, seek: null, relayout: null, destroy: null });
  const original = cur.mode === 'original';
  document.getElementById('taps').style.display = original ? 'none' : 'flex';
  ['fontrow', 'sizerow', 'lhrow'].forEach(r => document.getElementById(r).style.display = original ? 'none' : 'flex');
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

// ================= PDF: modo Leitura (texto reorganizado) =================
async function getPdf() {
  const lib = await loadPdfJs();
  if (!cur.pdf) cur.pdf = await lib.getDocument({ data: await cur.blob.arrayBuffer() }).promise;
  return cur.pdf;
}

async function extractText(pdf, onProg) {
  const out = [];
  let para = null; // parágrafo aberto (pode continuar na próxima página)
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
    if (!L.length) continue;
    totalChars += L.reduce((s, l) => s + l.t.length, 0);
    const hs = L.map(l => l.h).sort((a, b) => a - b), medH = hs[Math.floor(hs.length / 2)];
    const gaps = []; for (let i = 1; i < L.length; i++) { const g = L[i - 1].y - L[i].y; if (g > 0) gaps.push(g); }
    gaps.sort((a, b) => a - b);
    const gap = gaps[Math.floor(gaps.length / 2)] || medH * 1.3;
    const lens = L.map(l => l.t.length).sort((a, b) => a - b), maxLen = lens[Math.floor(lens.length * 0.9)] || 60;
    L.forEach((l, i) => {
      const prev = L[i - 1];
      const heading = l.h > medH * 1.25 && l.t.length < 120;
      if (heading) { flush(); out.push(`<h3>${esc(l.t)}</h3>`); return; }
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
  if (!cache) {
    const ld = document.getElementById('ld');
    const r = await extractText(pdf, (n, t) => ld.textContent = `Preparando leitura… página ${n} de ${t}`);
    cache = { id: cur.id, ...r };
    await db.put('texts', cache);
  }
  if (cache.scanned) {
    content.innerHTML = `<div class="loading">Este PDF parece escaneado (imagem), sem texto para reorganizar.<br><br>Use o modo Original (📄 no topo) ou faça o OCR antes no Google Drive.</div>`;
    return;
  }
  content.innerHTML = `<div class="flowwrap"><div class="flow" id="flow">${cache.html}</div></div>`;
  const flow = document.getElementById('flow');
  const G = 48;
  let page = 0, pages = 1, W = 0;
  const layout = (keepPct) => {
    W = flow.parentElement.clientWidth;
    flow.style.columnWidth = W + 'px'; flow.style.columnGap = G + 'px';
    pages = Math.max(1, Math.round((flow.scrollWidth + G) / (W + G)));
    page = Math.min(pages - 1, Math.round(keepPct * (pages - 1)));
    show();
  };
  const show = () => {
    flow.scrollLeft = page * (W + G);
    const pct = pages > 1 ? page / (pages - 1) : 1;
    setFoot(`${page + 1} de ${pages} · ${Math.round(pct * 100)}%`, pct);
  };
  cur.next = () => { if (page < pages - 1) { page++; show(); } };
  cur.prev = () => { if (page > 0) { page--; show(); } };
  cur.seek = p => { page = Math.round(p * (pages - 1)); show(); };
  cur.relayout = () => layout(pages > 1 ? page / (pages - 1) : 0);
  await document.fonts.ready;
  layout(cur.meta.pct || 0);
}

// ================= PDF: modo Original (página como está) =================
async function originalMode(content) {
  const pdf = await getPdf();
  const first = await pdf.getPage(1);
  const vp1 = first.getViewport({ scale: 1 });
  content.innerHTML = `<div class="orig" id="orig"></div>`;
  const box = document.getElementById('orig');
  box.onclick = () => document.getElementById('rd').classList.toggle('ui');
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
    setFoot(`página ${Math.min(pdf.numPages, Math.floor(pct * pdf.numPages) + 1)} de ${pdf.numPages}`, pct);
  };
  box.addEventListener('scroll', () => { clearTimeout(box._t); box._t = setTimeout(onScroll, 150); });
  cur.seek = p => box.scrollTop = p * (box.scrollHeight - box.clientHeight);
  cur.next = () => box.scrollBy({ top: box.clientHeight * 0.9, behavior: 'smooth' });
  cur.prev = () => box.scrollBy({ top: -box.clientHeight * 0.9, behavior: 'smooth' });
  cur.destroy = () => io.disconnect();
  requestAnimationFrame(() => { cur.seek(cur.meta.pct || 0); onScroll(); });
}

// ================= EPUB =================
async function epubMode(content) {
  content.innerHTML = `<div class="epubbox" id="ep"></div>`;
  const book = ePub(await cur.blob.arrayBuffer());
  const rendition = book.renderTo('ep', { width: '100%', height: '100%', spread: 'none', flow: 'paginated' });
  const fontsCss = document.querySelector('link[href*="fonts.googleapis"]').href;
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
  await rendition.display(cur.meta.cfi || undefined);
  let ready = false;
  book.ready.then(() => book.locations.generate(1600)).then(() => { ready = true; });
  rendition.on('relocated', loc => {
    const cfi = loc.start.cfi; updateMeta(cur.id, { cfi });
    const pct = ready ? book.locations.percentageFromCfi(cfi) : null;
    setFoot(pct != null ? `${Math.round(pct * 100)}%` : '', pct);
  });
  cur.next = () => rendition.next();
  cur.prev = () => rendition.prev();
  cur.seek = p => ready && rendition.display(book.locations.cfiFromPercentage(p));
  cur.relayout = theme;
  cur.destroy = () => book.destroy();
}
