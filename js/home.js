import { app, esc, go, getMetas, pushBack, prefs, applyPrefs } from './app.js';
import { masc } from './mascote.js';
import { preencherCapas, capaProvisoria, tituloLimpo } from './capas.js';
import { openReader } from './reader.js';
import { showCurso, pctCurso } from './course.js';
import { user, login, logout, fraseDoDia, nomeUsuario, dadosPainel, lerMetas, salvarMetas, hojeISO } from './cloud.js';

const saud = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
const dataLonga = () => { const s = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return s[0].toUpperCase() + s.slice(1); };
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`;

function sequencia(dias) {
  // dia conta com 5 min ou mais de leitura/estudo; hoje ainda em aberto não quebra a sequência
  let n = 0, d = new Date();
  const tot = k => (dias[k]?.l || 0) + (dias[k]?.e || 0);
  if (tot(hojeISO(d)) < 5) d = new Date(d - 864e5);
  while (tot(hojeISO(d)) >= 5) { n++; d = new Date(d - 864e5); }
  return n;
}

function melhorSequencia(dias) {
  const ks = Object.keys(dias).filter(k => (dias[k].l || 0) + (dias[k].e || 0) >= 5).sort();
  let best = 0, run = 0, prev = null;
  for (const k of ks) { run = prev && (new Date(k) - new Date(prev)) === 864e5 ? run + 1 : 1; best = Math.max(best, run); prev = k; }
  return best;
}
function poseInicio(minHoje, meta) {
  // poses em alta resolução (fichas do personagem)
  if (minHoje > 0 && minHoje < meta) return 'folix-hero-lendo';
  return new Date().getHours() >= 21 ? 'folix-hero-em-pe' : 'folix-hero-acenando';
}
function manchete(minHoje, meta, seq) {
  if (minHoje >= meta) return ['Meta batida hoje', `Você cumpriu os ${meta} min do dia. Mais uma página ou uma tela de estudo sempre conta.`];
  if (seq >= 3) return [`${seq} dias seguidos`, 'Constância é o que transforma leitura em conhecimento. Não quebre a corrente hoje.'];
  if (minHoje > 0) return ['Bom começo', `Faltam ${Math.ceil(meta - minHoje)} min para a meta de hoje.`];
  return ['Vamos começar?', 'Alguns minutos de leitura ou de estudo já contam para a sua sequência.'];
}

export async function showHome() {
  app.innerHTML = `<section class="page home"><p class="sub">Carregando…</p></section>`;
  const [frase, nome, metas] = await Promise.all([fraseDoDia(), nomeUsuario(), lerMetas()]);
  const locais = getMetas();
  const dados = await dadosPainel(locais);
  const cursosIdx = await fetch('courses/index.json').then(r => r.json()).catch(() => []);
  const cursos = (await Promise.all(cursosIdx.map(c => fetch(`courses/${c.id}/curso.json`).then(r => r.json()).catch(() => null)))).filter(Boolean);

  const hoje = dados.dias[hojeISO()] || { l: 0, e: 0 };
  const minHoje = hoje.l + hoje.e, pctMeta = Math.min(1, minHoje / (metas.min_dia || 20));
  const seq = sequencia(dados.dias);
  const semana = [...Array(7)].map((_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5), k = hojeISO(d); return { k, d, l: dados.dias[k]?.l || 0, e: dados.dias[k]?.e || 0 }; });
  const maxS = Math.max(metas.min_dia || 20, ...semana.map(s => s.l + s.e));
  const totalSemana = semana.reduce((s, x) => s + x.l + x.e, 0);

  const lendo = dados.livros.filter(b => (b.pct || 0) < 0.98);
  const lidos = dados.livros.filter(b => (b.pct || 0) >= 0.98);
  const mes = hojeISO().slice(0, 7);
  const lidosMes = lidos.filter(b => (b.concluido_em || '').slice(0, 7) === mes).length;
  const ultimo = [...locais].sort((a, b) => (b.opened || 0) - (a.opened || 0)).find(b => (b.pct || 0) < 0.98 && b.opened);

  const notasCurso = id => dados.quiz.filter(q => q.curso_id === id).map(q => q.acertos / q.total);

  const [tit, subt] = manchete(minHoje, metas.min_dia || 20, seq);
  app.innerHTML = `<section class="page home">
    <div class="hero">
      <img class="h-claro" src="img/hero.webp" alt=""><img class="h-escuro" src="img/hero-escuro.webp" alt="">
      <div class="topo">
        <div><p class="sub" style="margin:0">${dataLonga()}</p>
        <h1 style="margin:2px 0 0;font-size:24px">${saud()}${nome ? ', ' + esc(nome) : ''}</h1></div>
        <div class="chips"><button class="chip tema" id="tema" aria-label="Alternar tema claro/escuro">${document.body.dataset.theme === 'escuro' ? '☀️' : '🌙'}</button><button class="chip" id="conta">${user ? '☁️ Sincronizado' : 'Entrar'}</button></div>
      </div>
    </div>
    <div class="balao"><button class="mascote-vivo" id="mvivo" aria-label="Fólix">${poseInicio(minHoje, metas.min_dia || 20) === 'folix-hero-acenando' ? '<img class="masc vivo" src="img/mascote/folix-vivo.webp" alt="">' : masc(poseInicio(minHoje, metas.min_dia || 20))}</button><div><h2 class="manchete">${tit}</h2><p>${subt}</p></div></div>

    <div class="stats">
      <div><b>${Math.round(minHoje)}</b><small>min hoje</small></div>
      <div><b>${seq}</b><small>sequência</small></div>
      <div><b>${melhorSequencia(dados.dias)}</b><small>recorde</small></div>
    </div>
    <div class="card">
      <div class="ch"><b>Meta do dia</b><small>${Math.round(minHoje)} de ${metas.min_dia} min${pctMeta >= 1 ? ' · ✓' : ''}</small></div>
      <div class="bar big" style="margin:0"><i style="width:${pctMeta * 100}%"></i></div>
    </div>

    ${frase ? `<figure class="frase"><div class="fq">“</div><blockquote>${esc(frase.texto)}</blockquote>
      <figcaption>— ${esc(frase.autor)}${frase.obra ? `<span> · ${esc(frase.obra)}</span>` : ''}</figcaption></figure>` : ''}

    <div class="card">
      <div class="ch"><b>Últimos 7 dias</b><small>${fmtMin(totalSemana)}</small></div>
      <div class="barras">${semana.map(s => `<div class="col" title="${fmtMin(s.l + s.e)}">
        <div class="pilha" style="height:${((s.l + s.e) / maxS) * 100}%"><i class="e" style="flex:${s.e}"></i><i class="l" style="flex:${s.l}"></i></div></div>`).join('')}
        <div class="meta-linha" style="bottom:${((metas.min_dia || 20) / maxS) * 100}%"></div>
      </div>
      <div class="dias">${semana.map(s => `<small>${s.d.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3)}</small>`).join('')}</div>
      <div class="leg"><span><i class="l"></i>Leitura</span><span><i class="e"></i>Estudo</span><span>— meta diária</span></div>
    </div>

    ${ultimo ? `<button class="card continuar" id="cont"><div class="capa mini" data-capa="${ultimo.id}" style="background-image:${capaProvisoria(tituloLimpo(ultimo.title))}"></div>
      <div class="ct"><small>Continuar lendo</small><b class="mao">${esc(tituloLimpo(ultimo.title))}</b>
      <span class="bar"><i style="width:${(ultimo.pct || 0) * 100}%"></i></span><small>${Math.round((ultimo.pct || 0) * 100)}% lido · toque para abrir</small></div></button>` : ''}

    <div class="card">
      <div class="ch"><b>📚 Livros</b><small>${lidosMes}/${metas.livros_mes} concluído(s) este mês</small></div>
      <div class="bar"><i style="width:${Math.min(1, lidosMes / (metas.livros_mes || 1)) * 100}%"></i></div>
      ${lendo.length ? lendo.slice(0, 6).map(b => `<div class="linha"><span>${esc(tituloLimpo(b.titulo))}</span><span class="pct">${Math.round((b.pct || 0) * 100)}%</span>
        <span class="bar fina"><i style="width:${(b.pct || 0) * 100}%"></i></span></div>`).join('') : '<p class="sub">Nenhum livro em andamento.</p>'}
      ${lidos.length ? `<p class="sub" style="margin:10px 0 0">✓ ${lidos.length} livro(s) concluído(s) no total</p>` : ''}
    </div>

    <div class="card">
      <div class="ch"><b>🎓 Cursos</b></div>
      ${cursos.map(c => {
        const p = pctCurso(c, dados.cursos), n = notasCurso(c.id);
        const media = n.length ? Math.round(n.reduce((s, x) => s + x, 0) / n.length * 100) : null;
        const evol = n.length >= 2 ? Math.round((n[n.length - 1] - n[0]) * 100) : null;
        return `<button class="linha curso" data-id="${c.id}"><span>${c.icone} ${esc(c.titulo)}</span><span class="pct">${Math.round(p * 100)}%</span>
          <span class="bar fina"><i style="width:${p * 100}%"></i></span>
          <small>${n.length ? `${n.length} questionário(s) · média ${media}%${evol != null ? ` · evolução ${evol >= 0 ? '+' : ''}${evol} p.p.` : ''}` : 'Nenhum questionário ainda'}</small>
          ${n.length >= 2 ? `<span class="spark">${n.slice(-12).map(x => `<i style="height:${Math.max(8, x * 100)}%"></i>`).join('')}</span>` : ''}</button>`;
      }).join('')}
    </div>

    <div class="card" id="metas">
      <div class="ch"><b>🎯 Metas</b><button class="link" id="edm">Editar</button></div>
      <p class="sub" style="margin:0">${metas.min_dia} min de leitura/estudo por dia · ${metas.livros_mes} livro(s) por mês</p>
    </div>
    ${!user ? `<p class="sub" style="text-align:center;font-size:13px">Sem login, o progresso fica só neste aparelho. Entre com a mesma conta do Rotina+ para sincronizar.</p>` : ''}
  </section>`;

  if (ultimo) preencherCapas(app, [ultimo]);
  const mv = document.getElementById('mvivo'); mv.onclick = () => { mv.classList.remove('pula'); void mv.offsetWidth; mv.classList.add('pula'); };
  document.getElementById('tema').onclick = () => { prefs.theme = prefs.theme === 'escuro' ? 'claro' : 'escuro'; applyPrefs(); showHome(); };
  document.getElementById('conta').onclick = async () => {
    if (!user) return login();
    if (confirm('Sair da conta neste aparelho? (vale também para o Rotina+)')) { await logout(); showHome(); }
  };
  const ct = document.getElementById('cont'); if (ct) ct.onclick = () => openReader(ultimo.id);
  document.querySelectorAll('.curso').forEach(b => b.onclick = () => { go('estudos', true); pushBack(() => go('inicio')); showCurso(b.dataset.id); });
  document.getElementById('edm').onclick = () => {
    const box = document.getElementById('metas');
    box.innerHTML = `<div class="ch"><b>🎯 Metas</b></div>
      <div class="row"><label>Min/dia</label><input type="number" id="m1" min="5" max="600" step="5" value="${metas.min_dia}"></div>
      <div class="row"><label>Livros/mês</label><input type="number" id="m2" min="0" max="30" value="${metas.livros_mes}"></div>
      <p style="text-align:right"><button class="btn" id="svm">Salvar</button></p>`;
    document.getElementById('svm').onclick = async () => {
      await salvarMetas({ min_dia: Math.max(5, +document.getElementById('m1').value || 20), livros_mes: Math.max(0, +document.getElementById('m2').value || 0) });
      showHome();
    };
  };
}
