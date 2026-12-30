// Apaga a conta de quem está logado, a pedido da própria pessoa.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { apagarConta, type Banco } from './apagar.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const responder = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const falhou = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return responder(405, { erro: 'Pedido inválido.' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: quem } = await db.auth.getUser(req.headers.get('Authorization')?.replace('Bearer ', '') ?? '');
  if (!quem.user) return responder(401, { erro: 'Entre com o Google para apagar a conta.' });
  const { confirmar } = await req.json().catch(() => ({}));
  if (confirmar !== 'APAGAR') return responder(400, { erro: 'Falta confirmar.' });

  const banco: Banco = {
    async meusRestaurantes(usuario) {
      const { data, error } = await db.from('restaurantes').select('id').eq('dono', usuario);
      falhou(error);
      return data!.map((r) => r.id);
    },
    async fotos(restaurante) {
      const { data, error } = await db.storage.from('fotos').list(restaurante, { limit: 1000 });
      falhou(error);
      return data!.map((f) => `${restaurante}/${f.name}`);
    },
    async apagarFotos(caminhos) {
      const { data, error } = await db.storage.from('fotos').remove(caminhos);
      falhou(error);
      // Sem isto, uma foto que não sai faria a lista repetir para sempre.
      if (!data?.length) throw new Error('não deu para apagar as fotos');
    },
    async passarNotas(usuario, meus) {
      const { data, error } = await db.from('notas').select('restaurante_id').eq('dono', usuario);
      falhou(error);
      for (const id of new Set(data!.map((n) => n.restaurante_id))) {
        if (meus.includes(id)) continue;
        const r = await db.from('restaurantes').select('dono').eq('id', id).single();
        falhou(r.error);
        falhou((await db.from('notas').update({ dono: r.data!.dono }).eq('dono', usuario).eq('restaurante_id', id)).error);
      }
    },
    async apagarConvites(email) { falhou((await db.from('convites').delete().eq('email', email)).error); },
    async apagarUsuario(usuario) { falhou((await db.auth.admin.deleteUser(usuario)).error); },
  };

  try {
    await apagarConta(banco, quem.user.id, quem.user.email ?? '');
    return responder(200, { ok: true });
  } catch (erro) {
    console.error(erro);
    return responder(500, { erro: 'Não deu para apagar agora. Tente de novo ou escreva para gazzire@gmail.com.' });
  }
});
