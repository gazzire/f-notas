import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { apagar, gravarLinha, linhas, listar, salvar, type Linha, type Nota, type Tabela } from './banco';
import { Comprar, montarLista } from './Comprar';
import { AVISO_SOB_MEDIDA, CONTATO, nomeDe, permissoesGuardadas, qtd, reais, type Permissao } from './comum';
import { Conferir, type ItemConferido } from './Conferir';
import { placar } from './conquistas';
import { ChaveIA, Conta, Usuarios } from './Conta';
import { Contar } from './Contar';
import { alta, chaveTexto, diasAteCompra, type Apelido, type ItemLista, type Movimento, type Produto } from './estoque';
import { Estoque } from './TelaEstoque';
import { Guia } from './Guia';
import { reduzir } from './lerNota';
import { gaveta } from './gaveta';
import { restauranteAtual, supabase } from './nuvem';
import './estilo.css';

type Tela = 'nota' | 'conferir' | 'contar' | 'comprar' | 'estoque' | 'mais' | 'ia' | 'usuarios';

// Permissão que cada tela pede. Sem entrada aqui, todos veem. O banco aplica as mesmas regras.
const PEDE: Partial<Record<Tela, Permissao>> = { conferir: 'conferir', ia: 'conferir', contar: 'contar', comprar: 'comprar', estoque: 'estoque' };

// Produto que veio no QR de uma etiqueta. Sai do endereço para não repetir ao recarregar.
const parametros = new URLSearchParams(location.search);
const LIDO = parametros.get('contar') ?? undefined;
if (LIDO) {
  parametros.delete('contar');
  history.replaceState(null, '', location.pathname + (parametros.size ? `?${parametros}` : '') + location.hash);
}

function App() {
  const [notas, setNotas] = useState<Nota[]>([]);
  const [dados, setDados] = useState<Linha[]>([]);
  const [tela, setTela] = useState<Tela>(() => (LIDO && permissoesGuardadas().includes('contar') ? 'contar' : 'nota'));
  const [pedido, setPedido] = useState(LIDO);
  const [aviso, setAviso] = useState('');
  const [email, setEmail] = useState<string>();
  const [nuvem, setNuvem] = useState('');
  const [temChave, setTemChave] = useState(false);
  const [foto, setFoto] = useState<string>();
  const [diaCompra, setDiaCompra] = useState(() => Number(localStorage.getItem('diaCompra') ?? 1));
  const [guia, setGuia] = useState(() => !localStorage.getItem('guiaVisto'));
  const [listaCompleta, setListaCompleta] = useState(() => !!localStorage.getItem('lista100'));

  const [permissoes, setPermissoes] = useState(permissoesGuardadas);
  const confere = permissoes.includes('conferir');
  const pode = (t: Tela) => !PEDE[t] || permissoes.includes(PEDE[t]!);

  const carregar = () => Promise.all([listar(), linhas()])
    .then(([n, l]) => { setNotas(n.filter((x) => !x.apagada)); setDados(l); })
    .catch(() => setAviso('Não consegui abrir os dados guardados. Feche e abra o app.'));
  useEffect(() => { carregar(); }, []);

  async function atualizar() {
    setNuvem('Sincronizando…');
    try {
      await gaveta.sincronizar();
      setPermissoes(permissoesGuardadas());
      const { data } = await supabase.from('restaurantes').select('dia_compra').maybeSingle();
      if (data) { setDiaCompra(data.dia_compra); localStorage.setItem('diaCompra', String(data.dia_compra)); }
      setNuvem('Tudo sincronizado ✓');
    } catch (erro) {
      setNuvem(String(erro).includes('sem convite')
        ? 'Este F-NOTAS é particular. Peça um convite a quem administra, ou monte o seu.'
        : 'Sem sincronizar agora. Tudo está guardado neste aparelho.');
    }
    await carregar();
  }

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setEmail(sessao?.user.email);
      setFoto(sessao?.user.user_metadata.avatar_url);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Sincroniza ao entrar, ao voltar para o app e quando a internet volta.
  useEffect(() => {
    if (!email) return;
    atualizar();
    const voltar = () => { if (!document.hidden) atualizar(); };
    window.addEventListener('online', voltar);
    document.addEventListener('visibilitychange', voltar);
    return () => { window.removeEventListener('online', voltar); document.removeEventListener('visibilitychange', voltar); };
  }, [email]);

  useEffect(() => {
    if (!email) return setTemChave(false);
    if (tela === 'nota') supabase.rpc('tem_chave').then(({ data, error }) => { if (!error) setTemChave(data); });
  }, [email, tela]);

  const { produtos, apelidos, movs, itens } = useMemo(() => {
    const de = <T,>(t: Tabela) => dados.filter((l) => l.tabela === t).map((l) => l.dados as unknown as T);
    return { produtos: de<Produto>('produtos'), apelidos: de<Apelido>('apelidos'), movs: de<Movimento>('movimentos'), itens: de<ItemLista>('lista') };
  }, [dados]);
  const lista = useMemo(() => montarLista(produtos, movs, apelidos, itens, diasAteCompra(diaCompra)), [produtos, movs, apelidos, itens, diaCompra]);
  const p = useMemo(() => placar(notas, listaCompleta), [notas, listaCompleta]);
  const fila = notas.filter((n) => !n.conferidaEm).sort((a, b) => a.criadaEm.localeCompare(b.criadaEm));
  const prontas = notas.filter((n) => n.conferidaEm).sort((a, b) => b.data!.localeCompare(a.data!));

  async function gravar(acao: () => Promise<unknown>) {
    try {
      await acao();
    } catch {
      setAviso('Não consegui salvar. Libere espaço no aparelho e tente de novo.');
      return false;
    }
    await carregar();
    if (email) atualizar();
    return true;
  }
  const guardar = (tabela: Tabela, itens: object[]) => gravar(async () => { for (const i of itens) await gravarLinha(tabela, i as { id: string }); });
  const limpo = (i: ItemLista): ItemLista => ({ ...i, quantidade: null, marcado: false, removido: false });

  async function conferir(nota: Nota, itensDaNota: ItemConferido[]) {
    const quando = new Date(`${nota.data}T12:00:00`);
    // Nota de hoje usa a hora atual, para ficar depois de uma contagem feita mais cedo.
    const momento = nota.data === new Date().toLocaleDateString('sv-SE') ? new Date().toISOString() : quando.toISOString();
    const vieram = new Set<string>();
    const novos = new Map<string, string>();
    const compras: Movimento[] = [];
    const ok = await gravar(async () => {
      for (const i of itensDaNota) {
        let id = i.produtoId || novos.get(chaveTexto(i.nome)) || '';
        if (!id) {
          id = crypto.randomUUID();
          novos.set(chaveTexto(i.nome), id);
          await gravarLinha('produtos', { id, nome: i.nome, unidade: i.unidade, minimo: 0 } as Produto);
        }
        // Aprende o nome usado por este fornecedor e o tamanho da embalagem.
        const antigo = apelidos.find((a) => chaveTexto(a.texto) === chaveTexto(i.texto) && chaveTexto(a.fornecedor) === chaveTexto(nota.loja!));
        await gravarLinha('apelidos', { id: antigo?.id ?? crypto.randomUUID(), produto_id: id, fornecedor: nota.loja!, texto: i.texto, fator: i.fator } as Apelido);
        const quantidade = i.quantidade * i.fator;
        const compra: Movimento = { id: crypto.randomUUID(), produto_id: id, tipo: 'compra', quantidade, preco: i.total > 0 ? i.total / quantidade : null, fornecedor: nota.loja, nota_id: nota.id, quando: momento };
        compras.push(compra);
        vieram.add(id);
        await gravarLinha('movimentos', compra);
      }
      await salvar({ ...nota, pendente: true });
    });
    if (!ok) return;

    const faltou = lista.filter((c) => c.linha.produto_id && !vieram.has(c.linha.produto_id)).map((c) => c.nome);
    const subiu = [...vieram].flatMap((id) => {
      const pct = alta([...movs, ...compras], id);
      return pct ? [`${produtos.find((x) => x.id === id)?.nome} +${qtd(pct)}%`] : [];
    });
    const nova = placar([...notas.filter((x) => x.id !== nota.id), nota], listaCompleta).medalhas.find((m, i) => m.feito && !p.medalhas[i].feito);
    setAviso([
      nova ? `🏆 Conquista: ${nova.nome}` : 'Uma a menos. 👏',
      vieram.size && faltou.length ? `Da lista não veio: ${faltou.join(', ')}.` : '',
      subiu.length ? `Subiu de preço: ${subiu.join(', ')}.` : '',
    ].filter(Boolean).join(' '));
  }

  async function excluir(n: Nota) {
    // Se já está na internet, marca para apagar lá também.
    await gravar(() => (n.dono ? salvar({ ...n, apagada: true, pendente: true }) : apagar(n.id)));
  }

  async function fotografar(e: React.ChangeEvent<HTMLInputElement>) {
    const foto = e.target.files?.[0];
    e.target.value = '';
    if (!foto) return;
    const ok = await gravar(async () => salvar({ id: crypto.randomUUID(), foto: await reduzir(foto).catch(() => foto), criadaEm: new Date().toISOString(), pendente: !!restauranteAtual() || undefined }));
    if (ok) { if (confere) setTela('conferir'); setAviso(confere ? 'Foto guardada. Boa!' : 'Foto enviada para o administrador conferir. Boa!'); }
  }

  function registrar(produtoId: string, tipo: 'contagem' | 'perda', quantidade: number) {
    guardar('movimentos', [{ id: crypto.randomUUID(), produto_id: produtoId, tipo, quantidade, quando: new Date().toISOString() }]);
    // Contagem nova refaz a sugestão deste produto.
    const linha = itens.find((i) => i.id === produtoId);
    if (tipo === 'contagem' && linha && pode('comprar')) guardar('lista', [limpo(linha)]);
  }

  function encerrar() {
    if (lista.length && lista.every((c) => c.linha.marcado)) { localStorage.setItem('lista100', '1'); setListaCompleta(true); setAviso('🏆 Lista 100% comprada!'); }
    guardar('lista', itens.map((i) => (i.produto_id ? limpo(i) : i.marcado ? { ...i, removido: true } : i)));
  }

  const ir = (t: Tela) => { setTela(t); setAviso(''); };
  const abas = ([['nota', '📷 Nota'], ['contar', '🔢 Contar'], ['comprar', '🛒 Comprar'], ['estoque', '📦 Estoque'], ['mais', '⋯ Mais']] as [Tela, string][]).filter(([t]) => pode(t));
  const passos: [boolean, string, Tela][] = [
    [!!email && temChave, email ? 'Colar a chave da IA' : 'Entrar com o Google e colar a chave da IA', email ? 'ia' : 'mais'],
    [notas.length > 0, confere ? 'Fotografar e conferir a primeira nota' : 'Fotografar a primeira nota', 'nota'],
    [movs.some((m) => m.tipo === 'contagem'), 'Fazer a primeira contagem', 'contar'],
  ];
  if (!confere) passos[0] = [!!email, 'Entrar com o Google', 'mais'];

  if (guia) return <main><Guia aoFechar={() => { localStorage.setItem('guiaVisto', '1'); setGuia(false); }} /></main>;

  return (
    <main className={tela === 'estoque' || tela === 'conferir' ? 'larga' : ''}>
      <header>
        <strong>F-NOTAS</strong>
        <span>Hoje: {p.hoje} ✓</span>
        <button className="conta" aria-label={email ? `Sua conta: ${email}` : 'Entrar'} title={email} onClick={() => ir('mais')}>
          {!email ? 'Entrar' : <>
            {/* Sem internet ou sem foto no Google, fica a primeira letra. */}
            <span aria-hidden="true">{email[0].toUpperCase()}</span>
            {foto && <img key={foto} src={foto} alt="" referrerPolicy="no-referrer" onError={() => setFoto(undefined)} />}
          </>}
        </button>
      </header>
      {aviso && <div className="aviso" role="status" onClick={() => setAviso('')}>{aviso}</div>}

      {tela === 'nota' && (
        <div>
          <p className="dica">Chegou a compra? Fotografe a nota inteira, com boa luz.</p>
          <label className="grande camera">
            📷 Fotografar nota
            <input type="file" accept="image/*" capture="environment" onChange={fotografar} />
          </label>
          {fila.length > 0 && (confere
            ? <button className="fraco" onClick={() => ir('conferir')}>Conferir {fila.length} pendente(s)</button>
            : <p className="dica">{fila.length} foto(s) esperando o administrador conferir.</p>)}
          {passos.some(([feito, , destino]) => !feito && pode(destino)) && <>
            <h2>Primeiros passos</h2>
            <ul>{passos.filter(([, , destino]) => pode(destino)).map(([feito, texto, destino]) => <li key={texto} className={feito ? 'falta' : ''}><button className="passo" onClick={() => ir(destino)}>{feito ? '✅' : '⬜'} {texto}</button></li>)}</ul>
          </>}
        </div>
      )}

      {tela === 'conferir' && confere && (fila[0]
        ? <Conferir key={fila[0].id} nota={fila[0]} faltam={fila.length} produtos={produtos} apelidos={apelidos} aoSalvar={conferir} aoApagar={() => excluir(fila[0])} />
        : <p className="dica">Nada pendente. Mesa limpa! 🎉</p>)}

      {tela === 'contar' && pode('contar') && <Contar produtos={produtos} movs={movs} pedido={pedido} aoAtender={() => setPedido(undefined)} aoRegistrar={registrar} />}
      {tela === 'comprar' && pode('comprar') && <Comprar lista={lista} aoMudar={(l) => guardar('lista', l)} aoEncerrar={encerrar} />}
      {tela === 'estoque' && pode('estoque') && <Estoque produtos={produtos} movs={movs} apelidos={apelidos} podeEditar={confere} aoSalvar={(x) => guardar('produtos', [x])} />}

      {tela === 'mais' && (
        <div>
          <Conta email={email} estado={nuvem} aoSincronizar={atualizar} />
          {email && <>
            {pode('ia') && <button className="fraco" onClick={() => ir('ia')}>🔑 Chave da IA</button>}
            <button className="fraco" onClick={() => ir('usuarios')}>👥 Usuários</button>
          </>}
          {email && <p className="dica">Seu perfil: <b>{nomeDe(permissoes)}</b></p>}
          {confere && <><h2>🧾 Notas conferidas</h2>
          {prontas.length
            ? <ul>{prontas.map((n) => <li key={n.id}><span>{n.loja}<small>{n.data!.split('-').reverse().join('/')}</small></span><b>{reais(n.valor!)}</b></li>)}</ul>
            : <p>Suas notas conferidas aparecem aqui.</p>}</>}
          <h2>🏆 Conquistas</h2>
          <ul>{p.medalhas.map((m) => <li key={m.nome} className={m.feito ? 'ganha' : 'falta'}><span>{m.nome}<small>{m.como}</small></span><b>{m.feito ? '🏆' : '○'}</b></li>)}</ul>
          <h2>🛠️ Do seu jeito</h2>
          <p>{AVISO_SOB_MEDIDA}</p>
          <a className="fraco" href={`mailto:${CONTATO}?subject=F-NOTAS`}>Falar comigo: {CONTATO}</a>
          <button className="fraco" onClick={() => setGuia(true)}>Ver o guia de novo</button>
        </div>
      )}

      {(tela === 'ia' || tela === 'usuarios') && email && pode(tela) && <>
        <button className="x" onClick={() => ir('mais')}>← Voltar</button>
        {tela === 'ia' ? <ChaveIA /> : <Usuarios email={email} aoMudar={atualizar} />}
      </>}

      <nav>{abas.map(([id, nome]) => <button key={id} aria-current={tela === id || (id === 'mais' && (tela === 'ia' || tela === 'usuarios'))} onClick={() => ir(id)}>{nome}</button>)}</nav>
    </main>
  );
}

// Só na versão publicada, para não guardar cópias velhas durante o desenvolvimento.
if (import.meta.env.PROD && !Capacitor.isNativePlatform() && location.protocol !== 'app:') navigator.serviceWorker?.register('./sw.js');
// Pede ao celular para não apagar as fotos quando faltar espaço.
navigator.storage?.persist?.();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
