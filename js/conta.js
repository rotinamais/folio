// Tela "Conta e backup": login, nuvem automática, Google Drive e arquivo de backup.
import { app, esc, voltar } from './app.js';
import { ls } from './db.js';
import { user, login, logout } from './cloud.js';
import { aviso } from './mascote.js';
import { nativo, compartilharArquivo } from './nativo.js';
import { estadoBackup, enviarNuvem, puxarBackupNuvem, subirLivros, salvarNoDrive, restaurarDoDrive, livrosSemArquivo, baixarTodos, arquivoBackup, mesclar } from './backup.js';

const quando = iso => { if (!iso) return 'nunca'; const d = new Date(iso); return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };

export async function showConta() {
  document.body.classList.remove('reading');
  window.scrollTo(0, 0);
  const st = estadoBackup(), livros = ls.get('books', []);
  const naNuvem = livros.filter(b => b.nuvem).length, grandes = livros.filter(b => b.grande).length, noDrive = livros.filter(b => b.drive).length;
  const faltam = await livrosSemArquivo();
  app.innerHTML = `<section class="page conta">
    <button class="back" id="bk">← Início</button>
    <h1 style="margin:4px 0">Conta e backup</h1>
    <p class="sub">Com o backup, você reinstala o app ou troca de celular sem perder livros, marcações, anotações, cursos e progresso.</p>

    <div class="card">
      <div class="ch"><b>👤 Conta Google</b>${user ? '<small>conectada</small>' : ''}</div>
      ${user ? `<p style="margin:4px 0 10px">${esc(user.email || '')}</p><button class="btn ghost" id="sair">Sair da conta</button>`
        : `<p class="sub" style="margin:4px 0 10px">Entre com o mesmo Google do Rotina+. Sem login, tudo fica só neste aparelho.</p><button class="btn" id="entrar">Entrar com Google</button>`}
    </div>

    <div class="card">
      <div class="ch"><b>☁️ Nuvem do app</b><small>automático</small></div>
      ${user ? `<p class="sub" style="margin:4px 0">Último envio: <b>${quando(st.nuvemEm)}</b>${st.erro ? `<br><span class="erro">Erro: ${esc(st.erro)}</span>` : ''}</p>
        <p class="sub" style="margin:4px 0 10px">Livros com arquivo na nuvem: <b>${naNuvem} de ${livros.length}</b>${grandes ? ` · ${grandes} acima de 50 MB (use o Drive)` : ''}</p>
        <p class="botoes"><button class="btn" id="sinc">Sincronizar agora</button> <button class="btn ghost" id="puxa">Restaurar da nuvem</button></p>`
        : '<p class="sub" style="margin:4px 0">Entre na conta para ativar.</p>'}
    </div>

    <div class="card">
      <div class="ch"><b>🟢 Google Drive</b><small>pasta "Fólio Backup"</small></div>
      <p class="sub" style="margin:4px 0">Último backup: <b>${quando(st.driveEm)}</b> · ${noDrive} livro(s) no Drive</p>
      <p class="sub" style="margin:4px 0 10px">Na primeira vez, o Google pede permissão para o Fólio guardar arquivos no seu Drive (ele só enxerga o que ele mesmo criar).</p>
      <p class="botoes"><button class="btn" id="dsalva">Salvar no Drive</button> <button class="btn ghost" id="drest">Restaurar do Drive</button></p>
    </div>

    ${faltam.length ? `<div class="card destaque"><div class="ch"><b>📥 ${faltam.length} livro(s) sem arquivo neste aparelho</b></div>
      <p class="sub" style="margin:4px 0 10px">Vieram do backup. Eles baixam sozinhos ao abrir, ou baixe todos agora.</p>
      <button class="btn" id="baixa">Baixar todos</button></div>` : ''}

    <div class="card">
      <div class="ch"><b>💾 Arquivo de backup</b><small>sem internet</small></div>
      <p class="sub" style="margin:4px 0 10px">Gera um arquivo com marcações, anotações, cursos e progresso (sem os PDFs). Guarde onde quiser.</p>
      <p class="botoes"><button class="btn ghost" id="exp">Gerar arquivo</button> <button class="btn ghost" id="imp">Abrir arquivo</button></p>
      <input type="file" id="impin" accept=".json,application/json" hidden>
    </div>
    <div id="prog" class="progbk" hidden></div>
  </section>`;
  const $ = id => document.getElementById(id);
  const prog = (t) => { const p = $('prog'); if (!p) return; p.hidden = !t; p.textContent = t || ''; };
  const tenta = async (fn, ok) => { try { const r = await fn(); prog(''); ok && ok(r); } catch (e) { prog(''); aviso('', 'Não deu certo', esc(e.message || String(e)), 8000); } };
  $('bk').onclick = voltar;
  $('entrar') && ($('entrar').onclick = () => tenta(login, () => { aviso('', 'Conta conectada', 'Buscando seu backup…'); puxarBackupNuvem().then(showConta); }));
  $('sair') && ($('sair').onclick = async () => { if (confirm('Sair da conta neste aparelho? Os dados continuam aqui.')) { await logout(); showConta(); } });
  $('sinc') && ($('sinc').onclick = () => tenta(async () => {
    prog('Enviando dados…'); const ok = await enviarNuvem(); if (!ok) throw new Error(estadoBackup().erro || 'falha no envio');
    await subirLivros((i, n, b) => prog(`Enviando livro ${i} de ${n}: ${b.title}`));
  }, () => { aviso('', 'Tudo na nuvem ✓', 'Backup atualizado.'); showConta(); }));
  $('puxa') && ($('puxa').onclick = () => tenta(async () => { prog('Buscando backup…'); return puxarBackupNuvem({ forcar: true }); }, n => { aviso('', 'Restaurado', n ? `${n} item(ns) novo(s) trazido(s).` : 'Nada novo: este aparelho já estava em dia.'); showConta(); }));
  $('dsalva').onclick = () => tenta(async () => salvarNoDrive((i, n, t) => prog(`Drive: ${i} de ${n} · ${t}`)), r => { aviso('', 'Salvo no Drive ✓', `${r.livros} livro(s) novo(s) enviado(s) e os dados atualizados.`); showConta(); });
  $('drest').onclick = () => tenta(async () => { prog('Lendo o backup do Drive…'); return restaurarDoDrive(); }, n => { aviso('', 'Restaurado do Drive', n ? `${n} item(ns) novo(s).` : 'Nada novo.'); showConta(); });
  $('baixa') && ($('baixa').onclick = () => tenta(async () => baixarTodos((i, n, b) => prog(`Baixando ${i} de ${n}: ${b.title}`)), r => { aviso('', 'Pronto', `${r.ok} de ${r.total} livro(s) baixado(s).`); showConta(); }));
  $('exp').onclick = () => tenta(async () => compartilharArquivo(`folio-backup-${new Date().toISOString().slice(0, 10)}.json`, await arquivoBackup()));
  $('imp').onclick = () => $('impin').click();
  $('impin').onchange = () => tenta(async () => { const f = $('impin').files[0]; return f ? mesclar(JSON.parse(await f.text())) : 0; }, n => { aviso('', 'Backup aberto', `${n} item(ns) novo(s).`); showConta(); });

  // voltou da tela de permissão do Google (navegador)
  const pend = ls.get('pendDrive');
  if (pend && !nativo) { ls.set('pendDrive', null); if (pend === 'salvar') $('dsalva').click(); else if (pend === 'restaurar') $('drest').click(); }
}
