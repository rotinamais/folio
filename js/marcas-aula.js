// Marca-texto e anotações nas aulas: trechos marcados (4 cores, com nota opcional)
// e anotação livre por tela. Guardado por curso em "notasCurso:<id>".
import { ls } from './db.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const CORES = { amarelo: '#FFD84D', rosa: '#FF8FA0', verde: '#7FD99A', azul: '#8DB8FF' };
export const NOME_COR = { amarelo: 'Importante', rosa: 'Dúvida', verde: 'Entendi', azul: 'Revisar' };
const chave = c => 'notasCurso:' + c;
export const lerNotas = c => ls.get(chave(c), []);
const gravar = (c, v) => { ls.set(chave(c), v); dispatchEvent(new Event('folio:mudou')); };
export const contarNotas = c => lerNotas(c).length;

// posição do texto dentro da tela (início/fim em caracteres)
function offsetDe(raiz, node, off) { const r = document.createRange(); r.setStart(raiz, 0); r.setEnd(node, off); return r.toString().length; }
function envolver(raiz, m) {
  const { ini, fim } = m.ancora, tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), alvos = [];
  let pos = 0, n;
  while ((n = tw.nextNode())) {
    const a = pos, b = pos + n.nodeValue.length; pos = b;
    if (b <= ini) continue; if (a >= fim) break;
    if (n.parentNode.closest('svg')) continue;
    alvos.push([n, Math.max(0, ini - a), Math.min(n.nodeValue.length, fim - a)]);
  }
  for (const [node, s, e] of alvos) {
    let t = node; if (s > 0) t = t.splitText(s); if (e - s < t.nodeValue.length) t.splitText(e - s);
    const mk = document.createElement('mark'); mk.className = 'mk' + (m.nota ? ' comnota' : ''); mk.dataset.id = m.id; mk.style.setProperty('--c', CORES[m.cor] || CORES.amarelo);
    t.parentNode.insertBefore(mk, t); mk.appendChild(t);
  }
}

// Liga o marca-texto na tela atual da aula. Devolve funções para o visualizador.
export function ligarMarcas({ curso, aula, rd }) {
  let raiz = null, pg = 0, sel = null, tmr;
  rd.insertAdjacentHTML('beforeend', `
    <div class="selbar" id="selbar" hidden>
      ${Object.keys(CORES).map(c => `<button class="cor" data-cor="${c}" style="background:${CORES[c]}" aria-label="Marcar: ${NOME_COR[c]}"></button>`).join('')}
      <button class="selnota" id="selnota">📝 Nota</button>
    </div>
    <div class="indice notaed" id="notaed" hidden></div>`);
  const selbar = rd.querySelector('#selbar'), ed = rd.querySelector('#notaed');
  rd.addEventListener('scroll', () => { if (rd.scrollTop) rd.scrollTop = 0; });
  const temSel = () => { const s = getSelection(); return s && !s.isCollapsed && s.toString().trim().length > 0; };
  const ler = () => {
    const s = getSelection(); if (!raiz || !s || s.isCollapsed || !raiz.contains(s.anchorNode) || !raiz.contains(s.focusNode)) return null;
    const r = s.getRangeAt(0), ini = offsetDe(raiz, r.startContainer, r.startOffset), fim = offsetDe(raiz, r.endContainer, r.endOffset);
    const texto = r.toString().replace(/\s+/g, ' ').trim();
    return fim > ini && texto ? { ancora: { ini, fim }, texto: texto.slice(0, 500) } : null;
  };
  const onSel = () => {
    const s = ler();
    if (s) { sel = s; clearTimeout(tmr); selbar.hidden = false; }
    else { clearTimeout(tmr); tmr = setTimeout(() => { selbar.hidden = true; }, 350); }
  };
  document.addEventListener('selectionchange', onSel);

  const criar = (cor, comNota) => {
    const s = ler() || sel; sel = null; selbar.hidden = true;
    if (!s) return;
    const m = { id: 'n' + Date.now().toString(36), aula: aula.id, aulaTitulo: aula.titulo, pg, ancora: s.ancora, texto: s.texto, cor, nota: '', data: new Date().toISOString() };
    gravar(curso.id, [...lerNotas(curso.id), m]);
    getSelection().removeAllRanges();
    envolver(raiz, m);
    if (comNota) abrir(m.id);
  };
  selbar.querySelectorAll('.cor').forEach(b => b.onclick = () => criar(b.dataset.cor));
  selbar.querySelector('#selnota').onclick = () => criar('amarelo', true);

  const desenharLivre = () => {
    raiz?.parentNode?.querySelector('.notalivre')?.remove();
    const n = lerNotas(curso.id).find(x => x.aula === aula.id && x.pg === pg && !x.ancora);
    if (!n || !raiz) return;
    raiz.insertAdjacentHTML('afterend', `<div class="notalivre" data-id="${n.id}"><b>📝 Minha anotação</b><p>${esc(n.nota).replace(/\n/g, '<br>')}</p></div>`);
    raiz.parentNode.querySelector('.notalivre').onclick = () => abrir(n.id);
  };

  function abrir(id) {
    const m = lerNotas(curso.id).find(x => x.id === id); if (!m) return;
    let cor = m.cor;
    ed.innerHTML = `<div class="ih"><b>${m.ancora ? 'Trecho marcado' : 'Anotação desta tela'}</b><button class="ic" id="nfx" aria-label="Fechar">✕</button></div>
      ${m.ancora ? `<blockquote>${esc(m.texto)}</blockquote>
      <div class="cores">${Object.keys(CORES).map(c => `<button class="cor ${c === m.cor ? 'on' : ''}" data-cor="${c}" style="background:${CORES[c]}"></button><small>${NOME_COR[c]}</small>`).join('')}</div>` : ''}
      <textarea id="ntx" rows="5" placeholder="Escreva com suas palavras o que entendeu, uma dúvida, um exemplo do trabalho…">${esc(m.nota)}</textarea>
      <div class="acoes"><button class="btn ghost" id="ndel">Excluir</button><button class="btn" id="nsv">Salvar</button></div>`;
    ed.hidden = false;
    ed.querySelectorAll('.cor').forEach(b => b.onclick = () => { cor = b.dataset.cor; ed.querySelectorAll('.cor').forEach(x => x.classList.toggle('on', x === b)); });
    ed.querySelector('#nfx').onclick = () => { ed.hidden = true; if (!m.ancora && !m.nota) gravar(curso.id, lerNotas(curso.id).filter(k => k.id !== id)); };
    ed.querySelector('#nsv').onclick = () => {
      const ms = lerNotas(curso.id), x = ms.find(k => k.id === id); if (!x) return;
      x.cor = cor; x.nota = ed.querySelector('#ntx').value.trim();
      const lista = !x.ancora && !x.nota ? ms.filter(k => k.id !== id) : ms;
      gravar(curso.id, lista); ed.hidden = true; repintar();
    };
    ed.querySelector('#ndel').onclick = () => {
      if (!confirm('Excluir esta anotação?')) return;
      gravar(curso.id, lerNotas(curso.id).filter(k => k.id !== id)); ed.hidden = true; repintar();
    };
    setTimeout(() => ed.querySelector('#ntx')?.focus({ preventScroll: true }), 50);
  }

  function repintar() {
    if (!raiz) return;
    raiz.querySelectorAll('mark.mk').forEach(k => k.replaceWith(...k.childNodes)); raiz.normalize();
    lerNotas(curso.id).filter(m => m.aula === aula.id && m.pg === pg && m.ancora).sort((a, b) => b.ancora.ini - a.ancora.ini).forEach(m => { try { envolver(raiz, m); } catch {} });
    desenharLivre();
  }

  return {
    // chamado depois que a tela foi desenhada (e os diagramas também)
    tela(el, n) {
      raiz = el; pg = n; selbar.hidden = true; ed.hidden = true;
      if (!el) return;
      repintar();
      el.onclick = e => { const mk = e.target.closest('mark.mk'); if (mk && !temSel()) { e.stopPropagation(); abrir(mk.dataset.id); } };
    },
    notaLivre() {
      const ms = lerNotas(curso.id);
      let n = ms.find(x => x.aula === aula.id && x.pg === pg && !x.ancora);
      if (!n) { n = { id: 'n' + Date.now().toString(36), aula: aula.id, aulaTitulo: aula.titulo, pg, ancora: null, texto: '', cor: 'amarelo', nota: '', data: new Date().toISOString() }; gravar(curso.id, [...ms, n]); }
      abrir(n.id);
    },
    temSel,
    daAula: () => lerNotas(curso.id).filter(m => m.aula === aula.id).sort((a, b) => a.pg - b.pg || (a.ancora?.ini ?? 1e9) - (b.ancora?.ini ?? 1e9)),
    destruir() { document.removeEventListener('selectionchange', onSel); },
  };
}

// Lista "Minhas anotações" do curso (HTML)
export function htmlNotas(curso, notas) {
  if (!notas.length) return '<p class="empty">Nenhuma anotação ainda.<br>Na aula, selecione um trecho para marcar, ou toque em ✎ para anotar a tela.</p>';
  const ordem = Object.fromEntries(curso.aulas.map((a, i) => [a.id, i]));
  const grupos = {};
  notas.forEach(n => (grupos[n.aula] = grupos[n.aula] || []).push(n));
  return Object.keys(grupos).sort((a, b) => (ordem[a] ?? 99) - (ordem[b] ?? 99)).map(aid => {
    const a = curso.aulas[ordem[aid]];
    return `<h3 class="ngrupo">Aula ${(ordem[aid] ?? 0) + 1} · ${esc(a?.titulo || grupos[aid][0].aulaTitulo || '')}</h3>
      <ul class="mklist">${grupos[aid].sort((x, y) => x.pg - y.pg).map(n => `<li><button data-aula="${aid}" data-pg="${n.pg}"><i style="background:${CORES[n.cor] || CORES.amarelo}"></i><span>
        ${n.ancora ? `<q>${esc(n.texto)}</q>` : '<q class="livre">Anotação da tela</q>'}${n.nota ? `<em>📝 ${esc(n.nota)}</em>` : ''}<small>Tela ${n.pg + 1}${n.ancora ? ' · ' + NOME_COR[n.cor] : ''}</small></span></button></li>`).join('')}</ul>`;
  }).join('');
}

export function textoNotas(curso, notas) {
  const ordem = Object.fromEntries(curso.aulas.map((a, i) => [a.id, i]));
  return `Minhas anotações — ${curso.titulo}\n\n` + [...notas].sort((a, b) => (ordem[a.aula] ?? 99) - (ordem[b.aula] ?? 99) || a.pg - b.pg).map(n =>
    `[Aula ${(ordem[n.aula] ?? 0) + 1}, tela ${n.pg + 1}]${n.ancora ? ` (${NOME_COR[n.cor]}) "${n.texto}"` : ''}${n.nota ? `\n→ ${n.nota}` : ''}`).join('\n\n');
}
