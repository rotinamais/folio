import { ls } from './db.js';
import { app, esc, pushBack, voltar, painelAjustes, ligarAjustes, barraNav } from './app.js';
import { md, parseAula } from './md.js';
import { aviso } from './mascote.js';
import { iniciarTempo, pararTempo, salvarAula, salvarQuiz, progressoCursos } from './cloud.js';
import { listaCursos, lerCurso, textoAula, ehImportado, apagarImportado } from './cursos.js';
import { ligarMarcas, lerNotas, htmlNotas, textoNotas, contarNotas } from './marcas-aula.js';
import { showCriar } from './criar.js';
import { compartilharTexto, copiarTexto, compartilharArquivo, nativo } from './nativo.js';

let mermaid;
export async function drawDiagrams(root) {
  const els = [...root.querySelectorAll('.mermaid:not([data-processed])')];
  if (!els.length) return;
  if (!mermaid) {
    mermaid = (await import('../vendor/mermaid/mermaid.esm.min.mjs')).default;
    mermaid.initialize({ startOnLoad: false, theme: 'neutral', flowchart: { htmlLabels: true, curve: 'basis' }, fontFamily: 'Atkinson Hyperlegible, sans-serif' });
  }
  await mermaid.run({ nodes: els });
}

export function pctCurso(curso, prog) {
  const p = prog?.[curso.id] || {};
  return curso.aulas.reduce((s, a) => s + (p[a.id] || 0), 0) / curso.aulas.length;
}

// ---------- Lista de cursos ----------
export async function showStudies() {
  document.body.classList.remove('reading');
  app.innerHTML = `<section class="page"><h1 style="margin:0">Estudos</h1><p class="sub" style="margin:4px 0 14px">Cursos em aulas, com marca-texto, anotações, questionário em cada aula e prova final.</p>
    <button class="mod criarbtn" id="criar"><span class="em">✨</span><span style="flex:1"><b>Criar curso com IA</b><small>Monte o prompt, gere no Gemini e importe a resposta</small></span><span class="score">›</span></button>
    <div class="mods" id="mods">Carregando…</div></section>`;
  document.getElementById('criar').onclick = () => { pushBack(showStudies); showCriar(); };
  const cursos = await listaCursos();
  const prog = progressoCursos();
  const mods = document.getElementById('mods'); if (!mods) return;
  mods.innerHTML = cursos.map(c => {
    const pct = pctCurso(c, prog), n = contarNotas(c.id);
    return `<button class="mod" data-id="${c.id}">
      <span class="em">${esc(c.icone)}</span>
      <span style="flex:1"><b>${esc(c.titulo)}</b><small>${esc(c.subtitulo)}</small>
        ${c.importado || n ? `<span class="tags">${c.importado ? '<span class="tag">Importado</span>' : ''}${n ? `<span class="tag">📒 ${n}</span>` : ''}</span>` : ''}
        <span class="bar" style="margin-top:8px"><i style="width:${pct * 100}%"></i></span></span>
      <span class="score">${Math.round(pct * 100)}%</span>
    </button>`;
  }).join('') || '<p class="empty">Nenhum curso encontrado.</p>';
  mods.querySelectorAll('.mod').forEach(b => b.onclick = () => { pushBack(showStudies); showCurso(b.dataset.id); });
}

// ---------- Página do curso ----------
export async function showCurso(id) {
  document.body.classList.remove('reading');
  let c;
  try { c = await lerCurso(id); } catch { aviso('', 'Curso não encontrado', 'Ele pode ter sido removido deste aparelho.'); return voltar(); }
  const prog = progressoCursos()[id] || {};
  const notas = ls.get('quizHist', []).filter(q => q.curso_id === id);
  const melhor = aid => { const n = notas.filter(q => q.aula_id === aid); return n.length ? Math.max(...n.map(q => q.acertos)) + '/' + n[0].total : ''; };
  const nNotas = contarNotas(id);
  window.scrollTo(0, 0);
  app.innerHTML = `<section class="page">
    <button class="back" id="bk">← Estudos</button>
    <h1 style="margin:0">${esc(c.icone)} ${esc(c.titulo)}</h1>
    <p class="sub">${esc(c.subtitulo)}</p>
    <div class="bar big"><i style="width:${pctCurso(c, { [id]: prog }) * 100}%"></i></div>
    <div class="cacoes">
      <button class="chip" id="vnotas">📒 Minhas anotações${nNotas ? ` (${nNotas})` : ''}</button>
      <button class="chip" id="livro">📕 Livro em PDF</button>
      ${c.importado ? '<button class="chip" id="rem">🗑 Remover</button>' : ''}
    </div>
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
  document.getElementById('bk').onclick = voltar;
  document.getElementById('prova').onclick = () => { pushBack(() => showCurso(id)); startQuiz({ titulo: 'Prova final', perguntas: c.prova, curso: id, aula: 'final' }); };
  document.querySelectorAll('.aula[data-i]').forEach(b => b.onclick = () => abrirAula(c, +b.dataset.i));
  document.getElementById('vnotas').onclick = () => { pushBack(() => showCurso(id)); showNotas(c); };
  document.getElementById('livro').onclick = () => painelLivro(c);
  const rem = document.getElementById('rem');
  if (rem) rem.onclick = async () => {
    if (!confirm(`Remover o curso "${c.titulo}" deste aparelho e do backup?`)) return;
    await apagarImportado(id); voltar();
  };
}

// ---------- Livro em PDF ----------
function painelLivro(c) {
  document.getElementById('livrop')?.remove();
  const temNotas = contarNotas(c.id) > 0;
  const el = document.createElement('div');
  el.className = 'folha'; el.id = 'livrop';
  el.innerHTML = `<div class="folhabox"><div class="ih"><b>📕 Livro do curso</b><button class="ic" id="lfx">✕</button></div>
    <p class="sub">Livro A4 com capa, sumário, capítulos, exercícios em cada capítulo, avaliação final e gabarito comentado.</p>
    ${!ehImportado(c.id) ? `<a class="btn" href="livros/${c.id}.pdf" download="${esc(c.titulo)}.pdf" id="lbaixa">Baixar PDF pronto</a>` : ''}
    <button class="btn ${ehImportado(c.id) ? '' : 'ghost'}" id="lgera">Gerar agora</button>
    ${temNotas ? `<label class="chk"><input type="checkbox" id="lnotas" checked> Incluir minhas anotações no final</label>` : ''}
    <p class="sub" style="font-size:13px;margin-top:10px">"Gerar agora" monta o livro no celular e abre a tela de impressão: escolha <b>Salvar como PDF</b>.</p></div>`;
  document.body.appendChild(el);
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.querySelector('#lfx').onclick = () => el.remove();
  const lb = el.querySelector('#lbaixa');
  if (lb && nativo) lb.onclick = async e => {
    e.preventDefault(); lb.textContent = 'Baixando…';
    try { const r = await fetch(`https://rotinamais.github.io/folio/livros/${c.id}.pdf`, { cache: 'no-cache' }); if (!r.ok) throw 0; await compartilharArquivo(`${c.titulo}.pdf`, await r.blob()); }
    catch { aviso('', 'Sem conexão', 'Para baixar o PDF pronto é preciso internet. Use "Gerar agora".'); }
    lb.textContent = 'Baixar PDF pronto';
  };
  el.querySelector('#lgera').onclick = () => {
    const n = el.querySelector('#lnotas')?.checked ? '&notas=1' : '';
    location.href = `livro.html?c=${encodeURIComponent(c.id)}${n}&imprimir=1`;
  };
}

// ---------- Minhas anotações ----------
function showNotas(c) {
  window.scrollTo(0, 0);
  const notas = lerNotas(c.id);
  app.innerHTML = `<section class="page notas">
    <button class="back" id="bk">← ${esc(c.titulo)}</button>
    <h1 style="margin:4px 0">📒 Minhas anotações</h1>
    <p class="sub">${notas.length} anotação(ões). Toque para voltar ao ponto da aula.</p>
    ${notas.length ? '<p class="botoes"><button class="btn ghost" id="share">Compartilhar como texto</button></p>' : ''}
    ${htmlNotas(c, notas)}
  </section>`;
  document.getElementById('bk').onclick = voltar;
  const sh = document.getElementById('share');
  if (sh) sh.onclick = async () => {
    const t = textoNotas(c, notas);
    if (await compartilharTexto('Minhas anotações', t)) return;
    try { await copiarTexto(t); aviso('', 'Copiado', 'Cole onde quiser.'); } catch {}
  };
  app.querySelectorAll('.mklist button').forEach(b => b.onclick = () => {
    const i = c.aulas.findIndex(a => a.id === b.dataset.aula);
    if (i >= 0 && c.aulas[i].arquivo) abrirAula(c, i, false, +b.dataset.pg);
  });
}

// ---------- Aula em telas cheias ----------
async function abrirAula(c, idx, substituir, pgInicial) {
  const a = c.aulas[idx];
  let mk = null;
  pushBack(() => { pararTempo(); mk?.destruir(); showCurso(c.id); }, substituir);
  const aula = parseAula(await textoAula(c, a));
  const total = aula.paginas.length + 1; // + tela final
  const chave = `aulaPos:${c.id}:${a.id}`;
  let pg = Math.min(pgInicial ?? ls.get(chave, 0), total - 1);
  document.body.classList.add('reading');
  iniciarTempo('estudo');
  app.innerHTML = `<div class="reader" id="rd">
    <div class="slide" id="slide"></div>
    ${barraNav('Tela')}
    <div class="indice" id="indice" hidden><div class="ih"><div class="tabs"><button data-t="telas" class="on">Telas</button><button data-t="marcas">Minhas marcações</button></div><button class="ic" id="fx" aria-label="Fechar">✕</button></div><div id="ixlist"></div></div>
    <div class="chrome top"><button class="ic" id="close">←</button><span class="t">${esc(aula.titulo)}</span></div>
    ${painelAjustes()}
  </div>`;
  const rd = document.getElementById('rd'), slide = document.getElementById('slide');
  mk = ligarMarcas({ curso: c, aula: a, rd });
  document.getElementById('nx').insertAdjacentHTML('afterend', '<button id="anota" aria-label="Anotar nesta tela">✎</button>');
  document.getElementById('anota').onclick = () => { rd.classList.remove('ui'); mk.notaLivre(); };
  document.getElementById('close').onclick = voltar;
  document.getElementById('bk').onclick = voltar;
  document.getElementById('aa').onclick = () => rd.classList.toggle('ui');
  ligarAjustes();

  const titTela = (p, i) => i === 0 ? 'Abertura e objetivos' : (p.match(/^##+\s+(.+)$/m) || [, 'Tela ' + (i + 1)])[1];
  const indice = document.getElementById('indice'), ixlist = document.getElementById('ixlist');
  const abrirIndice = t => {
    indice.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    if (t === 'telas') {
      ixlist.innerHTML = `<ol>${aula.paginas.map((p, i) => `<li><button data-p="${i}" class="${i === pg ? 'on' : ''}">${esc(titTela(p, i))}</button></li>`).join('')}<li><button data-p="${total - 1}">Fim da aula e questionário</button></li></ol>`;
    } else {
      const ns = mk.daAula();
      ixlist.innerHTML = ns.length ? `<ul class="mklist">${ns.map(n => `<li><button data-p="${n.pg}"><i style="background:var(--c)" ></i><span>${n.ancora ? `<q>${esc(n.texto)}</q>` : '<q class="livre">Anotação da tela</q>'}${n.nota ? `<em>📝 ${esc(n.nota)}</em>` : ''}<small>Tela ${n.pg + 1}</small></span></button></li>`).join('')}</ul>`
        : '<p class="empty">Selecione um trecho do texto para marcar,<br>ou toque em ✎ para anotar a tela.</p>';
      ixlist.querySelectorAll('.mklist i').forEach((el, k) => el.style.setProperty('--c', ({ amarelo: '#FFD84D', rosa: '#FF8FA0', verde: '#7FD99A', azul: '#8DB8FF' })[ns[k].cor]));
    }
    ixlist.querySelectorAll('button[data-p]').forEach(b => b.onclick = () => { const n = +b.dataset.p, d = n > pg ? 1 : -1; pg = n; indice.hidden = true; show(d); });
    indice.hidden = false;
  };
  indice.querySelectorAll('.tabs button').forEach(b => b.onclick = () => abrirIndice(b.dataset.t));

  const show = (dir = 0) => {
    ls.set(chave, pg);
    salvarAula(c.id, a.id, Math.min(1, pg / (total - 1)));
    const fim = pg === total - 1;
    slide.className = 'slide' + (dir ? (dir > 0 ? ' in-r' : ' in-l') : '');
    slide.scrollTop = 0;
    slide.innerHTML = fim
      ? `<div class="pagina fim"><h2>Fim da aula ${idx + 1}</h2><p>${esc(a.titulo)}</p>
          ${aula.quiz.length ? `<button class="btn" id="qz">Questionário da aula (${aula.quiz.length} perguntas)</button>` : ''}
          ${c.aulas[idx + 1]?.arquivo ? `<p><button class="btn ghost" id="prox">Próxima aula →</button></p>` : ''}
          <p><button class="btn ghost" id="vt">Voltar ao curso</button></p></div>`
      : `<article class="pagina">${pg === 0 ? `<p class="dicamk">Dica: selecione um trecho para marcar com cor ou anotar. O ✎ embaixo cria uma anotação para a tela.</p>` : ''}${md(aula.paginas[pg])}</article>`;
    document.getElementById('foot').textContent = `${pg + 1} / ${total}`;
    document.getElementById('pv').disabled = pg === 0;
    document.getElementById('nx').disabled = fim;
    document.getElementById('anota').disabled = fim;
    if (fim) {
      mk.tela(null);
      const qz = document.getElementById('qz');
      if (qz) qz.onclick = () => { pararTempo(); mk.destruir(); pushBack(() => showCurso(c.id), true); startQuiz({ titulo: a.titulo, perguntas: aula.quiz, curso: c.id, aula: a.id }); };
      const px = document.getElementById('prox'); if (px) px.onclick = () => { pararTempo(); mk.destruir(); abrirAula(c, idx + 1, true); };
      document.getElementById('vt').onclick = voltar;
      return;
    }
    const art = slide.querySelector('article.pagina'), esta = pg;
    drawDiagrams(slide).catch(e => console.warn('diagrama', e)).finally(() => { if (pg === esta && art.isConnected) mk.tela(art, pg); });
  };
  const next = () => { if (pg < total - 1) { pg++; show(1); } };
  const prev = () => { if (pg > 0) { pg--; show(-1); } };
  document.getElementById('pv').onclick = () => { rd.classList.remove('ui'); prev(); };
  document.getElementById('nx').onclick = () => { rd.classList.remove('ui'); next(); };
  document.getElementById('foot').onclick = document.getElementById('ix').onclick = () => { rd.classList.remove('ui'); abrirIndice('telas'); };
  document.getElementById('fx').onclick = () => indice.hidden = true;
  slide.onclick = e => {
    if (mk.temSel() || e.target.closest('button, a, table, .diagram, mark.mk, .notalivre')) return;
    const x = e.clientX / innerWidth;
    if (x < 0.2) { rd.classList.remove('ui'); prev(); } else if (x > 0.8) { rd.classList.remove('ui'); next(); } else rd.classList.toggle('ui');
  };
  let sx = null, sy = 0, st = 0;
  slide.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, { passive: true });
  slide.addEventListener('touchend', e => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Date.now() - st > 600 || mk.temSel()) return;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && !e.target.closest('.tablewrap, .diagram')) dx < 0 ? next() : prev();
  }, { passive: true });
  onkeydown = e => { if (!document.getElementById('slide') || e.target.closest?.('textarea')) return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); };
  show();
}

// ---------- Questionário ----------
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function startQuiz({ titulo, perguntas, curso, aula }) {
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
    document.getElementById('again').onclick = () => startQuiz({ titulo, perguntas, curso, aula });
    document.getElementById('bk').onclick = voltar;
  };
  draw();
}
