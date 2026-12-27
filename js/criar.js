// Criar curso com IA: monta o prompt para o Gemini (compartilhar/copiar)
// e importa a resposta (colada ou de arquivo .md/.txt) como um curso do Fólio.
import { app, esc, voltar } from './app.js';
import { ls } from './db.js';
import { aviso } from './mascote.js';
import { salvarImportado } from './cursos.js';
import { compartilharTexto, copiarTexto, lerAreaTransferencia, abrirExterno } from './nativo.js';

// ---------- Prompt ----------
export function montarPrompt(f) {
  return `Você é um professor e designer instrucional. Crie um CURSO COMPLETO em português do Brasil para o meu app de estudos (Fólio).

TEMA: ${f.tema}
NÍVEL: ${f.nivel}
PÚBLICO: ${f.publico || 'adulto, aprende melhor com exemplos práticos'}
NÚMERO DE AULAS: ${f.aulas}
TELAS POR AULA: entre 6 e 10 (uma tela = o que cabe em uma tela de celular)
${f.objetivo ? `OBJETIVO / O QUE NÃO PODE FALTAR: ${f.objetivo}\n` : ''}${f.fonte ? `BASEIE-SE EM: ${f.fonte}\n` : ''}
REGRAS DE FORMATO (obrigatórias, o app lê automaticamente):
1. NÃO coloque a resposta dentro de bloco de código. Escreva em texto normal (markdown).
2. Use exatamente os marcadores abaixo, cada um sozinho na linha, começando com @@.
3. Comece com:
@@CURSO
Título: (nome do curso)
Subtítulo: (uma frase)
Ícone: (um único emoji)
Fonte: (normas, livros ou referências usadas)
Aviso: (cuidado importante, se houver; senão deixe vazio)
4. Para cada aula:
@@AULA: (título da aula)
Resumo: (uma frase)
Depois o conteúdo. Separe cada tela com uma linha contendo só @@TELA
- A 1ª tela é a abertura: objetivos da aula em lista.
- Cada tela começa com um título "## Título da tela".
- Use parágrafos curtos, listas, tabelas markdown e **negrito** nos termos-chave.
- Caixas de destaque (abrir com :::tipo e fechar com :::), tipos: conceito, dica, atencao, exemplo, norma, resumo. Exemplo:
:::dica
Texto da dica.
:::
- Fluxogramas simples podem ir em bloco mermaid (flowchart TD), no máximo 1 por tela.
- A última tela é um resumo (:::resumo).
5. Depois do conteúdo de cada aula, o questionário com 5 perguntas:
@@QUIZ
?? (pergunta)
a) (opção)
b) (opção)
c) (opção)
d) (opção)
Resposta: (letra correta)
Explicação: (por que está certa, 1 ou 2 frases)
6. No final do curso, a prova final com 10 perguntas no mesmo formato, depois de:
@@PROVA
7. Termine com a linha @@FIM
8. Se o curso não couber em uma resposta, pare ao final de uma aula, escreva @@CONTINUA e espere eu dizer "continue". Não repita o que já foi enviado.

QUALIDADE: conteúdo correto e atual, explicações do simples para o complexo, exemplos do dia a dia e de campo, sem enrolação. Não invente números de normas ou valores; se não tiver certeza, diga que deve ser conferido na fonte.`;
}

// ---------- Leitura da resposta ----------
const limpaMarca = l => l.replace(/^[\s*#_>`]+/, '').replace(/[\s*_`]+$/, '');
const slug = s => (s || 'curso').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'curso';

function lerQuiz(linhas) {
  const qs = []; let q = null;
  const fecha = () => { if (q) qs.push(q); q = null; };
  for (const bruta of linhas) {
    const l = limpaMarca(bruta.replace(/\\/g, ''));
    let m;
    if ((m = l.match(/^\?\?\s*(?:\d+[.)]\s*)?(.+)/)) || (m = l.match(/^(?:pergunta\s*)?\d+[.)]\s+(.+\?)$/i))) { fecha(); q = { p: m[1].trim(), op: [], c: -1, exp: '' }; continue; }
    if (!q) continue;
    if ((m = l.match(/^([a-dA-D])[).]\s*(.+)/))) { q.op['abcd'.indexOf(m[1].toLowerCase())] = m[2].trim(); continue; }
    if ((m = l.match(/^(?:resposta|correta|gabarito)\s*(?:correta)?\s*[:=-]\s*\(?([a-dA-D])\b/i))) { q.c = 'abcd'.indexOf(m[1].toLowerCase()); continue; }
    if ((m = l.match(/^explica[cç][aã]o\s*[:=-]\s*(.*)/i))) { q.exp = m[1].trim(); continue; }
    if (q.exp && l) q.exp += ' ' + l;
  }
  fecha();
  return qs.filter(q => q.op.filter(Boolean).length === 4 && q.c >= 0);
}

export function lerCursoDeTexto(txt) {
  const L = txt.replace(/\r/g, '').replace(/\u00a0/g, ' ').split('\n');
  const curso = { titulo: '', subtitulo: '', icone: '📘', fonte: '', aviso: '' };
  const aulas = []; let prova = null, sec = null, cur = null, alvo = null, cerca = false;
  const avisos = [];
  for (const bruta of L) {
    if (/^\s*```/.test(bruta)) cerca = !cerca;
    const l = cerca ? '' : limpaMarca(bruta);
    let m;
    if (!cerca && /^@@\s*CURSO\b/i.test(l)) { sec = 'curso'; continue; }
    if (!cerca && (m = l.match(/^@@\s*AULA\s*\d*\s*[:—–-]?\s*(.*)$/i))) {
      cur = { titulo: m[1].replace(/^aula\s*\d+\s*[:—–-]\s*/i, '').trim() || `Aula ${aulas.length + 1}`, resumo: '', corpo: [], quiz: [] };
      aulas.push(cur); sec = 'aula'; alvo = cur.corpo; continue;
    }
    if (!cerca && /^@@\s*TELA\b/i.test(l)) { if (sec === 'aula') alvo.push('==='); continue; }
    if (!cerca && /^@@\s*QUIZ\b/i.test(l)) { if (cur) { sec = 'quiz'; alvo = cur.quiz; } continue; }
    if (!cerca && /^@@\s*PROVA\b/i.test(l)) { prova = []; sec = 'prova'; alvo = prova; continue; }
    if (!cerca && /^@@\s*(FIM|CONTINUA)\b/i.test(l)) { sec = null; continue; }
    if (!sec) continue;
    if (sec === 'curso') {
      if ((m = l.match(/^(t[ií]tulo|subt[ií]tulo|[ií]cone|fonte|aviso)\s*:\s*(.*)$/i))) {
        const k = { t: 'titulo', s: 'subtitulo', i: 'icone', f: 'fonte', a: 'aviso' }[m[1][0].toLowerCase().replace('í', 'i')];
        curso[k] = m[2].trim();
      }
      continue;
    }
    if (sec === 'aula' && !cur.resumo && !cur.corpo.length && (m = l.match(/^resumo\s*:\s*(.*)$/i))) { cur.resumo = m[1].trim(); continue; }
    alvo.push(sec === 'aula' ? bruta.replace(/^\\(=+)\s*$/, '$1').replace(/\\([*_#>\-|:])/g, '$1') : bruta);
  }
  if (!curso.titulo) avisos.push('Não achei o título do curso (linha "Título:" depois de @@CURSO).');
  const icone = [...(curso.icone || '📘')].slice(0, 2).join('');
  const id = 'imp-' + slug(curso.titulo) + '-' + Date.now().toString(36).slice(-4);
  const textos = {}, lista = [];
  aulas.forEach((a, i) => {
    const corpo = a.corpo.join('\n').replace(/^\s*===\s*\n/, '').trim();
    const quiz = lerQuiz(a.quiz);
    if (!corpo) avisos.push(`A aula ${i + 1} está sem conteúdo.`);
    if (quiz.length < a.quiz.filter(x => /\?\?/.test(x)).length) avisos.push(`Aula ${i + 1}: algumas perguntas ficaram sem resposta ou sem as 4 opções e foram ignoradas.`);
    const aid = 'aula-' + String(i + 1).padStart(2, '0');
    textos[aid] = `# ${a.titulo}\n\n${corpo}\n\n\`\`\`quiz\n${JSON.stringify(quiz)}\n\`\`\`\n`;
    lista.push({ id: aid, titulo: a.titulo, resumo: a.resumo, arquivo: 'imp', perguntas: quiz.length });
  });
  if (!aulas.length) avisos.push('Nenhuma aula encontrada (cada aula começa com @@AULA).');
  const provaQ = prova ? lerQuiz(prova) : [];
  if (!provaQ.length && aulas.length) avisos.push('Sem prova final: vou montar uma com as perguntas das aulas.');
  const final = provaQ.length ? provaQ : Object.values(textos).flatMap(t => JSON.parse(t.match(/```quiz\n([\s\S]*?)\n```/)[1])).slice(0, 15);
  return {
    curso: { id, icone, titulo: curso.titulo || 'Curso importado', subtitulo: curso.subtitulo || '', fonte: curso.fonte, aviso: curso.aviso, aulas: lista, prova: final, importado_em: new Date().toISOString() },
    aulas: textos, avisos, ok: !!aulas.length,
  };
}

// ---------- Telas ----------
const NIVEIS = ['Iniciante (do zero)', 'Intermediário', 'Avançado'];

export function showCriar(aba = ls.get('criarAba', 'prompt')) {
  ls.set('criarAba', aba);
  document.body.classList.remove('reading');
  window.scrollTo(0, 0);
  const f = ls.get('criarForm', { tema: '', nivel: NIVEIS[0], aulas: 8, publico: '', objetivo: '', fonte: '' });
  app.innerHTML = `<section class="page criar">
    <button class="back" id="bk">← Estudos</button>
    <h1 style="margin:4px 0 2px">Criar curso com IA</h1>
    <p class="sub" style="margin-top:0">Gere no Gemini e traga para cá. Ou mande o material no chat do Claude, que eu monto para você.</p>
    <div class="seg abas"><button data-a="prompt" class="${aba === 'prompt' ? 'on' : ''}">1 · Montar o prompt</button><button data-a="importar" class="${aba === 'importar' ? 'on' : ''}">2 · Importar a resposta</button></div>
    <div id="corpo"></div>
  </section>`;
  document.getElementById('bk').onclick = voltar;
  app.querySelectorAll('.abas button').forEach(b => b.onclick = () => showCriar(b.dataset.a));
  const corpo = document.getElementById('corpo');

  if (aba === 'prompt') {
    corpo.innerHTML = `<div class="form">
      <label>Tema do curso *<input id="f-tema" value="${esc(f.tema)}" placeholder="Ex.: Hidráulica de escavadeiras"></label>
      <label>Nível<select id="f-nivel">${NIVEIS.map(n => `<option ${n === f.nivel ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Número de aulas<input id="f-aulas" type="number" min="2" max="20" value="${f.aulas}"></label>
      <label>Para quem é<input id="f-publico" value="${esc(f.publico)}" placeholder="Ex.: mecânicos e técnicos de manutenção"></label>
      <label>O que não pode faltar<textarea id="f-objetivo" rows="3" placeholder="Tópicos, exemplos de campo, foco prático…">${esc(f.objetivo)}</textarea></label>
      <label>Basear em (opcional)<input id="f-fonte" value="${esc(f.fonte)}" placeholder="Norma, livro, manual do fabricante…"></label>
    </div>
    <div class="passos"><b>Como usar</b><ol>
      <li>Preencha e toque em <b>Enviar para o Gemini</b> (ou copie e cole lá).</li>
      <li>Se o Gemini parar no meio, escreva <i>continue</i>.</li>
      <li>Em cada resposta, toque no botão <b>Copiar</b> do Gemini e cole na aba <b>2 · Importar</b>.</li>
    </ol></div>
    <p class="botoes"><button class="btn" id="share">Enviar para o Gemini</button> <button class="btn ghost" id="copy">Copiar prompt</button></p>
    <details class="ver"><summary>Ver o prompt</summary><pre id="pv"></pre></details>`;
    const ler = () => {
      const v = id => document.getElementById('f-' + id).value.trim();
      const n = { tema: v('tema'), nivel: v('nivel'), aulas: Math.max(2, Math.min(20, +v('aulas') || 8)), publico: v('publico'), objetivo: v('objetivo'), fonte: v('fonte') };
      ls.set('criarForm', n);
      document.getElementById('pv').textContent = montarPrompt(n);
      return n;
    };
    corpo.querySelectorAll('input,select,textarea').forEach(e => e.oninput = ler);
    ler();
    const pronto = () => { const n = ler(); if (!n.tema) { aviso('', 'Falta o tema', 'Escreva o tema do curso antes.'); return null; } return montarPrompt(n); };
    document.getElementById('share').onclick = async () => {
      const t = pronto(); if (!t) return;
      if (await compartilharTexto('Prompt de curso', t)) return;
      await copiar(t); abrirExterno('https://gemini.google.com/app');
    };
    document.getElementById('copy').onclick = async () => { const t = pronto(); if (t) await copiar(t); };
    return;
  }

  // importar
  const rasc = ls.get('criarRascunho', '');
  corpo.innerHTML = `<p class="sub">Cole aqui a resposta do Gemini. Se vieram várias partes, cole uma depois da outra (o texto vai se juntando).</p>
    <textarea id="txt" class="colar" rows="10" placeholder="@@CURSO&#10;Título: …">${esc(rasc)}</textarea>
    <p class="botoes"><button class="btn ghost" id="colar">📋 Colar ${rasc ? 'mais uma parte' : ''}</button> <button class="btn ghost" id="arq">📄 Abrir arquivo</button> <button class="btn ghost" id="limpa">Limpar</button></p>
    <input type="file" id="arqin" accept=".md,.txt,text/plain,text/markdown" hidden>
    <div id="prev"></div>`;
  const txt = document.getElementById('txt'), prev = document.getElementById('prev');
  const analisar = () => {
    ls.set('criarRascunho', txt.value);
    if (!txt.value.trim()) { prev.innerHTML = ''; return; }
    const r = lerCursoDeTexto(txt.value);
    const nq = r.curso.aulas.reduce((s, a) => s + a.perguntas, 0);
    prev.innerHTML = `<div class="previa ${r.ok ? '' : 'erro'}">
      <div class="pt"><span class="em">${esc(r.curso.icone)}</span><div><b>${esc(r.curso.titulo)}</b><small>${esc(r.curso.subtitulo)}</small></div></div>
      <p>${r.curso.aulas.length} aula(s) · ${nq} pergunta(s) nos questionários · prova final com ${r.curso.prova.length}</p>
      ${r.curso.aulas.length ? `<ol>${r.curso.aulas.map(a => `<li>${esc(a.titulo)} <small>(${a.perguntas} perg.)</small></li>`).join('')}</ol>` : ''}
      ${r.avisos.length ? `<ul class="avs">${r.avisos.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
      ${/@@\s*CONTINUA/i.test(txt.value) && !/@@\s*FIM/i.test(txt.value) ? '<p class="avs">Parece que ainda falta parte do curso: peça "continue" no Gemini e cole a continuação aqui embaixo.</p>' : ''}
      ${r.ok ? '<p class="botoes"><button class="btn" id="salvar">Salvar curso em Estudos</button></p>' : ''}
    </div>`;
    const s = document.getElementById('salvar');
    if (s) s.onclick = async () => {
      await salvarImportado(r.curso, r.aulas);
      ls.set('criarRascunho', '');
      aviso('', 'Curso salvo!', `"${r.curso.titulo}" já está na aba Estudos.`);
      voltar();
    };
  };
  txt.oninput = analisar;
  document.getElementById('colar').onclick = async () => {
    try {
      const t = await lerAreaTransferencia();
      if (!t) return;
      txt.value = txt.value.trim() ? txt.value.replace(/\s*$/, '\n\n') + t : t;
      analisar(); txt.scrollTop = txt.scrollHeight;
    } catch { txt.focus(); aviso('', 'Cole manualmente', 'Toque e segure na caixa de texto e escolha Colar.'); }
  };
  document.getElementById('limpa').onclick = () => { if (!txt.value || confirm('Apagar o texto colado?')) { txt.value = ''; analisar(); } };
  const arqin = document.getElementById('arqin');
  document.getElementById('arq').onclick = () => arqin.click();
  arqin.onchange = async () => { const fl = arqin.files[0]; if (!fl) return; txt.value = await fl.text(); analisar(); };
  analisar();
}

async function copiar(t) {
  try { await copiarTexto(t); aviso('', 'Prompt copiado', 'Abra o Gemini e cole na conversa.'); }
  catch { aviso('', 'Não consegui copiar', 'Abra "Ver o prompt" e copie manualmente.'); }
}

