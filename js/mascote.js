// Fólix (raposinha leitora) e Profa. Lumi (corujinha dos cursos)
import { ls } from './db.js';

const BASE = 'img/mascote/';
export const masc = (nome, cls = '') => `<img class="masc ${cls}" src="${BASE}${nome}.webp" alt="" loading="lazy" decoding="async">`;
export const sorteio = arr => arr[Math.floor(Math.random() * arr.length)];

// poses para o início dos capítulos (alterna em ordem, sempre igual no mesmo livro)
export const CAPITULO = ['folix-lendo', 'folix-virando-pagina', 'folix-ideia', 'folix-anotando', 'folix-curioso', 'folix-luneta',
  'folix-marca-texto', 'folix-pensando', 'folix-saindo-livro', 'folix-mochila', 'folix-lendo-2', 'folix-planta', 'folix-surpreso'];

// Aviso rápido com o mascote (some sozinho; toque para fechar)
export function aviso(nome, titulo, texto, ms = 4500) {
  document.querySelector('.toastm')?.remove();
  const el = document.createElement('div');
  el.className = 'toastm';
  el.innerHTML = `${masc(nome)}<div><b>${titulo}</b><span>${texto}</span></div>`;
  el.onclick = () => el.remove();
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); }, ms);
}

// Meta do dia batida: o Fólix comemora uma vez por dia
addEventListener('folio:minutos', e => {
  const { hoje, total } = e.detail;
  const meta = ls.get('metas', { min_dia: 20 }).min_dia || 20;
  if (total >= meta && ls.get('metaAvisada') !== hoje) {
    ls.set('metaAvisada', hoje);
    aviso(sorteio(['folix-confete', 'folix-trofeu', 'folix-comemorando']), 'Meta do dia batida! 🎉', `Você completou ${meta} min de leitura e estudo hoje.`);
  }
});
