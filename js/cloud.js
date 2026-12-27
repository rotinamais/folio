// Conta compartilhada com o Rotina+ (mesmo endereço = mesma sessão do Supabase)
// e registro de progresso: local sempre, nuvem quando houver login.
import { ls } from './db.js';
import { nativo, googleNativo, googleSairNativo } from './nativo.js';

const URL_SB = 'https://leagabhainbetyfsvhwv.supabase.co';
const KEY = 'sb_publishable_7_YMsO1EItxdZWrfH2TIhw_v2U8Nvdb';

// Chaves novas do Supabase não são JWT: não podem ir como "Bearer" (mesma regra do Rotina+).
const sbFetch = (input, init = {}) => {
  const h = new Headers(init.headers || {});
  if (h.get('Authorization') === `Bearer ${KEY}`) h.delete('Authorization');
  h.set('apikey', KEY);
  return fetch(input, { ...init, headers: h });
};

export const sb = window.supabase?.createClient(URL_SB, KEY, {
  global: { fetch: sbFetch },
  auth: { persistSession: true, autoRefreshToken: true },
}) || null;

export let user = null;
export async function initAuth() {
  if (!sb) return null;
  try {
    const s = (await sb.auth.getSession()).data.session;
    user = s?.user || null;
    // voltou da tela do Google com permissão do Drive: guarda o acesso (vale ~1 h)
    if (s?.provider_token && ls.get('pendDrive')) ls.set('driveToken', { t: s.provider_token, exp: Date.now() + 55 * 60000 });
  } catch { user = null; }
  sb.auth.onAuthStateChange((_e, s) => { user = s?.user || null; if (s?.provider_token && ls.get('pendDrive')) ls.set('driveToken', { t: s.provider_token, exp: Date.now() + 55 * 60000 }); });
  return user;
}
export async function login() {
  if (!sb) return;
  if (nativo) {
    const g = await googleNativo();
    const { data, error } = await sb.auth.signInWithIdToken({ provider: 'google', token: g.idToken, nonce: g.nonce });
    if (error) throw error;
    user = data.user; return user;
  }
  sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname.replace(/[^/]*$/, ''), queryParams: { prompt: 'select_account' } } });
}
export async function logout() { await sb?.auth.signOut(); if (nativo) await googleSairNativo(); user = null; ls.set('driveToken', null); }

const q = async (p) => { try { const r = await p; if (r.error) throw r.error; return r.data; } catch (e) { console.warn('[nuvem]', e.message || e); return null; } };

// ---------- Datas ----------
export const hojeISO = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
const diaDoAno = d => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);

// ---------- Frase do dia (a mesma do Rotina+) ----------
const FRASES_RESERVA = [
  { texto: 'Nós somos o que repetidamente fazemos. A excelência, portanto, não é um ato, mas um hábito.', autor: 'Will Durant', obra: 'A História da Filosofia' },
  { texto: 'O segredo de progredir é começar.', autor: 'Mark Twain' },
  { texto: 'Hábitos são os juros compostos do autoaperfeiçoamento.', autor: 'James Clear', obra: 'Hábitos Atômicos' },
  { texto: 'Não é que tenhamos pouco tempo, mas desperdiçamos muito.', autor: 'Sêneca', obra: 'Sobre a Brevidade da Vida' },
];
export async function fraseDoDia() {
  const d = new Date();
  const lista = user ? await q(sb.from('frases').select('texto,autor,obra,bio_autor').order('created_at')) : null;
  const arr = lista?.length ? lista : FRASES_RESERVA;
  return arr[diaDoAno(d) % arr.length];
}
export async function nomeUsuario() {
  if (!user) return null;
  const p = await q(sb.from('profiles').select('nome').eq('id', user.id).maybeSingle());
  return (p?.nome || user.user_metadata?.full_name || '').split(' ')[0] || null;
}

// ---------- Tempo de leitura/estudo ----------
const dias = () => ls.get('dias', {});
function somarLocal(tipo, min) {
  const d = dias(), k = hojeISO();
  d[k] = d[k] || { l: 0, e: 0 };
  d[k][tipo === 'estudo' ? 'e' : 'l'] += min;
  ls.set('dias', d);
  dispatchEvent(new CustomEvent('folio:minutos', { detail: { hoje: k, total: d[k].l + d[k].e } }));
}

let tick = null, ativo = null, acc = 0, ultimoToque = Date.now();
['touchstart', 'click', 'keydown', 'wheel', 'scroll'].forEach(ev => addEventListener(ev, () => ultimoToque = Date.now(), { passive: true, capture: true }));
async function descarregar() {
  if (!acc || !ativo) return;
  const min = acc, tipo = ativo; acc = 0;
  somarLocal(tipo, min);
  if (user) await q(sb.rpc('folio_somar_minutos', { p_dia: hojeISO(), p_tipo: tipo, p_min: min }));
}
export function iniciarTempo(tipo) {
  pararTempo(); ativo = tipo; ultimoToque = Date.now(); let n = 0;
  tick = setInterval(() => {
    // conta só com a tela visível e algum toque nos últimos 3 minutos
    if (document.visibilityState === 'visible' && Date.now() - ultimoToque < 180000) acc += 0.25;
    if (++n % 4 === 0) descarregar();
  }, 15000);
}
export function pararTempo() { if (tick) clearInterval(tick); tick = null; descarregar(); ativo = null; }
addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && descarregar());

// ---------- Livros ----------
export const chaveTitulo = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)|pdfdrive|\.(pdf|epub)$/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const filaLivro = {};
export function syncLivro(meta) {
  if (!user || !meta) return;
  clearTimeout(filaLivro[meta.id]);
  filaLivro[meta.id] = setTimeout(() => q(sb.from('folio_livros').upsert({
    user_id: user.id, livro_id: meta.id, titulo: meta.title, tipo: meta.type, pct: meta.pct || 0,
    concluido_em: (meta.pct || 0) >= 0.98 ? (meta.concluido || new Date().toISOString()) : null,
    atualizado_em: new Date().toISOString(),
  })), 4000);
}
export async function removerLivroNuvem(id) { if (user) await q(sb.from('folio_livros').delete().eq('livro_id', id)); }

// ---------- Cursos ----------
export const progressoCursos = () => ls.get('cursos', {});
export function salvarAula(cursoId, aulaId, pct) {
  const c = progressoCursos(); c[cursoId] = c[cursoId] || {};
  if (pct <= (c[cursoId][aulaId] || 0)) return;
  c[cursoId][aulaId] = pct; ls.set('cursos', c);
  if (user) q(sb.from('folio_cursos').upsert({ user_id: user.id, curso_id: cursoId, aulas: c[cursoId], atualizado_em: new Date().toISOString() }));
}
export function salvarQuiz(cursoId, aulaId, acertos, total) {
  const h = ls.get('quizHist', []); h.push({ curso_id: cursoId, aula_id: aulaId, acertos, total, feito_em: new Date().toISOString() });
  ls.set('quizHist', h.slice(-300));
  if (user) q(sb.from('folio_quiz').insert({ curso_id: cursoId, aula_id: aulaId, acertos, total }));
}

// Ao abrir com login: traz o progresso de outros aparelhos para este
export async function puxarNuvem(livrosLocais) {
  if (!user) return;
  livrosLocais.forEach(syncLivro);
  const [c, z] = await Promise.all([
    q(sb.from('folio_cursos').select('curso_id,aulas')),
    q(sb.from('folio_quiz').select('curso_id,aula_id,acertos,total,feito_em').order('feito_em')),
  ]);
  if (c) {
    const loc = progressoCursos();
    c.forEach(({ curso_id, aulas }) => {
      loc[curso_id] = loc[curso_id] || {};
      for (const [k, v] of Object.entries(aulas || {})) loc[curso_id][k] = Math.max(v, loc[curso_id][k] || 0);
    });
    ls.set('cursos', loc);
  }
  if (z) ls.set('quizHist', z.slice(-300));
}

// ---------- Metas ----------
export async function lerMetas() {
  const local = ls.get('metas', { min_dia: 20, livros_mes: 1 });
  if (!user) return local;
  const m = await q(sb.from('folio_metas').select('min_dia,livros_mes').maybeSingle());
  return m || local;
}
export async function salvarMetas(m) {
  ls.set('metas', m);
  if (user) await q(sb.from('folio_metas').upsert({ user_id: user.id, ...m, atualizado_em: new Date().toISOString() }));
}

// ---------- Dados do painel (nuvem se houver login; senão, o aparelho) ----------
export async function dadosPainel(livrosLocais) {
  const desde = hojeISO(new Date(Date.now() - 59 * 864e5));
  if (user) {
    const [d, l, c, z] = await Promise.all([
      q(sb.from('folio_dias').select('dia,min_leitura,min_estudo').gte('dia', desde)),
      q(sb.from('folio_livros').select('*').order('atualizado_em', { ascending: false })),
      q(sb.from('folio_cursos').select('curso_id,aulas')),
      q(sb.from('folio_quiz').select('curso_id,aula_id,acertos,total,feito_em').order('feito_em')),
    ]);
    if (d && l && c && z) {
      const diasMap = {}; d.forEach(x => diasMap[x.dia] = { l: x.min_leitura, e: x.min_estudo });
      const cursos = {}; c.forEach(x => cursos[x.curso_id] = x.aulas);
      // junta livros deste aparelho que ainda não subiram
      const ids = new Set(l.map(x => x.livro_id));
      livrosLocais.filter(b => !ids.has(b.id)).forEach(b => l.push({ livro_id: b.id, titulo: b.title, pct: b.pct || 0, tipo: b.type, concluido_em: b.concluido }));
      // o mesmo livro pode ter mais de um registro (ex.: adicionado de novo ou vindo do endereço antigo)
      const locais = new Set(livrosLocais.map(b => b.id)), porTitulo = new Map(), sobras = [];
      for (const b of l) {
        const k = chaveTitulo(b.titulo), a = porTitulo.get(k);
        if (!a) { porTitulo.set(k, b); continue; }
        const fica = locais.has(b.livro_id) && !locais.has(a.livro_id) ? b : locais.has(a.livro_id) && !locais.has(b.livro_id) ? a : (b.pct || 0) > (a.pct || 0) ? b : a;
        const sai = fica === a ? b : a;
        fica.pct = Math.max(fica.pct || 0, sai.pct || 0);
        fica.concluido_em = fica.concluido_em || sai.concluido_em;
        porTitulo.set(k, fica);
        if (!locais.has(sai.livro_id)) sobras.push(sai.livro_id);
      }
      if (sobras.length) q(sb.from('folio_livros').delete().in('livro_id', sobras)); // apaga as cópias que não existem em nenhum aparelho daqui
      return { dias: diasMap, livros: [...porTitulo.values()], cursos, quiz: z, nuvem: true };
    }
  }
  return {
    dias: dias(),
    livros: [...new Map(livrosLocais.map(b => [chaveTitulo(b.title), b])).values()].map(b => ({ livro_id: b.id, titulo: b.title, pct: b.pct || 0, tipo: b.type, concluido_em: b.concluido, atualizado_em: new Date(b.opened || b.added).toISOString() })),
    cursos: progressoCursos(), quiz: ls.get('quizHist', []), nuvem: false,
  };
}
