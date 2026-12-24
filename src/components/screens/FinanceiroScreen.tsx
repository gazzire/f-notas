import React, { useState } from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { FormaPagamento, TituloFinanceiro } from '../../types';
import { formatarCpfCnpj, formatarMoeda } from '../../utils/fiscalValidators';
import {
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle,
  Clock,
  Calendar,
  Search,
  DollarSign,
  X
} from 'lucide-react';

export const FinanceiroScreen: React.FC = () => {
  const { titulosFinanceiros, liquidarTitulo } = useFiscal();
  const [tipoAtivo, setTipoAtivo] = useState<'TODOS' | 'PAGAR' | 'RECEBER'>('TODOS');
  const [statusAtivo, setStatusAtivo] = useState<string>('TODOS');
  const [busca, setBusca] = useState('');
  const [tituloParaLiquidar, setTituloParaLiquidar] = useState<TituloFinanceiro | null>(null);

  const [valorPagoForm, setValorPagoForm] = useState<number>(0);
  const [formaPagamentoForm, setFormaPagamentoForm] = useState<FormaPagamento>('PIX');

  const titulosFiltrados = titulosFinanceiros.filter((t) => {
    const matchTipo = tipoAtivo === 'TODOS' || t.tipo === tipoAtivo;
    const matchStatus = statusAtivo === 'TODOS' || t.status === statusAtivo;
    const matchBusca =
      busca.trim() === '' ||
      t.pessoa.toLowerCase().includes(busca.toLowerCase()) ||
      t.categoria.toLowerCase().includes(busca.toLowerCase()) ||
      (t.documentoNumero && t.documentoNumero.includes(busca)) ||
      t.historico.toLowerCase().includes(busca.toLowerCase());

    return matchTipo && matchStatus && matchBusca;
  });

  const totalPagarPrevisto = titulosFinanceiros
    .filter((t) => t.tipo === 'PAGAR' && (t.status === 'PREVISTO' || t.status === 'VENCIDO'))
    .reduce((acc, t) => acc + t.valor, 0);

  const totalPagarRealizado = titulosFinanceiros
    .filter((t) => t.tipo === 'PAGAR' && t.status === 'PAGO')
    .reduce((acc, t) => acc + (t.valorPago || t.valor), 0);

  const totalReceberPrevisto = titulosFinanceiros
    .filter((t) => t.tipo === 'RECEBER' && (t.status === 'PREVISTO' || t.status === 'VENCIDO'))
    .reduce((acc, t) => acc + t.valor, 0);

  const totalReceberRealizado = titulosFinanceiros
    .filter((t) => t.tipo === 'RECEBER' && t.status === 'RECEBIDO')
    .reduce((acc, t) => acc + (t.valorPago || t.valor), 0);

  const handleAbrirModalBaixa = (titulo: TituloFinanceiro) => {
    setTituloParaLiquidar(titulo);
    setValorPagoForm(titulo.valor);
    setFormaPagamentoForm(titulo.formaPagamento || 'PIX');
  };

  const handleConfirmarBaixa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tituloParaLiquidar) return;
    liquidarTitulo(tituloParaLiquidar.id, Number(valorPagoForm), formaPagamentoForm);
    setTituloParaLiquidar(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Financeiro: Contas a Pagar & Receber</h2>
        <p className="text-xs text-slate-500 mt-1">
          Separação rigorosa entre faturamento/emissão de nota e movimentações financeiras efetivamente realizadas.
        </p>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>A Pagar (Previsto / Em Aberto)</span>
            <div className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-rose-600 mt-2">
            {formatarMoeda(totalPagarPrevisto)}
          </div>
          <span className="text-[10px] text-slate-400">Duplicatas aguardando liquidação</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pago (Realizado)</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-2">
            {formatarMoeda(totalPagarRealizado)}
          </div>
          <span className="text-[10px] text-slate-400">Saídas comprovadas no caixa</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>A Receber (Previsto)</span>
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-blue-600 mt-2">
            {formatarMoeda(totalReceberPrevisto)}
          </div>
          <span className="text-[10px] text-slate-400">Entradas a prazo esperadas</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Recebido (Realizado)</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-2">
            {formatarMoeda(totalReceberRealizado)}
          </div>
          <span className="text-[10px] text-slate-400">Entradas compensadas</span>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setTipoAtivo('TODOS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              tipoAtivo === 'TODOS'
                ? 'bg-teal-50 text-teal-800 border border-teal-200'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Todos os Títulos
          </button>
          <button
            onClick={() => setTipoAtivo('PAGAR')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
              tipoAtivo === 'PAGAR'
                ? 'bg-rose-50 text-rose-800 border border-rose-200'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Contas a Pagar</span>
          </button>
          <button
            onClick={() => setTipoAtivo('RECEBER')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
              tipoAtivo === 'RECEBER'
                ? 'bg-blue-50 text-blue-800 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Contas a Receber</span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusAtivo}
            onChange={(e) => setStatusAtivo(e.target.value)}
            className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
          >
            <option value="TODOS">Todos os Status</option>
            <option value="PREVISTO">Previsto / Em Aberto</option>
            <option value="PAGO">Pago</option>
            <option value="RECEBIDO">Recebido</option>
            <option value="ESTORNADO">Estornado / Cancelado</option>
          </select>

          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por fornecedor/cliente..."
            className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Lista de Títulos */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Tipo</th>
                <th className="py-3 px-4">Pessoa (Fornecedor / Cliente)</th>
                <th className="py-3 px-4">Parcela</th>
                <th className="py-3 px-4">Vencimento</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {titulosFiltrados.map((tit) => {
                const liquidado = tit.status === 'PAGO' || tit.status === 'RECEBIDO';
                return (
                  <tr key={tit.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 font-bold text-[10px] uppercase px-2 py-0.5 rounded-full ${
                          tit.tipo === 'PAGAR'
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : 'bg-blue-50 text-blue-800 border border-blue-200'
                        }`}
                      >
                        {tit.tipo === 'PAGAR' ? 'A Pagar' : 'A Receber'}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">{tit.pessoa}</span>
                      <span className="text-[10px] text-slate-400">
                        {tit.cnpjCpf ? formatarCpfCnpj(tit.cnpjCpf) : 'Consumidor / Balcão'}
                        {tit.documentoNumero && ` • Doc nº ${tit.documentoNumero}`}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600">
                      {tit.parcelaNumero}/{tit.totalParcelas}
                    </td>

                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {tit.dataVencimento}
                    </td>

                    <td className="py-3 px-4 text-slate-500">{tit.categoria}</td>

                    <td className="py-3 px-4 text-right font-bold text-sm text-slate-900">
                      {formatarMoeda(tit.valor)}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          liquidado
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : tit.status === 'ESTORNADO'
                            ? 'bg-slate-100 text-slate-500'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {liquidado ? <CheckCircle className="w-3 h-3 text-emerald-600" /> : <Clock className="w-3 h-3 text-amber-600" />}
                        {tit.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      {!liquidado && tit.status !== 'ESTORNADO' ? (
                        <button
                          type="button"
                          onClick={() => handleAbrirModalBaixa(tit)}
                          className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold transition"
                        >
                          {tit.tipo === 'PAGAR' ? 'Baixar Pagamento' : 'Registrar Recebimento'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {tit.dataLiquidacao ? `Liquidado em ${tit.dataLiquidacao}` : 'Concluído'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Baixa */}
      {tituloParaLiquidar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {tituloParaLiquidar.tipo === 'PAGAR' ? 'Registrar Pagamento' : 'Registrar Recebimento'}
              </h3>
              <button
                onClick={() => setTituloParaLiquidar(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmarBaixa} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="text-slate-500">Favorecido / Sacado:</div>
                <div className="font-bold text-slate-900 text-sm">{tituloParaLiquidar.pessoa}</div>
                <div className="text-[11px] text-slate-500">
                  Parcela {tituloParaLiquidar.parcelaNumero}/{tituloParaLiquidar.totalParcelas} • Vencimento: {tituloParaLiquidar.dataVencimento}
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-medium">Valor Efetivamente Pago / Recebido (R$):</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={valorPagoForm}
                  onChange={(e) => setValorPagoForm(Number(e.target.value))}
                  className="w-full mt-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold text-sm text-right focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-medium">Forma de Liquidação:</label>
                <select
                  value={formaPagamentoForm}
                  onChange={(e) => setFormaPagamentoForm(e.target.value as FormaPagamento)}
                  className="w-full mt-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                >
                  <option value="PIX">PIX</option>
                  <option value="BOLETO">Boleto Bancário</option>
                  <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                  <option value="CARTAO_DEBITO">Cartão de Débito</option>
                  <option value="DINHEIRO">Dinheiro em Espécie</option>
                  <option value="TRANSFERENCIA">Transferência / TED</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTituloParaLiquidar(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  Confirmar Baixa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
