import { ls } from './db.js';
import { app, esc, prefs, applyPrefs, FONTS, go } from './app.js';
import { md, parseAula } from './md.js';
import { iniciarTempo, pararTempo, salvarAula, salvarQuiz, progressoCursos } from './cloud.js';

let mermaid;
export async function drawDiagrams(root) {
  const els = [...root.querySelectorAll('.mermaid:not([data-processed])')];
  if (!els.length) return;
  if (!mermaid) {
    mermaid = (await import('https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs')).default;
    mermaid.initialize({ startOnLoad: false, theme: 'neutral', flowchart: { htmlLabels: true, curve: 'basis' }, fontFamily: 'Atkinson Hyperlegible, sans-serif' });
  }
  await mermaid.run({ nodes: els });
}
const getJSON = async u => (await fetch(u, { cache: 'no-cache' })).json();
const BASE = 'courses/';

export function pctCurso(curso, prog) {
  const p = prog?.[curso.id] || {};
  return curso.aulas.reduce((s, a) => s + (p[a.id] || 0), 0) / curso.aulas.length;
}

// ---------- Lista de cursos ----------
export async function showStudies() {
  app.innerHTML = `<section class="page"><h1>Estudos</h1><p class="sub">Cursos em aulas, com questionário em cada aula e prova final.</p><div class="mods" id="mods">Carregando…</div></section>`;
  const list = await getJSON(BASE + 'index.json').catch(() => []);
  const prog = progressoCursos();
  const cursos = await Promise.all(list.map(c => getJSON(`${BASE}${c.id}/curso.json`).catch(() => null)));
  document.getElementById('mods').innerHTML = cursos.filter(Boolean).map(c => {
    const pct = pctCurso(c, prog);
    return `<button class="mod" data-id="${c.id}">
      <span class="em">${c.icone}</span>
      <span style="flex:1"><b>${esc(c.titulo)}</b><small>${esc(c.subtitulo)}</small>
        <span class="bar" style="margin-top:8px"><i style="width:${pct * 100}%"></i></span></span>
      <span class="score">${Math.round(pct * 100)}%</span>
    </button>`;
  }).join('') || '<p class="empty">Nenhum curso encontrado.</p>';
  document.querySelectorAll('.mod').forEach(b => b.onclick = () => showCurso(b.dataset.id));
}

// ---------- Página do curso ----------
export async function showCurso(id) {
  const c = await getJSON(`${BASE}${id}/curso.json`);
  const prog = progressoCursos()[id] || {};
  const notas = ls.get('quizHist', []).filter(q => q.curso_id === id);
  const melhor = aid => { const n = notas.filter(q => q.aula_id === aid); return n.length ? Math.max(...n.map(q => q.acertos)) + '/' + n[0].total : ''; };
  window.scrollTo(0, 0);
  app.innerHTML = `<section class="page">
    <button class="back" id="bk">← Estudos</button>
    <h1>${c.icone} ${esc(c.titulo)}</h1>
    <p class="sub">${esc(c.subtitulo)}</p>
    <div class="bar big"><i style="width:${pctCurso(c, { [id]: prog }) * 100}%"></i></div>
    ${c.aviso ? `<div class="aviso">${esc(c.aviso)}</div>` : ''}
    <div class="aulas">${c.aulas.map((a, i) => {
      const p = prog[a.id] || 0, pronto = !!a.arquivo;
      return `<button class="aula ${pronto ? '' : 'off'}" data-i="${i}" ${pronto ? '' : 'disabled'}>
        <span class="num ${p >= 1 ? 'ok' : ''}">${p >= 1 ? '✓' : i + 1}</span>
        <span style="flex:1"><b>${esc(a.titulo)}</b><small>${esc(a.resumo || '')}</small>
          ${pronto ? `<span class="bar"><i style="width:${p * 100}%"></i></span>` : '<small><i>Em preparação</i></small>'}</span>
        <span class="score">${melhor(a.id)}</span>
      </button>`;
    }).join('')}</div>
    <div class="aula final">
      <span class="num">🏁</span>
      <span style="flex:1"><b>Prova final</b><small>${c.prova.length} perguntas sobre todo o curso</small></span>
      <span class="score">${melhor('final')}</span>
    </div>
    <p style="text-align:center"><button class="btn" id="prova">Fazer a prova final</button></p>
    ${c.fonte ? `<p class="sub" style="font-size:13px">Base: ${esc(c.fonte)}</p>` : ''}
  </section>`;
  document.getElementById('bk').onclick = () => go('estudos');
  document.getElementById('prova').onclick = () => startQuiz({ titulo: 'Prova final', perguntas: c.prova, curso: id, aula: 'final', voltar: () => showCurso(id) });
  document.querySelectorAll('.aula[data-i]').forEach(b => b.onclick = () => abrirAula(c, +b.dataset.i));
}

// ---------- Aula em telas cheias ----------
async function abrirAula(c, idx) {
  const a = c.aulas[idx];
  const aula = parseAula(await (await fetch(`${BASE}${c.id}/${a.arquivo}`, { cache: 'no-cache' })).text());
  const total = aula.paginas.length + 1; // + tela final
  const chave = `aulaPos:${c.id}:${a.id}`;
  let pg = Math.min(ls.get(chave, 0), total - 1);
  document.body.classList.add('reading');
  iniciarTempo('estudo');
  app.innerHTML = `<div class="reader" id="rd">
    <div class="slide" id="slide"></div>
    <div class="pnav" id="pnav"><button id="pv" aria-label="Tela anterior">‹</button><button id="foot" class="pc" aria-label="Índice das telas"></button><button id="nx" aria-label="Próxima tela">›</button></div>
    <div class="indice" id="indice" hidden><div class="ih"><b>Telas da aula</b><button class="ic" id="fx">✕</button></div><ol>${aula.paginas.map((p, i) => `<li><button data-p="${i}">${i === 0 ? 'Abertura e objetivos' : esc((p.match(/^##+\s+(.+)$/m) || [, 'Tela ' + (i + 1)])[1])}</button></li>`).join('')}<li><button data-p="${total - 1}">Fim da aula e questionário</button></li></ol></div>
    <div class="chrome top"><button class="ic" id="close">←</button><span class="t">${esc(aula.titulo)}</span></div>
    <div class="chrome bot">
      <div class="row"><label>Tema</label><div class="seg" id="theme">${['claro', 'sepia', 'escuro'].map(t => `<button data-v="${t}" class="${prefs.theme === t ? 'on' : ''}">${{ claro: 'Claro', sepia: 'Sépia', escuro: 'Escuro' }[t]}</button>`).join('')}</div></div>
      <div class="row"><label>Fonte</label><div class="seg" id="font">${Object.keys(FONTS).map(f => `<button data-v="${f}" class="${prefs.font === f ? 'on' : ''}" style="font-family:${FONTS[f]}">Aa</button>`).join('')}</div></div>
      <div class="row"><label>Tamanho</label><span style="font-size:13px">A</span><input type="range" id="size" min="14" max="28" value="${prefs.size}"><span style="font-size:22px">A</span></div>
    </div>
  </div>`;
  const rd = document.getElementById('rd'), slide = document.getElementById('slide');
  const sair = () => { pararTempo(); showCurso(c.id); };
  document.getElementById('close').onclick = sair;
  const seg = (sel, key) => document.querySelectorAll(`#${sel} button`).forEach(b => b.onclick = () => {
    prefs[key] = b.dataset.v; document.querySelectorAll(`#${sel} button`).forEach(x => x.classList.toggle('on', x === b)); applyPrefs();
  });
  seg('theme', 'theme'); seg('font', 'font');
  document.getElementById('size').oninput = e => { prefs.size = +e.target.value; applyPrefs(); };

  const show = (dir = 0) => {
    ls.set(chave, pg);
    salvarAula(c.id, a.id, Math.min(1, pg / (total - 1)));
    const fim = pg === total - 1;
    slide.className = 'slide' + (dir ? (dir > 0 ? ' in-r' : ' in-l') : '');
    slide.scrollTop = 0;
    slide.innerHTML = fim
      ? `<div class="pagina fim"><div class="big">🎓</div><h2>Fim da aula ${idx + 1}</h2><p>${esc(a.titulo)}</p>
          ${aula.quiz.length ? `<button class="btn" id="qz">Questionário da aula (${aula.quiz.length} perguntas)</button>` : ''}
          ${c.aulas[idx + 1]?.arquivo ? `<p><button class="btn ghost" id="prox">Próxima aula →</button></p>` : ''}
          <p><button class="btn ghost" id="vt">Voltar ao curso</button></p></div>`
      : `<article class="pagina">${md(aula.paginas[pg])}</article>`;
    document.getElementById('foot').textContent = `${pg + 1} / ${total}`;
    document.getElementById('pv').disabled = pg === 0;
    document.getElementById('nx').disabled = fim;
    document.querySelectorAll('#indice button[data-p]').forEach(b => b.classList.toggle('on', +b.dataset.p === pg));
    if (fim) {
      const qz = document.getElementById('qz');
      if (qz) qz.onclick = () => { pararTempo(); startQuiz({ titulo: a.titulo, perguntas: aula.quiz, curso: c.id, aula: a.id, voltar: () => showCurso(c.id) }); };
      const px = document.getElementById('prox'); if (px) px.onclick = () => { pararTempo(); abrirAula(c, idx + 1); };
      document.getElementById('vt').onclick = sair;
    }
    drawDiagrams(slide).catch(e => console.warn('diagrama', e));
  };
  const next = () => { if (pg < total - 1) { pg++; show(1); } };
  const prev = () => { if (pg > 0) { pg--; show(-1); } };
  const indice = document.getElementById('indice');
  document.getElementById('pv').onclick = () => { rd.classList.remove('ui'); prev(); };
  document.getElementById('nx').onclick = () => { rd.classList.remove('ui'); next(); };
  document.getElementById('foot').onclick = () => { rd.classList.remove('ui'); indice.hidden = false; };
  document.getElementById('fx').onclick = () => indice.hidden = true;
  indice.querySelectorAll('button[data-p]').forEach(b => b.onclick = () => { const n = +b.dataset.p, d = n > pg ? 1 : -1; pg = n; indice.hidden = true; show(d); });
  slide.onclick = e => {
    if (e.target.closest('button, a, table, .diagram')) return;
    const x = e.clientX / innerWidth;
    if (x < 0.25) { rd.classList.remove('ui'); prev(); } else if (x > 0.75) { rd.classList.remove('ui'); next(); } else rd.classList.toggle('ui');
  };
  let sx = null, sy = 0;
  slide.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  slide.addEventListener('touchend', e => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && !e.target.closest('.tablewrap, .diagram')) dx < 0 ? next() : prev();
  }, { passive: true });
  onkeydown = e => { if (!document.getElementById('slide')) return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); };
  show();
}

// ---------- Questionário ----------
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function startQuiz({ titulo, perguntas, curso, aula, voltar }) {
  document.body.classList.remove('reading');
  iniciarTempo('estudo');
  const qs = shuffle(perguntas).map(q => ({ ...q, ops: shuffle(q.op.map((t, i) => ({ t, ok: i === q.c }))) }));
  let i = 0, hits = 0; const wrong = [];
  const sair = () => { pararTempo(); voltar(); };
  const draw = () => {
    window.scrollTo(0, 0);
    if (i >= qs.length) return finish();
    const q = qs[i];
    app.innerHTML = `<section class="page">
      <button class="back" id="bk">← Sair</button>
      <p class="sub" style="margin:0">${esc(titulo)}</p>
      <div class="qhead"><span>Pergunta ${i + 1} de ${qs.length}</span><span>${hits} acerto(s)</span></div>
      <div class="prog"><i style="width:${(i / qs.length) * 100}%"></i></div>
      <p class="q">${esc(q.p)}</p>
      ${q.ops.map((o, k) => `<button class="opt" data-k="${k}">${esc(o.t)}</button>`).join('')}
      <div id="after"></div></section>`;
    document.getElementById('bk').onclick = sair;
    document.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, ok = q.ops[k].ok;
      if (ok) hits++; else wrong.push(q);
      document.querySelectorAll('.opt').forEach((x, j) => { x.disabled = true; if (q.ops[j].ok) x.classList.add('ok'); else if (j === k) x.classList.add('bad'); });
      document.getElementById('after').innerHTML = `<div class="exp"><b>${ok ? 'Correto!' : 'Não foi dessa vez.'}</b> ${esc(q.exp)}</div>
        <button class="btn" id="nx">${i + 1 < qs.length ? 'Próxima' : 'Ver resultado'}</button>`;
      document.getElementById('nx').onclick = () => { i++; draw(); };
    });
  };
  const finish = () => {
    pararTempo();
    salvarQuiz(curso, aula, hits, qs.length);
    const r = hits / qs.length;
    const msg = r >= 0.8 ? 'Excelente! Conteúdo dominado.' : r >= 0.6 ? 'Bom resultado. Revise os pontos abaixo.' : 'Vale rever a aula e tentar de novo.';
    app.innerHTML = `<section class="page result">
      <div class="big">${hits}/${qs.length}</div><p>${msg}</p>
      ${wrong.length ? `<div style="text-align:left"><h3>Para revisar</h3>${wrong.map(q => `<div class="exp"><b>${esc(q.p)}</b><br>${esc(q.exp)}</div>`).join('')}</div>` : ''}
      <p><button class="btn" id="again">Refazer</button> <button class="btn ghost" id="bk">Voltar ao curso</button></p></section>`;
    document.getElementById('again').onclick = () => startQuiz({ titulo, perguntas, curso, aula, voltar });
    document.getElementById('bk').onclick = voltar;
  };
  draw();
}
