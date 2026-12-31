import { Capacitor } from '@capacitor/core';
import { useState } from 'react';
import { Etiquetas } from './Etiquetas';
import { emTexto, numero, qtd, reais, UNIDADES } from './comum';
import { alta, embalagemDe, gastoSemanal, saldo, sugestao, ultimaCompra, type Apelido, type Movimento, type Produto } from './estoque';

export function Estoque({ produtos, movs, apelidos, podeEditar, aoSalvar }: { produtos: Produto[]; movs: Movimento[]; apelidos: Apelido[]; podeEditar: boolean; aoSalvar: (p: Produto) => void }) {
  const [nome, setNome] = useState('');
  const [unidade, setUnidade] = useState('un');
  const [etiquetas, setEtiquetas] = useState(false);
  const linhas = [...produtos].sort((a, b) => a.nome.localeCompare(b.nome)).map((p) => ({
    p, saldo: saldo(movs, p.id), gasto: gastoSemanal(movs, p.id), comprar: sugestao(p, movs, embalagemDe(apelidos, p.id)),
    preco: ultimaCompra(movs, p.id)?.preco, alta: alta(movs, p.id),
  }));

  function baixar() {
    const celula = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const csv = [['Produto', 'Unidade', 'Saldo', 'Mínimo', 'Gasto por semana', 'Comprar', 'Último preço'],
      ...linhas.map((l) => [l.p.nome, l.p.unidade, emTexto(l.saldo), emTexto(l.p.minimo), emTexto(l.gasto ?? undefined), emTexto(l.comprar), emTexto(l.preco ?? undefined)])]
      .map((r) => r.map(celula).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'estoque.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // No app instalado o endereço é interno: o QR não abriria na câmera de outro aparelho.
  const naWeb = !Capacitor.isNativePlatform() && location.protocol.startsWith('http');

  if (etiquetas) return <Etiquetas produtos={linhas.map((l) => l.p)} aoFechar={() => setEtiquetas(false)} />;

  return (
    <div>
      <p className="dica">{podeEditar ? 'Ajuste o mínimo de cada produto: é a reserva que você quer ter sempre.' : 'Saldo e preços de cada produto.'}</p>
      {!linhas.length && <p className="dica">Vazio. Confira uma nota ou cadastre um produto abaixo.</p>}
      {linhas.length > 0 && <div className="rolar"><table>
        <thead><tr><th>Produto</th><th>Saldo</th><th>Mínimo</th><th>Gasto/sem.</th><th>Comprar</th><th>Último preço</th></tr></thead>
        <tbody>{linhas.map((l) => (
          <tr key={l.p.id}>
            <td>{l.p.nome}</td>
            <td>{qtd(l.saldo)} {l.p.unidade}</td>
            <td>{!podeEditar ? qtd(l.p.minimo) : <input className="curto" aria-label={`Mínimo de ${l.p.nome}`} inputMode="decimal" key={l.p.minimo} defaultValue={emTexto(l.p.minimo)}
              onBlur={(e) => { const v = numero(e.target.value); if (v >= 0 && v !== l.p.minimo) aoSalvar({ ...l.p, minimo: v }); }} />}</td>
            <td>{l.gasto === null ? '—' : qtd(l.gasto)}</td>
            <td>{l.comprar ? qtd(l.comprar) : '—'}</td>
            <td>{l.preco ? reais(l.preco) : '—'}{l.alta && <b className="subiu"> +{qtd(l.alta)}%</b>}</td>
          </tr>
        ))}</tbody>
      </table></div>}
      {podeEditar && <form className="linha" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) { aoSalvar({ id: crypto.randomUUID(), nome: nome.trim(), unidade, minimo: 0 }); setNome(''); } }}>
        <input aria-label="Nome do produto" placeholder="Novo produto" value={nome} onChange={(e) => setNome(e.target.value)} />
        <select aria-label="Unidade" value={unidade} onChange={(e) => setUnidade(e.target.value)}>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select>
        <button>Cadastrar</button>
      </form>}
      {linhas.length > 0 && naWeb && <button className="fraco" onClick={() => setEtiquetas(true)}>Etiquetas com QR Code</button>}
      {linhas.length > 0 && !Capacitor.isNativePlatform() && <button className="fraco" onClick={baixar}>Baixar planilha (Excel)</button>}
    </div>
  );
}
