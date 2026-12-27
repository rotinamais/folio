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
export async function googleNativo(escopos = []) {
  const SL = P('SocialLogin');
  if (!SL) throw new Error('Login nativo indisponível');
  if (!googleNativo.ok) { await SL.initialize({ google: { webClientId: GOOGLE_WEB_CLIENT_ID, mode: 'online' } }); googleNativo.ok = true; }
  const r = await SL.login({ provider: 'google', options: { scopes: ['email', 'profile', ...escopos], forceRefreshToken: true } });
  const g = r?.result || r;
  return { idToken: g.idToken, accessToken: g.accessToken?.token || g.accessToken || null };
}
export async function googleSairNativo() { try { await P('SocialLogin')?.logout({ provider: 'google' }); } catch {} }
