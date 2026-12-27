// Ponte com o app Android nativo (Capacitor). No navegador, usa as APIs da web.
const Cap = window.Capacitor;
export const nativo = !!Cap?.isNativePlatform?.();
const P = n => Cap?.Plugins?.[n];

export async function compartilharTexto(titulo, texto) {
  if (nativo && P('Share')) { try { await P('Share').share({ title: titulo, text: texto, dialogTitle: titulo }); return true; } catch { return false; } }
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); return true; } catch (e) { if (e.name === 'AbortError') return true; } }
  return false;
}
export async function copiarTexto(t) {
  if (nativo && P('Clipboard')) { await P('Clipboard').write({ string: t }); return; }
  await navigator.clipboard.writeText(t);
}
export async function lerAreaTransferencia() {
  if (nativo && P('Clipboard')) return (await P('Clipboard').read()).value || '';
  return navigator.clipboard.readText();
}
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
// salva/compartilha um arquivo (PDF, backup…)
export async function compartilharArquivo(nome, blob) {
  if (nativo && P('Filesystem') && P('Share')) {
    const w = await P('Filesystem').writeFile({ path: nome, data: await b64(blob), directory: 'CACHE' });
    await P('Share').share({ title: nome, files: [w.uri], dialogTitle: 'Salvar ou enviar' });
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export async function imprimir(nome) {
  if (nativo && P('Impressao')) return P('Impressao').imprimir({ nome });
  window.print();
}
export function abrirExterno(url) {
  if (nativo && P('Impressao')) return P('Impressao').abrirLink({ url });
  open(url, '_blank');
}

// Login Google nativo (janela de contas do Android) → idToken para o Supabase
export const GOOGLE_WEB_CLIENT_ID = window.FOLIO_CFG?.googleWebClientId || '';
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
export async function googleNativo(escopos = []) {
  const SL = P('SocialLogin');
  if (!SL) throw new Error('Login nativo indisponível');
  if (!GOOGLE_WEB_CLIENT_ID) throw new Error('O login do app ainda não foi configurado (falta a credencial Android no Google Cloud). Enquanto isso, use "Gerar arquivo" para o backup.');
  if (!googleNativo.ok) { await SL.initialize({ google: { webClientId: GOOGLE_WEB_CLIENT_ID, mode: 'online' } }); googleNativo.ok = true; }
  // nonce: o Google recebe o resumo (SHA-256) e o Supabase confere com o original
  const nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
  const nonceHash = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)));
  const options = { nonce: nonceHash, style: 'standard' };
  if (escopos.length) options.scopes = escopos;
  const r = await SL.login({ provider: 'google', options });
  const g = r?.result || r;
  if (!g?.idToken) throw new Error('O Google não devolveu o login. Tente de novo.');
  return { idToken: g.idToken, nonce, accessToken: g.accessToken?.token || null };
}
export async function googleSairNativo() { try { await P('SocialLogin')?.logout({ provider: 'google' }); } catch {} }

// Aviso de versão nova do app nativo (o APK é gerado sozinho no GitHub quando o Fólio muda)
const APK = 'https://github.com/rotinamais/Meus-Aplicativos/raw/main/F%C3%B3lio/Downloads/Folio.apk';
export async function verificarAtualizacao(aviso) {
  if (!nativo) return;
  try {
    const local = await (await fetch('app-build.json', { cache: 'no-store' })).json();
    const r = await fetch('https://api.github.com/repos/rotinamais/folio/commits/main', { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return;
    const j = await r.json(), sha = j.sha, quando = new Date(j.commit?.committer?.date || 0).getTime();
    // dá tempo para o GitHub gerar o APK (verificação a cada 3 h + compilação)
    if (!sha || sha === local.sha || Date.now() - quando < 4 * 3600e3) return;
    if (localStorage.getItem('folio:bkVersaoDispensada') === sha) return;
    const el = document.createElement('div'); el.className = 'atualiza';
    el.innerHTML = '<b>Nova versão do Fólio disponível</b><button id="atz">Baixar</button><button class="x" id="atx">✕</button>';
    document.body.appendChild(el);
    el.querySelector('#atz').onclick = () => { abrirExterno(APK); el.remove(); aviso?.('', 'Baixando o APK', 'Instale por cima: seus dados ficam.'); };
    el.querySelector('#atx').onclick = () => { localStorage.setItem('folio:bkVersaoDispensada', sha); el.remove(); };
  } catch {}
}
