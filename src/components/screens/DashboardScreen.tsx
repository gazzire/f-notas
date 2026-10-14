import React from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { formatarMoeda } from '../../utils/fiscalValidators';
import { diagnosticarDocumento } from '../../utils/diagnostico';
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  PackageCheck,
  PackageX,
  FileClock,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

interface DashboardScreenProps {
  onNavegarPara: (tela: string, docId?: string) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavegarPara }) => {
  const { documentos, produtos, titulosFinanceiros } = useFiscal();

  // 1. Cálculos Financeiros
  const titulosPagar = titulosFinanceiros.filter((t) => t.tipo === 'PAGAR');
  const titulosReceber = titulosFinanceiros.filter((t) => t.tipo === 'RECEBER');

  const totalPagarPrevisto = titulosPagar
    .filter((t) => t.status === 'PREVISTO' || t.status === 'VENCIDO')
    .reduce((acc, t) => acc + t.valor, 0);

  const totalReceberPrevisto = titulosReceber
    .filter((t) => t.status === 'PREVISTO' || t.status === 'VENCIDO')
    .reduce((acc, t) => acc + t.valor, 0);

  const totalPagoRealizado = titulosPagar
    .filter((t) => t.status === 'PAGO')
    .reduce((acc, t) => acc + (t.valorPago || t.valor), 0);

  const totalRecebidoRealizado = titulosReceber
    .filter((t) => t.status === 'RECEBIDO')
    .reduce((acc, t) => acc + (t.valorPago || t.valor), 0);

  const saldoRealizado = totalRecebidoRealizado - totalPagoRealizado;

  // 2. Compras e Vendas do Mês (Documentos Confirmados)
  const docsConfirmados = documentos.filter((d) => d.statusConferencia === 'CONFIRMADO');
  const totalCompras = docsConfirmados
    .filter((d) => d.operacao === 'COMPRA')
    .reduce((acc, d) => acc + d.totais.valorTotal, 0);

  // 3. Alertas de Estoque Crítico
  const produtosAlertaEstoque = produtos.filter(
    (p) => p.controlarEstoque && p.estoqueAtual <= p.estoqueMinimo
  );

  // 4. Documentos Pendentes de Conferência
  const docsPendentes = documentos.filter((d) => d.statusConferencia === 'PENDENTE');
  const valorPendente = docsPendentes.reduce((a, d) => a + diagnosticarDocumento(d).totalEfetivo, 0);
  const pontosPendentes = docsPendentes.reduce((a, d) => a + diagnosticarDocumento(d).erros.length, 0);
  const falhasDrive = documentos.filter((d) => (d as any).erroSincronizacao).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Alerta de Documentos Aguardando Conferência Obrigatória */}
      {docsPendentes.length > 0 && (
        <div className="bg-[#FFF7ED] border border-[#FDBA74] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs animate-fade-in">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-700 shrink-0">
              <FileClock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-amber-950 text-base">
                {docsPendentes.length} nota(s) não lançada(s) · {formatarMoeda(valorPendente)}
              </h3>
              <p className="text-xs text-amber-900 mt-0.5">
                Motivo: aguardando conferência. Os produtos já estão na planilha de Estoque como "A conferir".
                {pontosPendentes > 0 && ` ${pontosPendentes} ponto(s) identificado(s) para revisar.`}
                {falhasDrive > 0 && ` ${falhasDrive} nota(s) com falha de gravação no Drive.`}
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavegarPara('conferencia', docsPendentes[0].id)}
            className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition shadow-xs shrink-0"
          >
            <span>Iniciar Conferência Agora</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Grid de Métricas Financeiras Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Saldo Caixa Realizado */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Saldo Realizado em Caixa</span>
            <div className="p-2 bg-teal-50 rounded-xl text-teal-700">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-extrabold mt-3 ${saldoRealizado >= 0 ? 'text-teal-700' : 'text-rose-600'}`}>
            {formatarMoeda(saldoRealizado)}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2">
            <span>Recebido: {formatarMoeda(totalRecebidoRealizado)}</span>
            <span>•</span>
            <span>Pago: {formatarMoeda(totalPagoRealizado)}</span>
          </div>
        </div>

        {/* Card 2: Contas a Pagar Previstas */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Contas a Pagar (Previsto)</span>
            <div className="p-2 bg-rose-50 rounded-xl text-rose-600">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-rose-600 mt-3">
            {formatarMoeda(totalPagarPrevisto)}
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            {titulosPagar.filter((t) => t.status === 'PREVISTO').length} duplicatas a vencer
          </div>
        </div>

        {/* Card 3: Contas a Receber Previstas */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Contas a Receber (Previsto)</span>
            <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-blue-600 mt-3">
            {formatarMoeda(totalReceberPrevisto)}
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            {titulosReceber.filter((t) => t.status === 'PREVISTO').length} recebimentos aguardados
          </div>
        </div>

        {/* Card 4: Compras Totais de Documentos Fiscais */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Compras Lançadas</span>
            <div className="p-2 bg-purple-50 rounded-xl text-purple-600">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-3">
            {formatarMoeda(totalCompras)}
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            {docsConfirmados.filter((d) => d.operacao === 'COMPRA').length} nota(s) conferida(s)
            {docsPendentes.length > 0 && <span className="block text-amber-700 font-semibold">+ {formatarMoeda(valorPendente)} aguardando conferência</span>}
          </div>
        </div>
      </div>

      {/* Seções em Duas Colunas: Alertas de Estoque + Documentos Recentes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Painel de Estoque Crítico */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <PackageX className="w-4 h-4 text-amber-600" />
              <h3 className="font-bold text-slate-900 text-sm">Alertas de Estoque Mínimo</h3>
            </div>
            <button
              onClick={() => onNavegarPara('produtos')}
              className="text-xs text-teal-700 hover:underline font-semibold"
            >
              Ver Catálogo
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {produtosAlertaEstoque.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 flex flex-col items-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2 opacity-80" />
                <span>Nenhum produto abaixo do estoque mínimo. Estoque em níveis saudáveis!</span>
              </div>
            ) : (
              produtosAlertaEstoque.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 bg-amber-50/50 border border-amber-200/80 rounded-xl text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-900 block">{p.nome}</span>
                    <span className="text-[11px] text-slate-500">
                      Cód: {p.codigo} • Mínimo estipulado: {p.estoqueMinimo} {p.unidade}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="px-2.5 py-1 bg-amber-100 text-amber-900 font-bold rounded-lg text-xs">
                      {p.estoqueAtual} {p.unidade}
                    </span>
                    <span className="block text-[10px] text-amber-700 mt-1 font-medium">Reposição necessária</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Painel de Últimos Documentos Lançados e Rastreabilidade */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-700" />
              <h3 className="font-bold text-slate-900 text-sm">Últimos Documentos Fiscais</h3>
            </div>
            <button
              onClick={() => onNavegarPara('documentos')}
              className="text-xs text-teal-700 hover:underline font-semibold"
            >
              Histórico Completo
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {documentos.slice(0, 4).map((d) => (
              <div
                key={d.id}
                onClick={() => onNavegarPara('conferencia', d.id)}
                className="flex items-center justify-between p-3 bg-slate-50/70 hover:bg-slate-100/80 border border-slate-200/70 rounded-xl text-xs cursor-pointer transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">
                      {d.tipo} nº {d.numero}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        d.statusConferencia === 'CONFIRMADO'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : d.statusConferencia === 'CANCELADO'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {d.statusConferencia}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-0.5 block truncate max-w-xs">
                    {d.emitente.razaoSocial || 'Emitente não informado'}
                  </span>
                </div>

                <div className="text-right">
                  <span className="font-bold text-slate-900 text-xs block">
                    {formatarMoeda(d.totais.valorTotal)}
                  </span>
                  <span className="text-[10px] text-slate-500">{d.dataEmissao}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
