// Livro do curso (A4): capa, folha de rosto, sumário, capítulos com exercícios,
// avaliação final, gabarito comentado e, opcionalmente, as anotações do aluno.
// Paginação pelo Paged.js; o PDF sai pela impressão (Salvar como PDF).
import { md, parseAula } from './md.js';
import { lerCurso, textoAula } from './cursos.js';
import { lerNotas, NOME_COR, CORES } from './marcas-aula.js';
import { imprimir, nativo } from './nativo.js';

const Q = new URLSearchParams(location.search);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = 'abcd';
const escurecer = h => '#' + h.replace('#', '').match(/../g).map(x => Math.round(parseInt(x, 16) * 0.55).toString(16).padStart(2, '0')).join('');
const PALETA = { nbr5410: ['#16304D', '#F2B705'], python: ['#1B3A57', '#FFD43B'] };

function capa(c, cor, cor2, n) {
  const ano = new Date().getFullYear();
  return `<section class="capa" style="--c1:${cor};--c2:${cor2};--c1d:${escurecer(cor)}"><div class="brilho"></div>
    <svg class="trama" viewBox="0 0 210 297" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${Array.from({ length: 14 }, (_, i) => `<line x1="${-40 + i * 22}" y1="297" x2="${60 + i * 22}" y2="0" />`).join('')}
      <circle cx="170" cy="62" r="58" class="aro"/><circle cx="170" cy="62" r="44" class="aro fino"/>
    </svg>
    <div class="selo-topo">LIVRO DO ALUNO</div>
    <div class="icone">${esc(c.icone)}</div>
    <h1>${esc(c.titulo)}</h1>
    <p class="subt">${esc(c.subtitulo)}</p>
    <div class="faixa"><span>${n} ${n === 1 ? 'capítulo' : 'capítulos'}</span><span>Exercícios em cada capítulo</span><span>Gabarito comentado</span></div>
    <div class="rodape-capa"><span><b>Fólio</b> · Leitura &amp; Estudo</span><span>${ano}</span></div>
  </section>`;
}

function exercicios(qs, titulo, pref) {
  return `<div class="exercicios"><h2>${titulo}</h2>
    <ol class="qs">${qs.map((q, i) => `<li id="${pref}-${i + 1}"><p class="enun">${esc(q.p)}</p>
      <ol class="ops">${q.op.map((o, k) => `<li><span class="letra">${L[k]})</span> ${esc(o)}</li>`).join('')}</ol></li>`).join('')}</ol></div>`;
}
const gabarito = (qs, titulo) => `<div class="gab"><h3>${titulo}</h3><ol>${qs.map(q => `<li><b>${L[q.c]})</b> ${esc(q.op[q.c])}. <span>${esc(q.exp)}</span></li>`).join('')}</ol></div>`;

async function montar() {
  const c = await lerCurso(Q.get('c'));
  const [cor, cor2] = [c.cor || PALETA[c.id]?.[0] || '#1F3A52', c.cor2 || PALETA[c.id]?.[1] || '#8FB4D3'];
  document.documentElement.style.setProperty('--c1', cor);
  document.documentElement.style.setProperty('--c2', cor2);
  document.title = c.titulo;
  const prontas = c.aulas.map((a, i) => ({ a, i })).filter(x => x.a.arquivo);
  const caps = [];
  for (const { a, i } of prontas) caps.push({ a, n: i + 1, aula: parseAula(await textoAula(c, a)) });
  const faltam = c.aulas.filter(a => !a.arquivo);
  const hoje = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const notas = Q.get('notas') ? lerNotas(c.id) : [];

  let h = capa(c, cor, cor2, caps.length);
  h += `<section class="rosto"><div class="cursoTitulo">${esc(c.titulo)}</div>
    <p class="marca">Fólio · Leitura &amp; Estudo</p>
    <h1>${esc(c.titulo)}</h1><p class="subt">${esc(c.subtitulo)}</p>
    <div class="ficha">
      <p><b>Edição:</b> ${hoje}${faltam.length ? ` · ${caps.length} de ${c.aulas.length} capítulos prontos` : ''}</p>
      ${c.fonte ? `<p><b>Base:</b> ${esc(c.fonte)}</p>` : ''}
      ${c.aviso ? `<p class="avisol"><b>Aviso:</b> ${esc(c.aviso)}</p>` : ''}
      <p>Material de estudo gerado a partir do curso no app Fólio.</p>
    </div>
    <div class="aluno"><span>Nome: ______________________________________________</span><span>Início: ____/____/______</span></div>
  </section>`;
  h += `<section class="sumario"><h1>Sumário</h1><ul>
    <li><a href="#como">Como usar este livro</a></li>
    ${caps.map(x => `<li class="cap"><a href="#cap-${x.n}"><span class="num">${x.n}</span>${esc(x.a.titulo)}</a></li>`).join('')}
    <li><a href="#avaliacao">Avaliação final</a></li>
    <li><a href="#gabarito">Gabarito comentado</a></li>
    ${notas.length ? '<li><a href="#notas">Minhas anotações</a></li>' : ''}
  </ul>
  ${faltam.length ? `<div class="embreve"><b>Em preparação</b> (entram nas próximas edições):<ol start="${c.aulas.length - faltam.length + 1}">${faltam.map(a => `<li>${esc(a.titulo)}</li>`).join('')}</ol></div>` : ''}
  </section>`;
  h += `<section class="como" id="como"><h1>Como usar este livro</h1>
    <p>Cada capítulo corresponde a uma aula do curso. Leia com um lápis na mão: sublinhe, escreva nas margens e responda os exercícios no fim de cada capítulo antes de conferir o gabarito.</p>
    <div class="legenda">
      <div class="box conceito"><div class="bt">📘 Conceito</div><p>Definições e ideias que você precisa dominar.</p></div>
      <div class="box dica"><div class="bt">💡 Dica de campo</div><p>Como isso aparece no dia a dia do trabalho.</p></div>
      <div class="box atencao"><div class="bt">⚠️ Atenção</div><p>Erros comuns e pontos de segurança.</p></div>
      <div class="box exemplo"><div class="bt">🧮 Exemplo</div><p>Situações e cálculos resolvidos passo a passo.</p></div>
      <div class="box norma"><div class="bt">📜 O que diz a norma</div><p>Requisitos e referências da fonte.</p></div>
      <div class="box resumo"><div class="bt">✅ Resumo</div><p>O essencial do capítulo para revisar.</p></div>
    </div>
    <p><b>Exercícios:</b> 5 por capítulo e uma avaliação final. As respostas, com a explicação de cada uma, estão no <b>Gabarito comentado</b>, no fim do livro.</p>
  </section>`;
  for (const x of caps) {
    h += `<section class="capitulo" id="cap-${x.n}" data-cap="${esc(x.a.titulo)}">
      <header class="abre"><span class="rot">Capítulo</span><span class="n">${String(x.n).padStart(2, '0')}</span><h1>${esc(x.a.titulo)}</h1>${x.a.resumo ? `<p>${esc(x.a.resumo)}</p>` : ''}</header>
      ${x.aula.paginas.map((p, k) => `<div class="tela ${k === 0 ? 'objetivos' : ''}">${md(p)}</div>`).join('')}
      ${x.aula.quiz.length ? exercicios(x.aula.quiz, `Exercícios do capítulo ${x.n}`, `q${x.n}`) : ''}
      <div class="anot"><b>Minhas anotações</b>${'<i></i>'.repeat(6)}</div>
    </section>`;
  }
  h += `<section class="avaliacao" id="avaliacao"><header class="abre curto"><span class="rot">Avaliação</span><h1>Avaliação final</h1><p>${c.prova.length} questões sobre ${faltam.length ? 'os capítulos prontos do' : 'todo o'} curso. Responda sem consultar e confira no gabarito.</p></header>
    ${exercicios(c.prova, 'Questões', 'pf')}</section>`;
  h += `<section class="gabarito" id="gabarito"><h1>Gabarito comentado</h1>
    ${caps.filter(x => x.aula.quiz.length).map(x => gabarito(x.aula.quiz, `Capítulo ${x.n} · ${esc(x.a.titulo)}`)).join('')}
    ${gabarito(c.prova, 'Avaliação final')}</section>`;
  if (notas.length) {
    const ordem = Object.fromEntries(c.aulas.map((a, i) => [a.id, i]));
    h += `<section class="notas" id="notas"><h1>Minhas anotações</h1>${[...notas].sort((a, b) => (ordem[a.aula] ?? 99) - (ordem[b.aula] ?? 99) || a.pg - b.pg).map(n =>
      `<div class="nota" style="--mk:${CORES[n.cor] || CORES.amarelo}"><small>Capítulo ${(ordem[n.aula] ?? 0) + 1} · tela ${n.pg + 1}${n.ancora ? ' · ' + NOME_COR[n.cor] : ''}</small>
        ${n.ancora ? `<q>${esc(n.texto)}</q>` : ''}${n.nota ? `<p>${esc(n.nota).replace(/\n/g, '<br>')}</p>` : ''}</div>`).join('')}</section>`;
  }
  h += `<section class="contracapa" style="--c1:${cor};--c2:${cor2};--c1d:${escurecer(cor)}"><div><div class="icone">${esc(c.icone)}</div><p>${esc(c.titulo)}</p><p class="m"><b>Fólio</b> · Leitura &amp; Estudo</p></div></section>`;
  const raiz = document.createElement('div'); raiz.id = 'livro'; raiz.innerHTML = h;
  document.body.appendChild(raiz);

  // diagramas antes de paginar
  const els = [...raiz.querySelectorAll('.mermaid')];
  if (els.length) {
    try {
      const mermaid = (await import('../vendor/mermaid/mermaid.esm.min.mjs')).default;
      mermaid.initialize({ startOnLoad: false, theme: 'neutral', flowchart: { htmlLabels: false, curve: 'basis' }, fontFamily: 'Atkinson Hyperlegible, sans-serif' });
      await mermaid.run({ nodes: els });
    } catch (e) { console.warn('diagramas', e); }
  }
  await document.fonts.ready;
  await window.PagedPolyfill.preview();
  document.getElementById('carregando')?.remove();
  window.livroPronto = true;
  if (!Q.get('ci')) barra(c);
}

function barra(c) {
  const st = document.createElement('style');
  st.textContent = `@media screen{.pagedjs_pages{zoom:${Math.min(1, (innerWidth - 8) / 800).toFixed(3)}}}`;
  document.head.appendChild(st);
  const b = document.createElement('div'); b.className = 'barra nao-imprime';
  const paginas = document.querySelectorAll('.pagedjs_page').length;
  b.innerHTML = `<button id="volta">← Voltar</button><span>${paginas} páginas</span><button id="imp" class="pri">Salvar PDF / Imprimir</button>`;
  document.body.appendChild(b);
  b.querySelector('#volta').onclick = () => history.length > 1 ? history.back() : (location.href = './');
  b.querySelector('#imp').onclick = () => imprimir(c.titulo);
  if (Q.get('imprimir')) setTimeout(() => imprimir(c.titulo), 600);
}

montar().catch(e => { document.getElementById('carregando').textContent = 'Não consegui montar o livro: ' + e.message; console.error(e); });
