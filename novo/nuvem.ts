// Base única na internet. O aparelho continua guardando uma cópia, para abrir sem internet.
import { App as AppNativo } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { createClient } from '@supabase/supabase-js';
import { apagar, gravarLinha, linhas, listar, salvar, tirarLinha, type Nota, type Tabela } from './banco';

// Chave pública: quem protege os dados são as regras do banco (cada equipe só vê o que é do seu restaurante).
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

const falhou = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export const restauranteAtual = () => localStorage.getItem('restaurante') ?? undefined;

// O servidor entrega no máximo 1000 linhas por vez.
async function tudo(tabela: string) {
  const todas: any[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from(tabela).select('*').order('id').range(de, de + 999);
    falhou(error);
    todas.push(...data!);
    if (data!.length < 1000) return todas;
  }
}

async function enviarNotas(restaurante: string, usuario: string) {
  for (const n of await listar()) {
    const pendente = n.pendente ?? !n.dono;
    if (!pendente || (n.dono && n.dono !== restaurante)) continue;
    const arquivo = `${restaurante}/${n.id}`;

    if (n.apagada) {
      falhou((await supabase.from('notas').delete().eq('id', n.id)).error);
      falhou((await supabase.storage.from('fotos').remove([arquivo])).error);
      await apagar(n.id);
      continue;
    }
    if (!n.dono) {
      falhou((await supabase.storage.from('fotos').upload(arquivo, n.foto, { upsert: true, contentType: n.foto.type || 'image/jpeg' })).error);
    }
    falhou((await supabase.from('notas').upsert({
      id: n.id, dono: usuario, criada_em: n.criadaEm, conferida_em: n.conferidaEm ?? null,
      loja: n.loja ?? null, valor: n.valor ?? null, data: n.data ?? null,
    })).error);

    // Se a nota mudou durante o envio, continua pendente.
    const agora = (await listar()).find((x) => x.id === n.id);
    if (agora) await salvar({ ...agora, dono: restaurante, pendente: agora.conferidaEm !== n.conferidaEm || !!agora.apagada });
  }
}

async function receberNotas(restaurante: string) {
  const data = await tudo('notas');
  const locais = new Map((await listar()).map((n) => [n.id, n]));

  for (const r of data) {
    const local = locais.get(r.id);
    if (local?.pendente) continue;
    let foto = local?.foto;
    if (!foto) {
      const baixada = await supabase.storage.from('fotos').download(`${restaurante}/${r.id}`);
      falhou(baixada.error);
      foto = baixada.data!;
    }
    const nota: Nota = {
      id: r.id, dono: restaurante, pendente: false, foto, criadaEm: r.criada_em,
      conferidaEm: r.conferida_em ?? undefined, loja: r.loja ?? undefined,
      valor: r.valor === null ? undefined : Number(r.valor), data: r.data ?? undefined,
    };
    await salvar(nota);
  }

  // Apagada em outro aparelho: sai daqui também.
  const remotas = new Set(data.map((r) => r.id));
  for (const n of locais.values()) if (n.dono && !n.pendente && !remotas.has(n.id)) await apagar(n.id);
}

// A ordem importa: movimento e apelido dependem do produto.
const TABELAS: Tabela[] = ['produtos', 'apelidos', 'movimentos', 'lista'];

async function sincronizarEstoque() {
  for (const tabela of TABELAS) {
    for (const l of (await linhas()).filter((x) => x.tabela === tabela && x.pendente)) {
      falhou((await supabase.from(tabela).upsert(l.dados)).error);
      // Se mudou durante o envio, continua pendente.
      const agora = (await linhas()).find((x) => x.tabela === tabela && x.id === l.id);
      if (agora && JSON.stringify(agora.dados) === JSON.stringify(l.dados)) await gravarLinha(tabela, l.dados, false);
    }
    const remotas = await tudo(tabela);
    const locais = (await linhas()).filter((x) => x.tabela === tabela);
    const pendentes = new Set(locais.filter((x) => x.pendente).map((x) => x.id));
    for (const { restaurante_id: _, ...r } of remotas) if (!pendentes.has(r.id)) await gravarLinha(tabela, r as { id: string }, false);
    const ids = new Set(remotas.map((r) => r.id));
    for (const l of locais) if (!l.pendente && !ids.has(l.id)) await tirarLinha(tabela, l.id);
  }
}

let fila: Promise<void> = Promise.resolve();

/** Entra no restaurante, envia e recebe; uma sincronização por vez. */
export function sincronizar() {
  const vez = fila.then(async () => {
    const { data } = await supabase.auth.getSession();
    const usuario = data.session?.user.id;
    if (!usuario) return;
    const { data: restaurante, error } = await supabase.rpc('entrar_no_restaurante');
    falhou(error);
    localStorage.setItem('restaurante', restaurante);
    await enviarNotas(restaurante, usuario);
    await receberNotas(restaurante);
    await sincronizarEstoque();
  });
  fila = vez.catch(() => {});
  return vez;
}
