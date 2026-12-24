// Base única na internet. O aparelho continua guardando uma cópia, para abrir sem internet.
import { App as AppNativo } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { createClient } from '@supabase/supabase-js';
import { apagar, listar, salvar, type Nota } from './banco';

// Chave pública: quem protege os dados são as regras do banco (cada um só vê o que é seu).
export const supabase = createClient('https://llwbetamkmbqxehxfirf.supabase.co', 'sb_publishable_Gghnaq7ZB6QQWtRyfAPr1g_XnmBYaA9', {
  auth: { flowType: 'pkce' },
});

const VOLTA_NO_APP = 'br.com.gazire.fnotas://entrar';

// No app instalado o Google abre no navegador e devolve para o app; no site, a própria página vai e volta.
const windows = (window as { janelaWindows?: { abrir(url: string): Promise<void>; aoVoltar(f: (url: string) => void): void } }).janelaWindows;

async function voltar(url: string) {
  if (!url.startsWith(VOLTA_NO_APP)) return;
  const codigo = new URL(url).searchParams.get('code');
  if (codigo) await supabase.auth.exchangeCodeForSession(codigo);
}

if (Capacitor.isNativePlatform()) {
  AppNativo.addListener('appUrlOpen', async ({ url }) => {
    await voltar(url);
    await Browser.close().catch(() => {});
  });
}
windows?.aoVoltar(voltar);

export async function entrarComGoogle() {
  const noApp = Capacitor.isNativePlatform() || !!windows;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: noApp ? VOLTA_NO_APP : location.origin, skipBrowserRedirect: noApp },
  });
  if (error) throw error;
  if (windows) await windows.abrir(data.url);
  else if (noApp) await Browser.open({ url: data.url });
}

const caminho = (dono: string, id: string) => `${dono}/${id}`;
const falhou = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

async function enviar(dono: string) {
  for (const n of await listar()) {
    const pendente = n.pendente ?? !n.dono;
    if (!pendente || (n.dono && n.dono !== dono)) continue;

    if (n.apagada) {
      falhou((await supabase.from('notas').delete().eq('id', n.id)).error);
      falhou((await supabase.storage.from('fotos').remove([caminho(dono, n.id)])).error);
      await apagar(n.id);
      continue;
    }
    if (!n.dono) {
      falhou((await supabase.storage.from('fotos').upload(caminho(dono, n.id), n.foto, { upsert: true, contentType: n.foto.type || 'image/jpeg' })).error);
    }
    falhou((await supabase.from('notas').upsert({
      id: n.id, dono, criada_em: n.criadaEm, conferida_em: n.conferidaEm ?? null,
      loja: n.loja ?? null, valor: n.valor ?? null, data: n.data ?? null,
    })).error);

    // Se a nota mudou durante o envio, continua pendente.
    const agora = (await listar()).find((x) => x.id === n.id);
    if (agora) await salvar({ ...agora, dono, pendente: agora.conferidaEm !== n.conferidaEm || !!agora.apagada });
  }
}

async function receber(dono: string) {
  const { data, error } = await supabase.from('notas').select('*');
  falhou(error);
  const locais = new Map((await listar()).map((n) => [n.id, n]));

  for (const r of data!) {
    const local = locais.get(r.id);
    if (local?.pendente) continue;
    let foto = local?.foto;
    if (!foto) {
      const baixada = await supabase.storage.from('fotos').download(caminho(dono, r.id));
      falhou(baixada.error);
      foto = baixada.data!;
    }
    const nota: Nota = {
      id: r.id, dono, pendente: false, foto, criadaEm: r.criada_em,
      conferidaEm: r.conferida_em ?? undefined, loja: r.loja ?? undefined,
      valor: r.valor === null ? undefined : Number(r.valor), data: r.data ?? undefined,
    };
    await salvar(nota);
  }

  // Apagada em outro aparelho: sai daqui também.
  const remotas = new Set(data!.map((r) => r.id));
  for (const n of locais.values()) if (n.dono === dono && !n.pendente && !remotas.has(n.id)) await apagar(n.id);
}

let fila: Promise<void> = Promise.resolve();

/** Envia e recebe, uma sincronização por vez. */
export function sincronizar() {
  const vez = fila.then(async () => {
    const { data } = await supabase.auth.getSession();
    const dono = data.session?.user.id;
    if (!dono) return;
    await enviar(dono);
    await receber(dono);
  });
  fila = vez.catch(() => {});
  return vez;
}
