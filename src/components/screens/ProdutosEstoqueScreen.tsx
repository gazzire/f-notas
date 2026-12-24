import React, { useState } from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { useToast } from '../../context/ToastContext';
import { Produto } from '../../types';
import { formatarMoeda } from '../../utils/fiscalValidators';
import {
  Package,
  History,
  Plus,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  CheckCircle2,
  X,
  ShoppingCart,
  Copy,
  Download,
  Sparkles,
  Filter,
  Check,
  Flame,
  ArrowRight
} from 'lucide-react';

interface SugestaoItem {
  produto: Produto;
  quantidadeSugerida: number;
  custoEstimadoUnitario: number;
  custoTotal: number;
}

export const ProdutosEstoqueScreen: React.FC = () => {
  const { produtos, movimentosEstoque, cadastrarProduto, ajustarEstoqueManual } = useFiscal();
  const { adicionarToast } = useToast();
  const [abaAtiva, setAbaAtiva] = useState<'catalogo' | 'kardex'>('catalogo');
  const [busca, setBusca] = useState('');
  const [apenasAlerta, setApenasAlerta] = useState(false);
  const [modalNovoProdutoAberto, setModalNovoProdutoAberto] = useState(false);
  const [modalAjusteAberto, setModalAjusteAberto] = useState<Produto | null>(null);
  const [modalSugestaoComprasAberto, setModalSugestaoComprasAberto] = useState(false);
  const [itensSugestao, setItensSugestao] = useState<SugestaoItem[]>([]);
  const [copiadoSucesso, setCopiadoSucesso] = useState(false);

  // Form de novo produto
  const [novoProd, setNovoProd] = useState({
    codigo: '',
    codigoBarrasEan: '',
    nome: '',
    categoria: 'Insumos',
    unidade: 'UN',
    estoqueAtual: 0,
    estoqueMinimo: 5,
    custoMedio: 0,
    precoVenda: 0,
    controlarEstoque: true,
    ncmPadrao: '',
    ativo: true,
  });

  // Form de ajuste manual
  const [novoSaldoAjuste, setNovoSaldoAjuste] = useState<number>(0);
  const [motivoAjuste, setMotivoAjuste] = useState('');

  // Identificação e classificação de alerta de estoque
  const getSeveridadeAlerta = (p: Produto): 'CRITICO' | 'ABAIXO' | 'LIMITE' | 'NORMAL' => {
    if (!p.controlarEstoque) return 'NORMAL';
    if (p.estoqueAtual === 0 || p.estoqueAtual <= p.estoqueMinimo * 0.3) return 'CRITICO';
    if (p.estoqueAtual < p.estoqueMinimo) return 'ABAIXO';
    if (p.estoqueAtual === p.estoqueMinimo) return 'LIMITE';
    return 'NORMAL';
  };

  const produtosEmAlerta = produtos.filter((p) => getSeveridadeAlerta(p) !== 'NORMAL');
  const produtosCriticosCount = produtos.filter((p) => getSeveridadeAlerta(p) === 'CRITICO').length;

  const produtosFiltrados = produtos.filter((p) => {
    const severidade = getSeveridadeAlerta(p);
    const matchAlerta = !apenasAlerta || severidade !== 'NORMAL';

    const matchBusca =
      p.nome.toLowerCase().includes(busca.toLowerCase()) ||
      p.codigo.toLowerCase().includes(busca.toLowerCase()) ||
      p.categoria.toLowerCase().includes(busca.toLowerCase()) ||
      (p.codigoBarrasEan && p.codigoBarrasEan.includes(busca));

    return matchAlerta && matchBusca;
  });

  // Gerar lista de sugestão de compras para produtos em alerta
  const abrirModalSugestaoCompras = (produtosAlvo?: Produto[]) => {
    const listaAlvo = produtosAlvo && produtosAlvo.length > 0 ? produtosAlvo : produtosEmAlerta;

    if (listaAlvo.length === 0) {
      adicionarToast({
        tipo: 'info',
        titulo: 'Estoque Abastecido',
        mensagem: 'Todos os produtos estão com níveis de estoque acima do mínimo estabelecido.',
      });
      return;
    }

    // Calcular quantidade sugerida: restabelecer para 2x o estoque mínimo ou no mínimo reposição necessária
    const sugestoes: SugestaoItem[] = listaAlvo.map((prod) => {
      const meta = prod.estoqueMinimo * 2;
      const deficit = Math.max(1, meta - prod.estoqueAtual);
      return {
        produto: prod,
        quantidadeSugerida: deficit,
        custoEstimadoUnitario: prod.custoMedio,
        custoTotal: parseFloat((deficit * prod.custoMedio).toFixed(2)),
      };
    });

    setItensSugestao(sugestoes);
    setModalSugestaoComprasAberto(true);
  };

  const handleAlterarQtdSugestao = (idx: number, novaQtd: number) => {
    const atualizados = [...itensSugestao];
    const item = atualizados[idx];
    const qtd = Math.max(1, Number(novaQtd));
    atualizados[idx] = {
      ...item,
      quantidadeSugerida: qtd,
      custoTotal: parseFloat((qtd * item.custoEstimadoUnitario).toFixed(2)),
    };
    setItensSugestao(atualizados);
  };

  const totalInvestimentoSugerido = itensSugestao.reduce((acc, it) => acc + it.custoTotal, 0);

  const copiarPedidoParaClipboard = () => {
    const linhas = itensSugestao.map(
      (it, i) =>
        `${i + 1}. [${it.produto.codigo}] ${it.produto.nome}\n   Qtd a Comprar: ${it.quantidadeSugerida} ${it.produto.unidade} (Saldo Atual: ${it.produto.estoqueAtual})\n   Custo Médio Est.: ${formatarMoeda(it.custoEstimadoUnitario)} | Subtotal: ${formatarMoeda(it.custoTotal)}`
    );

    const textoCompleto = `PEDIDO DE REPOSIÇÃO DE ESTOQUE - FISCALFLOW\nData: ${new Date().toLocaleDateString('pt-BR')}\nItens: ${itensSugestao.length}\nInvestimento Estimado: ${formatarMoeda(totalInvestimentoSugerido)}\n\n${linhas.join('\n\n')}\n\nGerado automaticamente pelo controle inteligente de estoque mínimo.`;

    navigator.clipboard.writeText(textoCompleto);
    setCopiadoSucesso(true);
    setTimeout(() => setCopiadoSucesso(false), 2500);

    adicionarToast({
      tipo: 'sucesso',
      titulo: 'Lista de Compras Copiada',
      mensagem: 'O pedido de reposição formatado foi copiado para a área de transferência.',
    });
  };

  const baixarSugestaoCsv = () => {
    const cabecalho = 'CODIGO,DESCRICAO,UNIDADE,ESTOQUE_ATUAL,ESTOQUE_MINIMO,QTD_SUGERIDA,CUSTO_UNITARIO,CUSTO_TOTAL\n';
    const linhas = itensSugestao
      .map(
        (it) =>
          `"${it.produto.codigo}","${it.produto.nome}","${it.produto.unidade}",${it.produto.estoqueAtual},${it.produto.estoqueMinimo},${it.quantidadeSugerida},${it.custoEstimadoUnitario.toFixed(2)},${it.custoTotal.toFixed(2)}`
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + cabecalho + linhas], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sugestao_Compras_Estoque_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    adicionarToast({
      tipo: 'sucesso',
      titulo: 'Planilha Exportada',
      mensagem: 'Sugestão de compras exportada em formato CSV.',
    });
  };

  const handleSalvarNovoProduto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoProd.nome.trim() || !novoProd.codigo.trim()) {
      alert('Preencha ao menos o Código e a Descrição do produto.');
      return;
    }
    cadastrarProduto(novoProd);
    setModalNovoProdutoAberto(false);
    setNovoProd({
      codigo: '',
      codigoBarrasEan: '',
      nome: '',
      categoria: 'Insumos',
      unidade: 'UN',
      estoqueAtual: 0,
      estoqueMinimo: 5,
      custoMedio: 0,
      precoVenda: 0,
      controlarEstoque: true,
      ncmPadrao: '',
      ativo: true,
    });
    adicionarToast({
      tipo: 'sucesso',
      titulo: 'Produto Cadastrado',
      mensagem: `Produto "${novoProd.nome}" adicionado com controle de estoque ativo.`,
    });
  };

  const handleConfirmarAjuste = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAjusteAberto) return;
    if (!motivoAjuste.trim()) {
      alert('A justificativa do ajuste é obrigatória para rastreabilidade e auditoria.');
      return;
    }
    ajustarEstoqueManual(modalAjusteAberto.id, Number(novoSaldoAjuste), motivoAjuste);
    setModalAjusteAberto(null);
    setMotivoAjuste('');
    adicionarToast({
      tipo: 'sucesso',
      titulo: 'Estoque Ajustado',
      mensagem: `Saldo do produto "${modalAjusteAberto.nome}" ajustado para ${novoSaldoAjuste} ${modalAjusteAberto.unidade}.`,
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header com Abas e Ações */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Produtos & Controle de Estoque</h2>
          <p className="text-xs text-slate-400 mt-1">
            Gestão de catálogo, alertas visuais de estoque mínimo, sugestões de compras e histórico rastreável (Kardex).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {produtosEmAlerta.length > 0 && (
            <button
              onClick={() => abrirModalSugestaoCompras()}
              className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold shadow-lg shadow-amber-950/30 transition"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Gerar Sugestões de Compra ({produtosEmAlerta.length})</span>
            </button>
          )}

          <button
            onClick={() => setModalNovoProdutoAberto(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg transition"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Produto</span>
          </button>
        </div>
      </div>

      {/* BANNER DE ALERTA VISUAL DE ESTOQUE MÍNIMO */}
      {produtosEmAlerta.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-slate-900 border border-amber-500/40 rounded-2xl p-4 sm:p-5 shadow-xl relative overflow-hidden animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white text-base">
                    Alerta de Estoque: {produtosEmAlerta.length} item(ns) atingiram ou estão abaixo do estoque mínimo
                  </h3>
                  {produtosCriticosCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-extrabold uppercase flex items-center gap-1">
                      <Flame className="w-3 h-3 text-rose-400" />
                      {produtosCriticosCount} Crítico(s)
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                  Itens com saldo insuficiente para manter a operação sem interrupções. Você pode filtrar a tabela abaixo ou gerar um pedido de reposição com quantidades e custos sugeridos.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setApenasAlerta((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                  apenasAlerta
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-amber-300 border-amber-500/30 hover:bg-slate-850'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>{apenasAlerta ? 'Exibindo Apenas Alertas' : 'Filtrar Itens em Alerta'}</span>
              </button>

              <button
                type="button"
                onClick={() => abrirModalSugestaoCompras()}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Sugerir Compras</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navegação entre Abas */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setAbaAtiva('catalogo')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            abaAtiva === 'catalogo'
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Catálogo de Produtos ({produtos.length})</span>
        </button>

        <button
          onClick={() => setAbaAtiva('kardex')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            abaAtiva === 'kardex'
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Kardex / Histórico de Movimentações ({movimentosEstoque.length})</span>
        </button>
      </div>

      {/* CONTEÚDO DA ABA 1: CATÁLOGO */}
      {abaAtiva === 'catalogo' && (
        <div className="space-y-4">
          {/* Barra de Busca & Filtros Rápidos */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por código, nome, EAN ou categoria..."
                className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => setApenasAlerta((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                  apenasAlerta
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {apenasAlerta ? 'Mostrando Apenas Alertas' : `Ver Alertas (${produtosEmAlerta.length})`}
                </span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Cód. / EAN</th>
                    <th className="py-3 px-4">Descrição do Produto</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4 text-right">Custo Médio</th>
                    <th className="py-3 px-4 text-right">Preço Venda</th>
                    <th className="py-3 px-4 text-center">Estoque Atual</th>
                    <th className="py-3 px-4 text-center">Status / Alerta</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {produtosFiltrados.map((prod) => {
                    const severidade = getSeveridadeAlerta(prod);
                    const emAlerta = severidade !== 'NORMAL';

                    return (
                      <tr
                        key={prod.id}
                        className={`transition ${
                          severidade === 'CRITICO'
                            ? 'bg-rose-500/5 hover:bg-rose-500/10'
                            : severidade === 'ABAIXO'
                            ? 'bg-amber-500/5 hover:bg-amber-500/10'
                            : 'hover:bg-slate-850/50'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-white block">{prod.codigo}</span>
                          {prod.codigoBarrasEan && (
                            <span className="text-[10px] text-slate-500 font-mono">
                              EAN: {prod.codigoBarrasEan}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-200 block">{prod.nome}</span>
                          {prod.ncmPadrao && (
                            <span className="text-[10px] text-slate-500 font-mono">
                              NCM: {prod.ncmPadrao}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-slate-400">{prod.categoria}</td>

                        <td className="py-3 px-4 text-right font-medium text-slate-300">
                          {formatarMoeda(prod.custoMedio)}
                        </td>

                        <td className="py-3 px-4 text-right font-medium text-emerald-400">
                          {formatarMoeda(prod.precoVenda)}
                        </td>

                        <td className="py-3 px-4 text-center">
                          {prod.controlarEstoque ? (
                            <div className="inline-flex flex-col items-center">
                              <span
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                                  severidade === 'CRITICO'
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                                    : severidade === 'ABAIXO'
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : severidade === 'LIMITE'
                                    ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40'
                                    : 'bg-slate-800 text-white'
                                }`}
                              >
                                {prod.estoqueAtual} {prod.unidade}
                              </span>
                              <span className="text-[10px] text-slate-500 mt-0.5">
                                Mín: {prod.estoqueMinimo} {prod.unidade}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-500 text-[11px]">Sem controle</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-center">
                          {severidade === 'CRITICO' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                              <Flame className="w-3 h-3 text-rose-400" />
                              Crítico / Zerado
                            </span>
                          )}
                          {severidade === 'ABAIXO' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              <AlertTriangle className="w-3 h-3 text-amber-400" />
                              Abaixo do Mínimo
                            </span>
                          )}
                          {severidade === 'LIMITE' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/40">
                              <AlertTriangle className="w-3 h-3 text-yellow-400" />
                              No Limite
                            </span>
                          )}
                          {severidade === 'NORMAL' && prod.controlarEstoque && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              Adequado
                            </span>
                          )}
                          {!prod.controlarEstoque && (
                            <span className="text-slate-500 text-[10px]">Não controlado</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {emAlerta && (
                              <button
                                type="button"
                                onClick={() => abrirModalSugestaoCompras([prod])}
                                className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500 hover:text-slate-950 text-amber-300 rounded-lg text-xs font-semibold transition"
                                title="Gerar sugestão de compra para este item"
                              >
                                Comprar
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setModalAjusteAberto(prod);
                                setNovoSaldoAjuste(prod.estoqueAtual);
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg text-xs font-medium transition"
                            >
                              Ajustar Saldo
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 2: KARDEX (HISTÓRICO RASTREÁVEL) */}
      {abaAtiva === 'kardex' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Registros imutáveis de entradas por nota fiscal, saídas de venda e correções auditáveis.
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Data / Hora</th>
                  <th className="py-3 px-4">Produto</th>
                  <th className="py-3 px-4">Tipo Movimento</th>
                  <th className="py-3 px-4 text-center">Qtd Movimentada</th>
                  <th className="py-3 px-4 text-center">Saldo Resultante</th>
                  <th className="py-3 px-4 text-right">Custo Total</th>
                  <th className="py-3 px-4">Origem / Documento</th>
                  <th className="py-3 px-4">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {movimentosEstoque.map((mov) => (
                  <tr key={mov.id} className="hover:bg-slate-850/50 transition">
                    <td className="py-3 px-4 text-slate-300 font-mono text-[11px] whitespace-nowrap">
                      {mov.data.replace('T', ' ').slice(0, 16)}
                    </td>

                    <td className="py-3 px-4 font-semibold text-white">
                      {mov.produtoNome}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          mov.tipo === 'ENTRADA'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : mov.tipo === 'SAIDA'
                            ? 'bg-blue-500/20 text-blue-400'
                            : mov.tipo === 'ESTORNO'
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {mov.tipo === 'ENTRADA' && <ArrowDownLeft className="w-3 h-3" />}
                        {mov.tipo === 'SAIDA' && <ArrowUpRight className="w-3 h-3" />}
                        {mov.tipo}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center font-bold text-white">
                      {mov.tipo === 'SAIDA' ? `-${mov.quantidade}` : `+${mov.quantidade}`}
                    </td>

                    <td className="py-3 px-4 text-center font-mono text-slate-300">
                      {mov.saldoResultante}
                    </td>

                    <td className="py-3 px-4 text-right font-medium text-slate-200">
                      {formatarMoeda(mov.valorTotal)}
                    </td>

                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {mov.motivo}
                    </td>

                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {mov.usuario}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DE SUGESTÕES DE COMPRA E REPOSIÇÃO RÁPIDA */}
      {modalSugestaoComprasAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    Sugestões de Compra para Reposição de Estoque
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Quantidades calculadas para restabelecer o estoque de segurança ideal.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setModalSugestaoComprasAberto(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Conteúdo da Tabela de Sugestão */}
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-center justify-between">
                <span>
                  <strong>{itensSugestao.length} item(ns)</strong> requerem reposição imediata.
                </span>
                <span>
                  Investimento Total Estimado: <strong className="text-white text-sm">{formatarMoeda(totalInvestimentoSugerido)}</strong>
                </span>
              </div>

              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[10px] uppercase font-semibold">
                    <tr>
                      <th className="p-3">Produto</th>
                      <th className="p-3 text-center">Saldo Atual</th>
                      <th className="p-3 text-center">Mínimo</th>
                      <th className="p-3 text-center w-36">Qtd a Comprar</th>
                      <th className="p-3 text-right">Custo Médio</th>
                      <th className="p-3 text-right">Subtotal Estimado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {itensSugestao.map((it, idx) => (
                      <tr key={it.produto.id} className="hover:bg-slate-850/50">
                        <td className="p-3">
                          <span className="font-semibold text-white block">{it.produto.nome}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            Cód: {it.produto.codigo}
                          </span>
                        </td>

                        <td className="p-3 text-center">
                          <span className="font-bold text-rose-400">
                            {it.produto.estoqueAtual} {it.produto.unidade}
                          </span>
                        </td>

                        <td className="p-3 text-center text-slate-300">
                          {it.produto.estoqueMinimo} {it.produto.unidade}
                        </td>

                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              min={1}
                              step="any"
                              value={it.quantidadeSugerida}
                              onChange={(e) => handleAlterarQtdSugestao(idx, Number(e.target.value))}
                              className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-center font-bold text-amber-300 text-xs focus:border-emerald-500 focus:outline-none"
                            />
                            <span className="text-[10px] text-slate-400">{it.produto.unidade}</span>
                          </div>
                        </td>

                        <td className="p-3 text-right text-slate-300">
                          {formatarMoeda(it.custoEstimadoUnitario)}
                        </td>

                        <td className="p-3 text-right font-bold text-white">
                          {formatarMoeda(it.custoTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Rodapé com Ações de Cópia e Exportação */}
            <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copiarPedidoParaClipboard}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition"
                  title="Copiar texto formatado para WhatsApp ou e-mail"
                >
                  {copiadoSucesso ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiadoSucesso ? 'Copiado!' : 'Copiar Texto para Fornecedor'}</span>
                </button>

                <button
                  type="button"
                  onClick={baixarSugestaoCsv}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition"
                  title="Baixar planilha CSV"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Planilha (.CSV)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setModalSugestaoComprasAberto(false)}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-md"
              >
                Concluir Visualização
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Novo Produto */}
      {modalNovoProdutoAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Cadastrar Novo Produto</h3>
              <button
                onClick={() => setModalNovoProdutoAberto(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarNovoProduto} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-medium">Código Interno *</label>
                  <input
                    type="text"
                    required
                    value={novoProd.codigo}
                    onChange={(e) => setNovoProd({ ...novoProd, codigo: e.target.value })}
                    placeholder="Ex: CAF-002"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-medium">Código de Barras (EAN)</label>
                  <input
                    type="text"
                    value={novoProd.codigoBarrasEan}
                    onChange={(e) => setNovoProd({ ...novoProd, codigoBarrasEan: e.target.value })}
                    placeholder="Ex: 7891234567890"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-medium">Descrição Completa *</label>
                <input
                  type="text"
                  required
                  value={novoProd.nome}
                  onChange={(e) => setNovoProd({ ...novoProd, nome: e.target.value })}
                  placeholder="Ex: Grãos de Café Torrado Tipo Bourbon 500g"
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 font-medium">Categoria</label>
                  <input
                    type="text"
                    value={novoProd.categoria}
                    onChange={(e) => setNovoProd({ ...novoProd, categoria: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-medium">Unidade</label>
                  <select
                    value={novoProd.unidade}
                    onChange={(e) => setNovoProd({ ...novoProd, unidade: e.target.value })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="UN">UN (Unidade)</option>
                    <option value="KG">KG (Quilo)</option>
                    <option value="LT">LT (Litro)</option>
                    <option value="CX">CX (Caixa)</option>
                    <option value="PCT">PCT (Pacote)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-medium">NCM Padrão</label>
                  <input
                    type="text"
                    maxLength={8}
                    value={novoProd.ncmPadrao}
                    onChange={(e) => setNovoProd({ ...novoProd, ncmPadrao: e.target.value })}
                    placeholder="09012100"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 font-medium">Estoque Mínimo</label>
                  <input
                    type="number"
                    value={novoProd.estoqueMinimo}
                    onChange={(e) => setNovoProd({ ...novoProd, estoqueMinimo: Number(e.target.value) })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-medium">Custo Unitário (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={novoProd.custoMedio}
                    onChange={(e) => setNovoProd({ ...novoProd, custoMedio: Number(e.target.value) })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-medium">Preço Venda (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={novoProd.precoVenda}
                    onChange={(e) => setNovoProd({ ...novoProd, precoVenda: Number(e.target.value) })}
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalNovoProdutoAberto(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold"
                >
                  Salvar Produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Ajuste Manual de Estoque */}
      {modalAjusteAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">Ajuste Manual de Inventário</h3>
            <p className="text-xs text-slate-400">
              Produto: <strong className="text-white">{modalAjusteAberto.nome}</strong> (Saldo Atual: {modalAjusteAberto.estoqueAtual} {modalAjusteAberto.unidade})
            </p>

            <form onSubmit={handleConfirmarAjuste} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 font-medium">Novo Saldo Físico Contado:</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={novoSaldoAjuste}
                  onChange={(e) => setNovoSaldoAjuste(Number(e.target.value))}
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                />
              </div>

              <div>
                <label className="text-slate-400 font-medium">Justificativa Obrigatória (Auditoria):</label>
                <textarea
                  required
                  rows={3}
                  value={motivoAjuste}
                  onChange={(e) => setMotivoAjuste(e.target.value)}
                  placeholder="Ex: Contagem física de inventário periódico / Perda por quebra"
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-xl p-3 text-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalAjusteAberto(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold"
                >
                  Confirmar Ajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
