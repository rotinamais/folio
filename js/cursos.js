// Fonte única dos cursos: os do Fólio (pasta courses/) e os importados pelo usuário
// (gerados no Gemini e colados no app), guardados no aparelho e no backup.
import { db, ls } from './db.js';

const BASE = 'courses/';
const getJSON = async u => (await fetch(u, { cache: 'no-cache' })).json();
export const ehImportado = id => String(id).startsWith('imp-');
export const listaImportados = () => ls.get('cursosImp', []);

export async function listaCursos() {
  const idx = await getJSON(BASE + 'index.json').catch(() => []);
  const oficiais = await Promise.all(idx.map(c => getJSON(`${BASE}${c.id}/curso.json`).catch(() => null)));
  const imp = await Promise.all(listaImportados().map(c => lerCurso(c.id).catch(() => null)));
  return [...oficiais.filter(Boolean), ...imp.filter(Boolean)];
}

export async function lerCurso(id) {
  if (ehImportado(id)) {
    const r = await db.get('texts', 'curso:' + id);
    if (!r) throw new Error('Curso importado não encontrado neste aparelho');
    return { ...r.curso, importado: true };
  }
  return getJSON(`${BASE}${id}/curso.json`);
}

export async function textoAula(c, a) {
  if (ehImportado(c.id)) return (await db.get('texts', 'curso:' + c.id))?.aulas?.[a.id] || '';
  return (await fetch(`${BASE}${c.id}/${a.arquivo}`, { cache: 'no-cache' })).text();
}

export async function salvarImportado(curso, aulas) {
  await db.put('texts', { id: 'curso:' + curso.id, curso, aulas });
  const l = listaImportados().filter(x => x.id !== curso.id);
  l.push({ id: curso.id, icone: curso.icone, titulo: curso.titulo, subtitulo: curso.subtitulo, em: Date.now() });
  ls.set('cursosImp', l);
  dispatchEvent(new Event('folio:mudou'));
}
export async function apagarImportado(id) {
  await db.del('texts', 'curso:' + id);
  ls.set('cursosImp', listaImportados().filter(x => x.id !== id));
  dispatchEvent(new Event('folio:mudou'));
}
// para o backup
export async function exportarImportados() {
  const out = [];
  for (const c of listaImportados()) { const r = await db.get('texts', 'curso:' + c.id); if (r) out.push(r); }
  return out;
}
export async function restaurarImportados(lista) {
  const atuais = new Set(listaImportados().map(c => c.id));
  for (const r of lista || []) if (r?.curso?.id && !atuais.has(r.curso.id)) await salvarImportado(r.curso, r.aulas);
}
