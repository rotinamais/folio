// Markdown enxuto para as aulas: títulos, parágrafos, listas, tabelas,
// citações, caixas (:::tipo), fluxogramas (```mermaid) e figuras (```svg).
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>')
  .replace(/`(.+?)`/g, '<code>$1</code>');

const BOX = { atencao: '⚠️ Atenção', dica: '💡 Dica de campo', exemplo: '🧮 Exemplo', conceito: '📘 Conceito', norma: '📜 O que diz a norma', resumo: '✅ Resumo' };

export function md(src) {
  const L = src.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^```(\w+)/))) {
      const buf = []; i++;
      while (i < L.length && !L[i].startsWith('```')) buf.push(L[i++]);
      i++;
      const body = buf.join('\n');
      if (m[1] === 'mermaid') out.push(`<div class="diagram"><pre class="mermaid">${esc(body)}</pre></div>`);
      else if (m[1] === 'svg') out.push(`<figure class="diagram">${body}</figure>`);
      else out.push(`<pre class="code">${esc(body)}</pre>`);
      continue;
    }
    if ((m = l.match(/^:::(\w+)\s*(.*)$/))) {
      const buf = []; i++;
      while (i < L.length && L[i].trim() !== ':::') buf.push(L[i++]);
      i++;
      const t = m[1], titulo = m[2] || BOX[t] || '';
      out.push(`<div class="box ${t}">${titulo ? `<div class="bt">${inline(titulo)}</div>` : ''}${md(buf.join('\n'))}</div>`);
      continue;
    }
    if ((m = l.match(/^(#{2,4})\s+(.*)/))) { const n = m[1].length; out.push(`<h${n}>${inline(m[2])}</h${n}>`); i++; continue; }
    if (l.startsWith('|')) {
      const rows = [];
      while (i < L.length && L[i].startsWith('|')) rows.push(L[i++]);
      const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const body = rows.filter(r => !/^\|[\s:|-]+\|?$/.test(r)).map(cells);
      const [h, ...rest] = body;
      out.push(`<div class="tablewrap"><table><tr>${h.map(c => `<th>${inline(c)}</th>`).join('')}</tr>${rest.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table></div>`);
      continue;
    }
    if (/^(\s*[-•]\s|\s*\d+\.\s)/.test(l)) {
      const ordered = /^\s*\d+\./.test(l), items = [];
      while (i < L.length && /^(\s*[-•]\s|\s*\d+\.\s)/.test(L[i])) items.push(L[i++].replace(/^\s*([-•]|\d+\.)\s+/, ''));
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map(x => `<li>${inline(x)}</li>`).join('')}</${tag}>`);
      continue;
    }
    if (l.startsWith('>')) {
      const buf = [];
      while (i < L.length && L[i].startsWith('>')) buf.push(L[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`);
      continue;
    }
    const buf = [];
    while (i < L.length && L[i].trim() && !/^(```|:::|#{2,4}\s|\||\s*[-•]\s|\s*\d+\.\s|>)/.test(L[i])) buf.push(L[i++].trim());
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('');
}

// Aula: "# Título" na 1ª linha, páginas separadas por "===", questionário em ```quiz [JSON]```
export function parseAula(src) {
  let quiz = [];
  src = src.replace(/```quiz\n([\s\S]*?)```/, (_, j) => { quiz = JSON.parse(j); return ''; });
  const titulo = (src.match(/^#\s+(.+)$/m) || [])[1] || '';
  src = src.replace(/^#\s+.+$/m, '');
  const paginas = src.split(/^===\s*$/m).map(p => p.trim()).filter(Boolean);
  return { titulo, paginas, quiz };
}
