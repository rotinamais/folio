// Backup: (1) nuvem do app (Supabase) automático, com os arquivos dos livros;
// (2) Google Drive (pasta "Fólio Backup") ao tocar em Salvar/Restaurar.
import { db, ls } from './db.js';
import { sb, user, chaveTitulo } from './cloud.js';
import { exportarImportados, restaurarImportados } from './cursos.js';
import { nativo, googleNativo } from './nativo.js';

const BUCKET = 'folio-livros', LIMITE = 50 * 1024 * 1024;
const FORA = /^(bk|criar|meta[A-Z]|drive|pend|aulaPos)/; // não vão para o backup
const metas = () => ls.get('books', []);
const salvarMetas = m => { try { localStorage.setItem('folio:books', JSON.stringify(m)); } catch {} };

// ---------- Retrato dos dados ----------
export async function retrato() {
  const dados = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k?.startsWith('folio:')) continue;
    const c = k.slice(6); if (FORA.test(c)) continue;
    try { dados[c] = JSON.parse(localStorage.getItem(k)); } catch {}
  }
  return { versao: 1, em: new Date().toISOString(), dados, cursosImportados: await exportarImportados() };
}

const unirPorId = (a = [], b = []) => { const m = new Map(a.map(x => [x.id, x])); b.forEach(x => { if (x?.id && !m.has(x.id)) m.set(x.id, x); }); return [...m.values()]; };

// junta um retrato (de outro aparelho/backup) com o que já existe aqui, sem apagar nada local
export async function mesclar(r) {
  if (!r?.dados) return 0;
  const d = r.dados; let novos = 0;
  for (const [k, v] of Object.entries(d)) {
    const atual = ls.get(k, undefined);
    if (k === 'books') {
      const loc = metas(), porT = new Map(loc.map(b => [chaveTitulo(b.title), b]));
      for (const b of v || []) {
        const x = porT.get(chaveTitulo(b.title)) || loc.find(y => y.id === b.id);
        if (!x) { loc.push({ ...b }); novos++; continue; }
        if ((b.pct || 0) > (x.pct || 0)) Object.assign(x, { pct: b.pct, trava: b.trava, cfi: b.cfi });
        for (const f of ['nuvem', 'drive', 'concluido']) if (b[f] && !x[f]) x[f] = b[f];
        if (b.id !== x.id) x.aliasNuvem = x.aliasNuvem || b.id; // arquivo na nuvem com o id do outro aparelho
      }
      salvarMetas(loc);
    } else if (/^(marcas|marcadores|notasCurso):/.test(k)) {
      const u = unirPorId(atual || [], v); novos += u.length - (atual || []).length; ls.set(k, u);
    } else if (k === 'cursos') {
      const loc = atual || {};
      for (const [cid, aulas] of Object.entries(v || {})) { loc[cid] = loc[cid] || {}; for (const [a, p] of Object.entries(aulas)) loc[cid][a] = Math.max(p, loc[cid][a] || 0); }
      ls.set(k, loc);
    } else if (k === 'dias') {
      const loc = atual || {};
      for (const [dia, x] of Object.entries(v || {})) { const y = loc[dia] || { l: 0, e: 0 }; loc[dia] = { l: Math.max(y.l, x.l || 0), e: Math.max(y.e, x.e || 0) }; }
      ls.set(k, loc);
    } else if (k === 'quizHist') {
      const chave = q => q.curso_id + q.aula_id + q.feito_em, m = new Map((atual || []).map(q => [chave(q), q]));
      (v || []).forEach(q => m.set(chave(q), q)); ls.set(k, [...m.values()].sort((a, b) => a.feito_em < b.feito_em ? -1 : 1).slice(-300));
    } else if (k === 'cursosImp') continue;
    else if (atual === undefined) ls.set(k, v);
  }
  await restaurarImportados(r.cursosImportados);
  return novos;
}

// ---------- Nuvem do app ----------
let fila = null, enviando = false;
const estado = () => ls.get('bkEstado', {});
const marcarEstado = p => ls.set('bkEstado', { ...estado(), ...p });
export const estadoBackup = estado;

export async function enviarNuvem() {
  if (!user || !sb || enviando) return false;
  enviando = true;
  try {
    const r = await retrato();
    const { error } = await sb.from('folio_backup').upsert({ user_id: user.id, dados: r, atualizado_em: r.em });
    if (error) throw error;
    marcarEstado({ nuvemEm: r.em, erro: null });
    return true;
  } catch (e) { marcarEstado({ erro: e.message || String(e) }); console.warn('[backup]', e); return false; }
  finally { enviando = false; }
}
function agendar() { if (!user) return; clearTimeout(fila); fila = setTimeout(() => enviarNuvem().then(subirLivros), 12000); }
addEventListener('folio:ls', agendar);
addEventListener('folio:mudou', agendar);
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && fila) { clearTimeout(fila); fila = null; enviarNuvem(); } });

// Ao abrir com login: traz o que outro aparelho (ou a instalação anterior) salvou
export async function puxarBackupNuvem({ forcar } = {}) {
  if (!user || !sb) return null;
  const { data, error } = await sb.from('folio_backup').select('dados,atualizado_em').maybeSingle();
  if (error) { marcarEstado({ erro: error.message }); return null; }
  if (!data) { agendar(); return 0; }
  const ja = estado().nuvemEm;
  if (!forcar && ja && data.atualizado_em <= ja) { agendar(); return 0; }
  const n = await mesclar(data.dados);
  marcarEstado({ nuvemEm: data.atualizado_em, restauradoEm: new Date().toISOString() });
  agendar();
  return n;
}

const caminho = b => `${user.id}/${b.aliasNuvem || b.id}.${b.type === 'epub' ? 'epub' : 'pdf'}`;
let subindo = false;
export async function subirLivros(aoProgresso) {
  if (!user || !sb || subindo) return;
  subindo = true;
  try {
    const lista = metas().filter(b => !b.nuvem && !b.grande);
    let i = 0;
    for (const b of lista) {
      aoProgresso?.(++i, lista.length, b);
      const rec = await db.get('books', b.id); if (!rec?.blob) continue;
      if (rec.blob.size > LIMITE) { atualizar(b.id, { grande: 1 }); continue; }
      const { error } = await sb.storage.from(BUCKET).upload(caminho(b), rec.blob, { upsert: true, contentType: rec.blob.type || (b.type === 'epub' ? 'application/epub+zip' : 'application/pdf') });
      if (!error) atualizar(b.id, { nuvem: 1 }); else console.warn('[livro→nuvem]', b.title, error.message);
    }
  } finally { subindo = false; }
}
function atualizar(id, p) { const m = metas(), b = m.find(x => x.id === id); if (b) { Object.assign(b, p); salvarMetas(m); } }

export async function baixarLivro(meta) {
  if (user && sb && meta.nuvem) {
    const { data } = await sb.storage.from(BUCKET).download(caminho(meta));
    if (data) return data;
  }
  if (meta.drive) {
    const t = await tokenDrive(false).catch(() => null);
    if (t) { const r = await fetch(`https://www.googleapis.com/drive/v3/files/${meta.drive}?alt=media`, { headers: { Authorization: 'Bearer ' + t } }); if (r.ok) return r.blob(); }
  }
  return null;
}
export async function apagarLivroNuvem(b) { if (user && sb && b?.nuvem) await sb.storage.from(BUCKET).remove([caminho(b)]).catch(() => {}); }
export const livrosSemArquivo = async () => { const out = []; for (const b of metas()) if (!(await db.get('books', b.id))) out.push(b); return out; };
export async function baixarTodos(aoProgresso) {
  const faltam = await livrosSemArquivo(); let ok = 0, i = 0;
  for (const b of faltam) {
    aoProgresso?.(++i, faltam.length, b);
    const blob = await baixarLivro(b).catch(() => null);
    if (blob) { await db.put('books', { id: b.id, blob }); ok++; }
  }
  return { ok, total: faltam.length };
}

// ---------- Google Drive ----------
const DRIVE = 'https://www.googleapis.com/auth/drive.file';
const PASTA = 'Fólio Backup';
export function tokenSalvo() { const t = ls.get('driveToken'); return t && t.exp > Date.now() + 60000 ? t.t : null; }
export function guardarToken(t) { if (t) ls.set('driveToken', { t, exp: Date.now() + 55 * 60000 }); }

// pede (uma vez por hora) a permissão do Drive; no navegador, volta da tela do Google e retoma a ação
export async function tokenDrive(pedir = true, acao) {
  const t = tokenSalvo(); if (t) return t;
  if (!pedir) return null;
  if (nativo) {
    const g = await googleNativo([DRIVE]);
    if (g.idToken && !user) await sb.auth.signInWithIdToken({ provider: 'google', token: g.idToken, nonce: g.nonce });
    if (!g.accessToken) throw new Error('O Google não liberou o acesso ao Drive. Tente de novo e aceite a permissão.');
    guardarToken(g.accessToken); return g.accessToken;
  }
  if (acao) ls.set('pendDrive', acao);
  await sb.auth.signInWithOAuth({ provider: 'google', options: {
    redirectTo: location.origin + location.pathname.replace(/[^/]*$/, ''),
    scopes: DRIVE, queryParams: { prompt: 'consent', include_granted_scopes: 'true' } } });
  return new Promise(() => {}); // a página vai sair para o Google
}

const gfetch = async (t, url, init = {}) => {
  const r = await fetch(url, { ...init, headers: { Authorization: 'Bearer ' + t, ...(init.headers || {}) } });
  if (r.status === 401 || (r.status === 403 && /scope|insufficient/i.test(await r.clone().text()))) { ls.set('driveToken', null); throw new Error('Permissão do Drive expirou. Toque de novo.'); }
  if (!r.ok) throw new Error(`Drive ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return r;
};
async function pasta(t, criar = true) {
  const q = encodeURIComponent(`name='${PASTA}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const r = await (await gfetch(t, `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&spaces=drive`)).json();
  if (r.files?.[0]) return r.files[0].id;
  if (!criar) return null;
  return (await (await gfetch(t, 'https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: PASTA, mimeType: 'application/vnd.google-apps.folder' }) })).json()).id;
}
async function achar(t, pai, nome) {
  const q = encodeURIComponent(`name='${nome.replace(/'/g, "\\'")}' and '${pai}' in parents and trashed=false`);
  return (await (await gfetch(t, `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`)).json()).files?.[0]?.id || null;
}
// envio em partes (serve para arquivos grandes)
async function enviar(t, { id, pai, nome, blob, tipo }) {
  const meta = id ? {} : { name: nome, parents: [pai] };
  const ini = await gfetch(t, `https://www.googleapis.com/upload/drive/v3/files${id ? '/' + id : ''}?uploadType=resumable&fields=id`, {
    method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': tipo }, body: JSON.stringify(meta) });
  const loc = ini.headers.get('Location');
  if (!loc) throw new Error('Drive não devolveu o endereço de envio');
  return (await (await fetch(loc, { method: 'PUT', headers: { 'Content-Type': tipo }, body: blob })).json()).id;
}

export async function salvarNoDrive(aoProgresso) {
  const t = await tokenDrive(true, 'salvar');
  const pai = await pasta(t);
  const lista = metas(); let i = 0, livros = 0;
  for (const b of lista) {
    aoProgresso?.(++i, lista.length + 1, b.title);
    if (b.drive) continue;
    const rec = await db.get('books', b.id); if (!rec?.blob) continue;
    const ext = b.type === 'epub' ? 'epub' : 'pdf';
    b.drive = await enviar(t, { pai, nome: `${b.title}.${ext}`.replace(/[\\/]/g, '-'), blob: rec.blob, tipo: rec.blob.type || (ext === 'pdf' ? 'application/pdf' : 'application/epub+zip') });
    salvarMetas(lista); livros++;
  }
  aoProgresso?.(lista.length + 1, lista.length + 1, 'dados');
  const r = await retrato();
  const blob = new Blob([JSON.stringify(r)], { type: 'application/json' });
  const id = await achar(t, pai, 'folio-backup.json');
  await enviar(t, { id, pai, nome: 'folio-backup.json', blob, tipo: 'application/json' });
  marcarEstado({ driveEm: r.em });
  return { livros, total: lista.length };
}

export async function restaurarDoDrive() {
  const t = await tokenDrive(true, 'restaurar');
  const pai = await pasta(t, false);
  if (!pai) throw new Error('Não achei a pasta "Fólio Backup" no seu Drive.');
  const id = await achar(t, pai, 'folio-backup.json');
  if (!id) throw new Error('A pasta existe, mas está sem o arquivo de backup.');
  const r = await (await gfetch(t, `https://www.googleapis.com/drive/v3/files/${id}?alt=media`)).json();
  const n = await mesclar(r);
  marcarEstado({ driveRestEm: new Date().toISOString() });
  return n;
}

// Arquivo de backup (sem login): salvar onde quiser e abrir depois
export async function arquivoBackup() { return new Blob([JSON.stringify(await retrato())], { type: 'application/json' }); }
