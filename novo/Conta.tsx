import { useCallback, useEffect, useState } from 'react';
import { limparAparelho } from './banco';
import { CONTATO, MODELOS, nomeDe, PERMISSOES, type Permissao } from './comum';
import { entrarComGoogle, restauranteAtual, supabase, temNuvem } from './nuvem';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** Modelo pronto + caixinhas. Só dá para entregar o que quem está mexendo também tem. */
function Permissoes({ valor, minhas, aoMudar }: { valor: Permissao[]; minhas: Permissao[]; aoMudar: (p: Permissao[]) => void }) {
  const nome = nomeDe(valor);
  return (
    <fieldset className="permissoes">
      <legend>Pode</legend>
      <label>Modelo
        <select value={nome} onChange={(e) => e.target.value in MODELOS && aoMudar(MODELOS[e.target.value].filter((p) => minhas.includes(p)))}>
          {Object.keys(MODELOS).map((m) => <option key={m}>{m}</option>)}
          {nome === 'Personalizado' && <option>Personalizado</option>}
        </select>
      </label>
      <label className="marcar"><input type="checkbox" checked disabled />Fotografar notas</label>
      {(Object.keys(PERMISSOES) as Permissao[]).map((p) => (
        <label key={p} className="marcar">
          <input type="checkbox" checked={valor.includes(p)} disabled={!minhas.includes(p)}
            onChange={(e) => aoMudar(e.target.checked ? [...valor, p] : valor.filter((x) => x !== p))} />
          {PERMISSOES[p]}
        </label>
      ))}
    </fieldset>
  );
}

/** Executa uma mudança no servidor, avisa o resultado e atualiza a tela. */
function useAcao(depois: () => unknown) {
  const [aviso, setAviso] = useState('');
  async function fazer(acao: PromiseLike<{ error: unknown }>, frase: string) {
    const { error } = await acao;
    setAviso(error ? 'Não deu certo. Verifique a internet e tente de novo.' : frase);
    await depois();
    return !error;
  }
  return { aviso: aviso && <p className="aviso" role="status">{aviso}</p>, fazer };
}

export function ChaveIA() {
  const [chave, setChave] = useState('');
  const [temChave, setTemChave] = useState<boolean>();
  const carregar = useCallback(async () => {
    const { data, error } = await supabase.rpc('tem_chave');
    if (!error) setTemChave(data);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);
  const { aviso, fazer } = useAcao(carregar);

  return (
    <div>
      <h2>🔑 Sua chave da IA</h2>
      {aviso}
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
    </div>
  );
}

export function Usuarios({ email, aoMudar }: { email: string; aoMudar: () => void }) {
  const [rest, setRest] = useState<{ nome: string; dia_compra: number; dono: string }>();
  const [membros, setMembros] = useState<{ user_id: string; email: string; permissoes: Permissao[] }[]>([]);
  const [convites, setConvites] = useState<{ email: string; permissoes: Permissao[] }[]>([]);
  const [novas, setNovas] = useState<Permissao[]>(MODELOS.Cozinha);
  const [eu, setEu] = useState('');
  const [convite, setConvite] = useState('');
  const id = restauranteAtual();

  const carregar = useCallback(async () => {
    const [u, r, m, c] = await Promise.all([
      supabase.auth.getUser(), supabase.from('restaurantes').select('nome, dia_compra, dono').maybeSingle(),
      supabase.from('membros').select('user_id, email, permissoes'), supabase.from('convites').select('email, permissoes'),
    ]);
    setEu(u.data.user?.id ?? '');
    if (r.data) setRest(r.data);
    setMembros(m.data ?? []);
    setConvites(c.data ?? []);
  }, []);
  useEffect(() => { carregar(); }, [carregar, id]);
  const { aviso, fazer } = useAcao(async () => { await carregar(); aoMudar(); });

  const minhas = membros.find((m) => m.user_id === eu)?.permissoes ?? [];
  const admin = minhas.includes('equipe');
  const esperando = convites.filter((c) => !membros.some((m) => m.email === c.email));

  return (
    <div>
      <h2>👥 Usuários</h2>
      {aviso}
      {admin && rest && (
        <label>Dia da compra
          <select value={rest.dia_compra} onChange={(e) => fazer(supabase.from('restaurantes').update({ dia_compra: Number(e.target.value) }).eq('id', id!), 'Dia da compra salvo ✓')}>
            {DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
        </label>
      )}
      <ul className="usuarios">
        {membros.map((m) => {
          const editavel = admin && m.user_id !== eu && m.user_id !== rest?.dono;
          return (
            <li key={m.user_id}>
              <span>{m.email}<small>{m.user_id === rest?.dono ? 'Dono' : nomeDe(m.permissoes)}{m.email === email ? ' · você' : ''}</small></span>
              {editavel && <>
                <details>
                  <summary>Mudar permissões</summary>
                  <Permissoes valor={m.permissoes} minhas={minhas} aoMudar={(p) => fazer(supabase.from('membros').update({ permissoes: p }).eq('user_id', m.user_id), 'Permissões salvas ✓')} />
                  <button className="x" onClick={() => confirm(`Remover ${m.email} da equipe?`) && fazer(supabase.from('membros').delete().eq('user_id', m.user_id), 'Removido.')}>Remover da equipe</button>
                </details>
              </>}
            </li>
          );
        })}
        {esperando.map((c) => (
          <li key={c.email} className="falta"><span>{c.email}<small>{nomeDe(c.permissoes)} · ainda não entrou</small></span>
            {admin && <button className="x" onClick={() => fazer(supabase.from('convites').delete().eq('email', c.email), 'Convite cancelado.')}>Cancelar convite</button>}
          </li>
        ))}
      </ul>
      {admin && <>
        <h2>Convidar</h2>
        <form onSubmit={async (e) => { e.preventDefault(); if (convite.trim() && await fazer(supabase.from('convites').insert({ email: convite.trim().toLowerCase(), restaurante_id: id, permissoes: novas }), 'Convite feito ✓')) setConvite(''); }}>
          <label>E-mail do Google<input type="email" placeholder="pessoa@gmail.com" value={convite} onChange={(e) => setConvite(e.target.value)} /></label>
          <Permissoes valor={novas} minhas={minhas} aoMudar={setNovas} />
          <button className="grande">Convidar</button>
        </form>
      </>}
    </div>
  );
}

function ApagarConta() {
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');
  const [indo, setIndo] = useState(false);

  async function apagarTudo(e: React.FormEvent) {
    e.preventDefault();
    setIndo(true);
    setAviso('Apagando…');
    const { error } = await supabase.functions.invoke('apagar-conta', { body: { confirmar: 'APAGAR' } });
    if (error) {
      setIndo(false);
      setAviso(`Não deu para apagar. Verifique a internet ou escreva para ${CONTATO}.`);
      return;
    }
    await supabase.auth.signOut({ scope: 'local' });
    await limparAparelho();
    location.reload();
  }

  return (
    <details>
      <summary>Apagar minha conta</summary>
      <p className="dica">Não dá para desfazer. Se você criou o restaurante, somem as notas, as fotos, o estoque e o acesso de toda a equipe. Se você entrou por convite, sai só a sua conta e as notas ficam com o restaurante.</p>
      <form onSubmit={apagarTudo}>
        <label>Para confirmar, escreva APAGAR<input value={texto} autoCapitalize="characters" autoComplete="off" onChange={(e) => setTexto(e.target.value)} /></label>
        <button className="x" disabled={indo || texto.trim().toUpperCase() !== 'APAGAR'}>Apagar minha conta de vez</button>
      </form>
      {aviso && <p className="dica" role="status">{aviso}</p>}
    </details>
  );
}

export function Conta({ email, estado, aoSincronizar }: { email?: string; estado: string; aoSincronizar: () => void }) {
  const [aviso, setAviso] = useState('');

  if (email) return (
    <div>
      <p className="dica">Você entrou como <b>{email}</b></p>
      <p className="dica" role="status">{estado}</p>
      <button className="fraco" onClick={aoSincronizar}>Sincronizar agora</button>
      <button className="fraco" onClick={() => supabase.auth.signOut()}>Sair</button>
      <ApagarConta />
    </div>
  );

  if (!temNuvem) return <p className="dica">Esta cópia não tem servidor: tudo fica só neste aparelho.</p>;

  return (
    <div>
      <p className="dica">Entre para ver o mesmo estoque no celular e no computador, com a sua equipe.</p>
      <button className="grande" onClick={() => entrarComGoogle().catch(() => setAviso('Não deu para abrir o Google. Verifique a internet.'))}>Entrar com Google</button>
      {aviso && <p className="dica" role="status">{aviso}</p>}
    </div>
  );
}
