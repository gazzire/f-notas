import { useState } from 'react';
import { numero, qtd } from './comum';
import { dia } from './conquistas';
import { saldo, type Movimento, type Produto } from './estoque';

export function Contar({ produtos, movs, pedido, aoAtender, aoRegistrar }: {
  pedido?: string; aoAtender: () => void; // produto lido em uma etiqueta
  produtos: Produto[]; movs: Movimento[]; aoRegistrar: (produtoId: string, tipo: 'contagem' | 'perda', quantidade: number) => void;
}) {
  const [texto, setTexto] = useState('');
  const [pulados, setPulados] = useState<string[]>([]);
  const hoje = dia(new Date().toISOString());
  // O que já foi contado hoje não volta: dá para parar e continuar depois.
  const contados = new Set(movs.filter((m) => m.tipo === 'contagem' && dia(m.quando) === hoje).map((m) => m.produto_id));
  const compras = (id: string) => movs.filter((m) => m.produto_id === id && m.tipo === 'compra').length;
  const faltam = produtos.filter((p) => !contados.has(p.id) && !pulados.includes(p.id)).sort((a, b) => compras(b.id) - compras(a.id));
  const lido = produtos.find((x) => x.id === pedido);
  const p = lido ?? faltam[0];

  if (!produtos.length) return <section><p className="dica">Ainda não há produtos. Eles aparecem quando você confere a primeira nota, ou cadastre em Estoque.</p></section>;
  // Nunca troca por outro produto: a pessoa contaria a prateleira errada.
  if (pedido && !lido) return (
    <section>
      <p className="dica">O produto desta etiqueta não está neste aparelho. Entre com a sua conta e espere sincronizar.</p>
      <button className="fraco" onClick={aoAtender}>Contar os outros</button>
    </section>
  );
  if (!p) return (
    <section>
      <p className="dica">Contagem de hoje feita. 🎉 A lista já está atualizada em Comprar.</p>
      {pulados.length > 0 && <button className="fraco" onClick={() => setPulados([])}>Voltar aos {pulados.length} pulados</button>}
    </section>
  );

  const valor = numero(texto);
  const valido = texto.trim() !== '' && valor >= 0;
  const registrar = (tipo: 'contagem' | 'perda') => { aoRegistrar(p.id, tipo, valor); setTexto(''); aoAtender(); };
  const ultima = movs.filter((m) => m.produto_id === p.id && m.tipo === 'contagem').sort((a, b) => Date.parse(a.quando) - Date.parse(b.quando)).at(-1);

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (valido) registrar('contagem'); }}>
      <p className="dica">Quanto tem agora? Faltam {faltam.length}.</p>
      <h1>{p.nome}</h1>
      <p className="dica">{ultima ? `Última contagem: ${qtd(ultima.quantidade)} ${p.unidade}` : 'Primeira contagem'} · mínimo {qtd(p.minimo)} · previsto {qtd(saldo(movs, p.id))}</p>
      <label>Quantidade ({p.unidade})<input key={p.id} autoFocus inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} /></label>
      <button className="grande" disabled={!valido}>Próximo</button>
      <button type="button" className="fraco" disabled={!valido || valor === 0} onClick={() => registrar('perda')}>Joguei fora essa quantidade</button>
      <button type="button" className="fraco" onClick={() => { setPulados([...pulados, p.id]); setTexto(''); aoAtender(); }}>Pular</button>
    </form>
  );
}
