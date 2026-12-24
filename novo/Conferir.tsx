import { useEffect, useState } from 'react';
import type { Nota } from './banco';
import { emTexto, numero, UNIDADES } from './comum';
import { acharApelido, chaveTexto, type Apelido, type Produto } from './estoque';
import { gaveta } from './gaveta';
import type { ItemLido } from './lerNota';

export interface ItemConferido { texto: string; produtoId: string; nome: string; unidade: string; quantidade: number; fator: number; total: number; }
interface Linha { id: string; texto: string; produto: string; nome: string; unidade: string; quantidade: string; fator: string; total: string; }

export function Foto({ foto }: { foto: Blob }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(foto);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [foto]);
  return url ? <img src={url} alt="Foto da nota" /> : null;
}

function montar(i: ItemLido, loja: string, produtos: Produto[], apelidos: Apelido[]): Linha {
  const ensinado = acharApelido(apelidos, loja, i.texto);
  const igual = produtos.find((p) => chaveTexto(p.nome) === chaveTexto(i.texto));
  const unidade = UNIDADES.find((u) => u.toLowerCase() === i.unidade?.toLowerCase()) ?? 'un';
  return {
    id: crypto.randomUUID(), texto: i.texto, produto: ensinado?.produto_id ?? igual?.id ?? 'novo', nome: i.texto, unidade,
    quantidade: emTexto(i.quantidade ?? 1), fator: emTexto(ensinado?.fator ?? 1), total: emTexto(i.total),
  };
}

export function Conferir({ nota, faltam, produtos, apelidos, aoSalvar, aoApagar }: {
  nota: Nota; faltam: number; produtos: Produto[]; apelidos: Apelido[];
  aoSalvar: (n: Nota, itens: ItemConferido[]) => void; aoApagar: () => void;
}) {
  const [loja, setLoja] = useState('');
  const [valor, setValor] = useState('');
  const [data, setData] = useState(new Date().toLocaleDateString('sv-SE'));
  const [itens, setItens] = useState<Linha[]>([]);
  const [estado, setEstado] = useState('🤖 Lendo a nota…');
  const [enviando, setEnviando] = useState(false);

  // A IA só preenche o que está vazio; quem confirma é a pessoa.
  useEffect(() => {
    let ativo = true;
    gaveta.lerNota(nota.foto).then((l) => {
      if (!ativo) return;
      if (l.loja) setLoja((v) => v || l.loja!);
      if (l.valor && l.valor > 0) setValor((v) => v || l.valor!.toFixed(2).replace('.', ','));
      if (l.data && /^\d{4}-\d{2}-\d{2}$/.test(l.data)) setData(l.data);
      const lidos = l.itens?.filter((i) => i.texto) ?? [];
      setItens((v) => (v.length ? v : lidos.map((i) => montar(i, l.loja ?? '', produtos, apelidos))));
      setEstado(l.loja && l.valor && l.data ? '🤖 Preenchido pela IA. Confira com a foto.' : '🤖 Não consegui ler tudo. Complete o que falta.');
    }).catch((e: Error) => ativo && setEstado(e.message));
    return () => { ativo = false; };
  }, [nota.id]);

  const mudar = (id: string, campo: Partial<Linha>) => setItens((v) => v.map((i) => (i.id === id ? { ...i, ...campo } : i)));
  const completo = (i: Linha) => i.produto === 'fora' || (numero(i.quantidade) > 0 && numero(i.fator) > 0 && (i.produto !== 'novo' || i.nome.trim() !== ''));
  const total = numero(valor);
  const pronto = loja.trim() !== '' && total > 0 && data !== '' && itens.every(completo);

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!pronto || enviando) return;
    setEnviando(true);
    aoSalvar(
      { ...nota, loja: loja.trim(), valor: total, data, conferidaEm: new Date().toISOString() },
      itens.filter((i) => i.produto !== 'fora').map((i) => ({
        texto: i.texto.trim() || i.nome.trim(), produtoId: i.produto === 'novo' ? '' : i.produto, nome: i.nome.trim(), unidade: i.unidade,
        quantidade: numero(i.quantidade), fator: numero(i.fator), total: numero(i.total) || 0,
      })),
    );
  }

  return (
    <form className="conferir" onSubmit={salvar}>
      <p className="dica largo">Compare com a foto, corrija e toque em Conferido. {faltam > 1 ? `Depois desta, mais ${faltam - 1}.` : 'É a última!'}</p>
      <div><Foto foto={nota.foto} /></div>
      <div>
        <p className="dica" role="status">{estado}</p>
        <label>Loja<input value={loja} onChange={(e) => setLoja(e.target.value)} /></label>
        <label>Valor total (R$)<input inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} /></label>
        <label>Data<input type="date" value={data} onChange={(e) => setData(e.target.value)} /></label>

        <h2>Itens que entram no estoque</h2>
        {!itens.length && <p className="dica">Nenhum item ainda. Toque em “Adicionar item”.</p>}
        {itens.map((i) => {
          const p = produtos.find((x) => x.id === i.produto);
          const unidade = p?.unidade ?? i.unidade;
          return (
            <fieldset key={i.id}>
              <legend>{i.texto || 'Item novo'}</legend>
              <label>Produto
                <select value={i.produto} onChange={(e) => mudar(i.id, { produto: e.target.value })}>
                  <option value="novo">➕ Produto novo</option>
                  <option value="fora">Não vai para o estoque</option>
                  {produtos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                </select>
              </label>
              {i.produto === 'novo' && <>
                <label>Nome<input value={i.nome} onChange={(e) => mudar(i.id, { nome: e.target.value })} /></label>
                <label>Contar em<select value={i.unidade} onChange={(e) => mudar(i.id, { unidade: e.target.value })}>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select></label>
              </>}
              {i.produto !== 'fora' && <div className="trio">
                <label>Veio<input inputMode="decimal" value={i.quantidade} onChange={(e) => mudar(i.id, { quantidade: e.target.value })} /></label>
                <label>Cada um tem ({unidade})<input inputMode="decimal" value={i.fator} onChange={(e) => mudar(i.id, { fator: e.target.value })} /></label>
                <label>Total R$<input inputMode="decimal" value={i.total} onChange={(e) => mudar(i.id, { total: e.target.value })} /></label>
              </div>}
            </fieldset>
          );
        })}
        <button type="button" className="fraco" onClick={() => setItens((v) => [...v, montar({ texto: '' }, loja, produtos, [])])}>Adicionar item</button>

        <button className="grande" disabled={!pronto || enviando}>Conferido ✓</button>
        {!pronto && <p className="dica">Falta preencher loja, valor, data ou algum item.</p>}
        <button type="button" className="fraco" onClick={() => confirm('Apagar esta foto?') && aoApagar()}>Apagar foto</button>
      </div>
    </form>
  );
}
