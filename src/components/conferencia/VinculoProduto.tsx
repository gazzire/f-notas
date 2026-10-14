import React, { useMemo, useState } from 'react';
import { Plus, Link2, Ban, Search, Check, X, Sparkles } from 'lucide-react';
import { ItemFiscal, Produto } from '../../types';

const norm = (s: string) =>
  (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const tokens = (s: string) => new Set(norm(s).split(' ').filter((t) => t.length > 1));

/** Semelhança 0..1 entre o item da nota e um produto cadastrado (EAN igual = 1). */
export function semelhanca(item: any, p: Produto): number {
  if (item.codigoBarras && p.codigoBarrasEan && String(item.codigoBarras) === String(p.codigoBarrasEan)) return 1;
  const a = tokens(`${item.descricaoPadronizada || ''} ${item.descricao || ''}`);
  const b = tokens(p.nome);
  if (!a.size || !b.size) return 0;
  let comum = 0;
  b.forEach((t) => { if (a.has(t) || [...a].some((x) => x.length > 2 && (x.startsWith(t) || t.startsWith(x)))) comum++; });
  return comum / b.size;
}

export function sugerirProduto(item: any, produtos: Produto[]): Produto | undefined {
  let melhor: Produto | undefined, nota = 0;
  for (const p of produtos) { const s = semelhanca(item, p); if (s > nota) { nota = s; melhor = p; } }
  return nota >= 0.6 ? melhor : undefined;
}

interface Props {
  item: ItemFiscal;
  produtos: Produto[];
  disabled?: boolean;
  onEscolher: (valor: 'novo' | 'ignorar' | string) => void;
  onNomeNovo: (nome: string) => void;
}

export function VinculoProduto({ item, produtos, disabled, onEscolher, onNomeNovo }: Props) {
  const it: any = item;
  const [buscando, setBuscando] = useState(false);
  const [q, setQ] = useState('');
  const vinculado = it.statusVinculo === 'vinculado' && it.produtoCadastradoId ? produtos.find((p) => p.id === it.produtoCadastradoId) : undefined;
  const ignorado = it.statusVinculo === 'ignorado';
  const decidido = !!vinculado || ignorado || it.statusVinculo === 'novo_produto';
  const sugestao = !decidido ? sugerirProduto(it, produtos) : undefined;
  const modo = vinculado ? 'vinculo' : ignorado ? 'ignorar' : 'novo';

  const resultados = useMemo(() => {
    const termo = norm(q);
    return produtos
      .map((p) => ({ p, s: termo ? (norm(p.nome).includes(termo) || norm(p.codigo).includes(termo) ? 2 : 0) + semelhanca({ descricao: q }, p) : semelhanca(it, p) }))
      .filter((r) => !termo || r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 8);
  }, [q, produtos, it.descricao, it.descricaoPadronizada]);

  const escolher = (v: string) => { onEscolher(v); setBuscando(false); setQ(''); };
  const btn = (ativo: boolean) =>
    `flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] font-semibold border transition ${
      ativo ? 'bg-teal-600 border-teal-600 text-white shadow-sm' : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400'
    } disabled:opacity-50`;

  return (
    <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 space-y-2 text-xs">
      {/* Situação do item, em linguagem simples */}
      {sugestao ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2">
          <span className="flex-1 text-amber-900">
            <Sparkles className="inline w-3.5 h-3.5 mr-1 text-amber-600" />
            Parece ser <strong>{sugestao.nome}</strong> <span className="text-amber-700">(saldo {sugestao.estoqueAtual} {sugestao.unidade})</span>
          </span>
          <div className="flex gap-2">
            <button type="button" disabled={disabled} onClick={() => escolher(sugestao.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-semibold"><Check className="w-3.5 h-3.5" /> Vincular</button>
            <button type="button" disabled={disabled} onClick={() => escolher('novo')} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold">Não, é outro</button>
          </div>
        </div>
      ) : vinculado ? (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-900">
          <Check className="inline w-3.5 h-3.5 mr-1" /> Entra no estoque de <strong>{vinculado.nome}</strong>{' '}
          <span className="text-emerald-700">(saldo {vinculado.estoqueAtual} → {vinculado.estoqueAtual + (Number(it.quantidade) || 0)} {vinculado.unidade})</span>
        </div>
      ) : ignorado ? (
        <div className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-slate-600">Não entra no estoque (consumo, serviço ou uso interno).</div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-900">
          <span className="shrink-0"><Plus className="inline w-3.5 h-3.5 mr-1" />Será cadastrado como</span>
          <input
            value={it.descricaoPadronizada || it.descricao || ''}
            onChange={(e) => onNomeNovo(e.target.value)}
            disabled={disabled}
            className="flex-1 min-w-0 bg-white border border-emerald-200 rounded-md px-2 py-1 font-semibold text-slate-900"
          />
        </div>
      )}

      {/* Três escolhas claras */}
      {!disabled && (
        <div className="flex gap-2">
          <button type="button" className={btn(modo === 'novo' && !sugestao)} onClick={() => escolher('novo')}><Plus className="w-3.5 h-3.5" /> Novo produto</button>
          <button type="button" className={btn(modo === 'vinculo' || buscando)} onClick={() => setBuscando((b) => !b)}><Link2 className="w-3.5 h-3.5" /> Já tenho este</button>
          <button type="button" className={btn(modo === 'ignorar')} onClick={() => escolher('ignorar')}><Ban className="w-3.5 h-3.5" /> Não controlar</button>
        </div>
      )}

      {/* Busca no catálogo */}
      {buscando && !disabled && (
        <div className="rounded-xl border border-slate-200 bg-white p-2 space-y-1 shadow-sm">
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto cadastrado (nome ou código)" className="flex-1 bg-transparent outline-none text-xs" />
            <button type="button" onClick={() => setBuscando(false)} aria-label="Fechar busca"><X className="w-3.5 h-3.5 text-slate-400" /></button>
          </div>
          {produtos.length === 0 ? (
            <p className="px-2 py-2 text-slate-500">Nenhum produto cadastrado ainda. Use <strong>Novo produto</strong>.</p>
          ) : resultados.length === 0 ? (
            <p className="px-2 py-2 text-slate-500">Nada encontrado para "{q}".</p>
          ) : (
            resultados.map(({ p }) => (
              <button key={p.id} type="button" onClick={() => escolher(p.id)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-teal-50 ${p.id === it.produtoCadastradoId ? 'bg-teal-50' : ''}`}>
                <span className="min-w-0">
                  <span className="block font-semibold text-slate-900 truncate">{p.nome}</span>
                  <span className="block text-[10px] text-slate-500">{p.codigo} · {p.categoria}</span>
                </span>
                <span className="shrink-0 text-[11px] text-slate-600">{p.estoqueAtual} {p.unidade}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
