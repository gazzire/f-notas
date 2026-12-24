import { useState } from 'react';
import { emTexto, numero, qtd, reais } from './comum';
import { alta, embalagemDe, sinal, sugestao, ultimaCompra, type Apelido, type ItemLista, type Movimento, type Produto, type Sinal } from './estoque';

export interface Compra { linha: ItemLista; nome: string; unidade: string; quantidade?: number; sinal: Sinal; preco?: number; alta: number | null; }

/** Lista = o que as contas sugerem + o que a pessoa acrescentou, mudou ou tirou. */
export function montarLista(produtos: Produto[], movs: Movimento[], apelidos: Apelido[], itens: ItemLista[], dias: number): Compra[] {
  const linhas = new Map(itens.map((i) => [i.id, i]));
  const dosProdutos = produtos.flatMap((p): Compra[] => {
    // Para produto, o id da linha é o id do produto: dois aparelhos nunca duplicam.
    const linha = linhas.get(p.id) ?? { id: p.id, produto_id: p.id, marcado: false, removido: false };
    const quantidade = linha.quantidade ?? sugestao(p, movs, embalagemDe(apelidos, p.id));
    if (linha.removido || (!quantidade && !linha.marcado)) return [];
    return [{ linha, nome: p.nome, unidade: p.unidade, quantidade, sinal: sinal(p, movs, dias), preco: ultimaCompra(movs, p.id)?.preco ?? undefined, alta: alta(movs, p.id) }];
  });
  const livres = itens.filter((i) => !i.produto_id && !i.removido)
    .map((linha): Compra => ({ linha, nome: linha.texto ?? '', unidade: '', sinal: 'amarelo', alta: null }));
  const ordem = { vermelho: 0, amarelo: 1, verde: 2 };
  return [...dosProdutos, ...livres].sort((a, b) => Number(a.linha.marcado) - Number(b.linha.marcado) || ordem[a.sinal] - ordem[b.sinal] || a.nome.localeCompare(b.nome));
}

const ROTULO = { vermelho: '🔴 Comprar já', amarelo: '🟡 Atenção', verde: '🟢 Tranquilo' };

export function Comprar({ lista, aoMudar, aoEncerrar }: { lista: Compra[]; aoMudar: (linhas: ItemLista[]) => void; aoEncerrar: () => void }) {
  const [novo, setNovo] = useState('');
  const total = lista.reduce((s, c) => s + (c.preco ?? 0) * (c.quantidade ?? 0), 0);
  const texto = () => `Lista de compras\n${lista.filter((c) => !c.linha.marcado).map((c) => `- ${c.nome}${c.quantidade ? `: ${qtd(c.quantidade)} ${c.unidade}` : ''}`).join('\n')}`;

  return (
    <div>
      <p className="dica">No mercado, toque no item para marcar. Para mudar a quantidade, digite no campo.</p>
      {!lista.length && <p className="dica">Nada para comprar. 🟢 Conte o estoque ou acrescente um item abaixo.</p>}
      <ul>
        {lista.map((c) => (
          <li key={c.linha.id} className={c.linha.marcado ? 'falta' : ''}>
            <label className="marcar">
              <input type="checkbox" checked={c.linha.marcado} onChange={(e) => aoMudar([{ ...c.linha, marcado: e.target.checked }])} />
              <span>{c.nome}<small>{ROTULO[c.sinal]}{c.alta ? ` · preço subiu ${qtd(c.alta)}%` : ''}</small></span>
            </label>
            {c.linha.produto_id && <>
              <input className="curto" aria-label={`Quantidade de ${c.nome}`} inputMode="decimal" key={c.quantidade} defaultValue={emTexto(c.quantidade)}
                onBlur={(e) => { const v = numero(e.target.value); if (v > 0 && v !== c.quantidade) aoMudar([{ ...c.linha, quantidade: v }]); }} />
              <small>{c.unidade}</small>
            </>}
            <button className="x" aria-label={`Tirar ${c.nome} da lista`} onClick={() => aoMudar([{ ...c.linha, removido: true }])}>✕</button>
          </li>
        ))}
      </ul>
      <form className="linha" onSubmit={(e) => { e.preventDefault(); if (novo.trim()) { aoMudar([{ id: crypto.randomUUID(), texto: novo.trim(), marcado: false, removido: false }]); setNovo(''); } }}>
        <input aria-label="Outro item" placeholder="Outro item (ex.: guardanapo)" value={novo} onChange={(e) => setNovo(e.target.value)} />
        <button>Acrescentar</button>
      </form>
      {total > 0 && <p className="dica">Estimativa: <b>{reais(total)}</b> (pelos últimos preços)</p>}
      {lista.length > 0 && <>
        <a className="fraco" href={`https://wa.me/?text=${encodeURIComponent(texto())}`} target="_blank" rel="noreferrer">Enviar pelo WhatsApp</a>
        <button className="fraco" onClick={() => confirm('Encerrar esta compra e começar uma lista nova?') && aoEncerrar()}>Encerrar compra</button>
      </>}
    </div>
  );
}
