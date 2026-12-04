// Capas dos livros: primeira página do PDF ou capa do EPUB, guardadas no aparelho.
import { db } from './db.js';

const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/';
let lib;
const pdfjs = async () => {
  if (!lib) { lib = await import(PDFJS + 'pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs'; }
  return lib;
};

export const tituloLimpo = t => (t || '').replace(/\(\s*pdfdrive\s*\)/ig, '').replace(/\s*\(\s*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

// capa provisória (enquanto a real não fica pronta ou se não houver)
const PALETAS = [['#E5484D', '#9B2C34'], ['#F08A5D', '#B83B5E'], ['#6A2C70', '#B83B5E'], ['#2E4A62', '#4F7CAC'], ['#3B7D5C', '#1F4E3D'], ['#C9822B', '#7A4A12']];
export function capaProvisoria(titulo) {
  let h = 0; for (const c of titulo || '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = PALETAS[h % PALETAS.length];
  return `linear-gradient(150deg, ${a}, ${b})`;
}

async function gerar(id, blob, tipo) {
  if (tipo === 'epub') {
    const book = ePub(await blob.arrayBuffer());
    const url = await book.coverUrl().catch(() => null);
    if (!url) { book.destroy(); return null; }
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = url; }).catch(() => null);
    book.destroy();
    if (!img) return null;
    const c = document.createElement('canvas'), w = 320; c.width = w; c.height = Math.round(w * img.height / img.width);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.78);
  }
  const { getDocument } = await pdfjs();
  const pdf = await getDocument({ data: await blob.arrayBuffer() }).promise;
  const pg = await pdf.getPage(1);
  const vp0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 320 / vp0.width });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvasContext: ctx, viewport: vp }).promise;
  pdf.destroy();
  return c.toDataURL('image/jpeg', 0.78);
}

const emAndamento = {};
export async function capaDe(meta) {
  const chave = 'capa:' + meta.id;
  const salvo = await db.get('texts', chave);
  if (salvo) return salvo.url;
  if (emAndamento[meta.id]) return emAndamento[meta.id];
  return (emAndamento[meta.id] = (async () => {
    try {
      const rec = await db.get('books', meta.id); if (!rec) return null;
      const url = await gerar(meta.id, rec.blob, meta.type);
      await db.put('texts', { id: chave, url: url || '' });
      return url;
    } catch (e) { console.warn('capa', e); return null; }
  })());
}

// preenche as capas de uma tela: elementos com data-capa="<id>"
export async function preencherCapas(raiz, metas) {
  for (const el of raiz.querySelectorAll('[data-capa]')) {
    const m = metas.find(x => x.id === el.dataset.capa); if (!m) continue;
    const url = await capaDe(m);
    if (url) { el.style.backgroundImage = `url(${url})`; el.classList.add('com-capa'); }
  }
}
export const apagarCapa = id => db.del('texts', 'capa:' + id);
