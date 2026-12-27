// Gera livros/<curso>.pdf para cada curso de courses/index.json (usado pelo GitHub Actions).
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:8080/';
const cursos = JSON.parse(readFileSync('courses/index.json', 'utf8')).map(c => c.id);
mkdirSync('livros', { recursive: true });
const b = await chromium.launch();
for (const id of cursos) {
  const pg = await b.newPage({ viewport: { width: 900, height: 1200 } });
  await pg.goto(`${base}livro.html?c=${id}&ci=1`);
  await pg.waitForFunction('window.livroPronto === true', null, { timeout: 300000 });
  await pg.pdf({ path: `livros/${id}.pdf`, preferCSSPageSize: true, printBackground: true });
  console.log(id, await pg.evaluate("document.querySelectorAll('.pagedjs_page').length"), 'páginas');
  await pg.close();
}
await b.close();
