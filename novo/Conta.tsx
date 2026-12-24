import { useCallback, useEffect, useState } from 'react';
import { entrarComGoogle, restauranteAtual, supabase } from './nuvem';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function Equipe({ email, aoMudar }: { email: string; aoMudar: () => void }) {
  const [rest, setRest] = useState<{ nome: string; dia_compra: number; dono: string }>();
  const [membros, setMembros] = useState<{ user_id: string; email: string }[]>([]);
  const [convites, setConvites] = useState<string[]>([]);
  const [eu, setEu] = useState('');
  const [convite, setConvite] = useState('');
  const [chave, setChave] = useState('');
  const [temChave, setTemChave] = useState<boolean>();
  const [aviso, setAviso] = useState('');
  const id = restauranteAtual();

  const carregar = useCallback(async () => {
    const [u, r, m, c, t] = await Promise.all([
      supabase.auth.getUser(), supabase.from('restaurantes').select('nome, dia_compra, dono').maybeSingle(),
      supabase.from('membros').select('user_id, email'), supabase.from('convites').select('email'), supabase.rpc('tem_chave'),
    ]);
    setEu(u.data.user?.id ?? '');
    if (r.data) setRest(r.data);
    setMembros(m.data ?? []);
    setConvites((c.data ?? []).map((x) => x.email));
    if (!t.error) setTemChave(t.data);
  }, []);
  useEffect(() => { carregar(); }, [carregar, id]);

  async function fazer(acao: PromiseLike<{ error: unknown }>, frase: string) {
    const { error } = await acao;
    setAviso(error ? 'Não deu certo. Verifique a internet e tente de novo.' : frase);
    await carregar();
    aoMudar();
    return !error;
  }

  const dono = rest?.dono === eu;
  const esperando = convites.filter((c) => !membros.some((m) => m.email === c));

  return (
    <>
      {aviso && <p className="aviso" role="status">{aviso}</p>}

      <h2>🔑 Sua chave da IA</h2>
      <p>{temChave ? 'Chave guardada ✓ A leitura das notas usa a sua chave.' : 'Sem chave, você digita as notas à mão.'}</p>
      <ol>
        <li>Abra <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a> com a sua conta.</li>
        <li>Toque em criar chave e copie.</li>
        <li>Cole aqui e toque em Guardar.</li>
      </ol>
      <form className="linha" onSubmit={async (e) => { e.preventDefault(); if (chave.trim() && await fazer(supabase.rpc('salvar_chave', { nova: chave }), 'Chave guardada ✓')) setChave(''); }}>
        <input type="password" autoComplete="off" aria-label="Chave da IA" placeholder="Cole a chave" value={chave} onChange={(e) => setChave(e.target.value)} />
        <button>Guardar</button>
      </form>
      {temChave && <button className="fraco" onClick={() => confirm('Remover a sua chave?') && fazer(supabase.rpc('salvar_chave', { nova: '' }), 'Chave removida.')}>Remover chave</button>}

      <h2>👥 Equipe</h2>
      {dono && rest && (
        <label>Dia da compra
          <select value={rest.dia_compra} onChange={(e) => fazer(supabase.from('restaurantes').update({ dia_compra: Number(e.target.value) }).eq('id', id!), 'Dia da compra salvo ✓')}>
            {DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
        </label>
      )}
      <ul>
        {membros.map((m) => (
          <li key={m.user_id}><span>{m.email}<small>{m.user_id === rest?.dono ? 'Dono' : 'Equipe'}{m.email === email ? ' · você' : ''}</small></span>
            {dono && m.user_id !== eu && <button className="x" aria-label={`Remover ${m.email}`} onClick={() => confirm(`Remover ${m.email} da equipe?`) && fazer(supabase.from('membros').delete().eq('user_id', m.user_id), 'Removido.')}>✕</button>}
          </li>
        ))}
        {esperando.map((c) => (
          <li key={c} className="falta"><span>{c}<small>Convidado, ainda não entrou</small></span>
            {dono && <button className="x" aria-label={`Cancelar convite de ${c}`} onClick={() => fazer(supabase.from('convites').delete().eq('email', c), 'Convite cancelado.')}>✕</button>}
          </li>
        ))}
      </ul>
      {dono && <>
        <p>Convide pelo e-mail do Google. A pessoa entra no app e já vê o mesmo estoque.</p>
        <form className="linha" onSubmit={async (e) => { e.preventDefault(); if (convite.trim() && await fazer(supabase.from('convites').insert({ email: convite.trim().toLowerCase(), restaurante_id: id }), 'Convite feito ✓')) setConvite(''); }}>
          <input type="email" aria-label="E-mail da pessoa" placeholder="pessoa@gmail.com" value={convite} onChange={(e) => setConvite(e.target.value)} />
          <button>Convidar</button>
        </form>
      </>}
    </>
  );
}

export function Conta({ email, estado, aoSincronizar }: { email?: string; estado: string; aoSincronizar: () => void }) {
  const [aviso, setAviso] = useState('');

  if (email) return (
    <div>
      <p className="dica">Você entrou como <b>{email}</b></p>
      <p className="dica" role="status">{estado}</p>
      <button className="fraco" onClick={aoSincronizar}>Sincronizar agora</button>
      <Equipe email={email} aoMudar={aoSincronizar} />
      <button className="fraco" onClick={() => supabase.auth.signOut()}>Sair</button>
    </div>
  );

  return (
    <div>
      <p className="dica">Entre para ver o mesmo estoque no celular e no computador, com a sua equipe.</p>
      <button className="grande" onClick={() => entrarComGoogle().catch(() => setAviso('Não deu para abrir o Google. Verifique a internet.'))}>Entrar com Google</button>
      {aviso && <p className="dica" role="status">{aviso}</p>}
    </div>
  );
}
