import React, { useState, useEffect } from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { useToast } from '../../context/ToastContext';
import { DocumentoFiscal, FormaPagamento, ItemFiscal } from '../../types';
import { DocumentViewer } from '../conferencia/DocumentViewer';
import {
  validarChaveAcesso,
  validarCpfCnpj,
  formatarMoeda,
  formatarCpfCnpj,
  formatarChaveAcesso,
} from '../../utils/fiscalValidators';
import {
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Plus,
  Trash2,
  Undo2,
  Package,
  Layers,
  Sparkles,
  Link,
  ShieldCheck,
  Building,
  Calendar,
  CreditCard,
  Edit2,
  HardDrive,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { useGoogleDrive } from '../../context/GoogleDriveContext';
import { DiagnosticoBox } from '../common/DiagnosticoBox';
import { VinculoProduto, sugerirProduto } from '../conferencia/VinculoProduto';
import { diagnosticarDocumento } from '../../utils/diagnostico';

interface ConferenciaScreenProps {
  documentoId: string | null;
  onVoltarParaDocumentos: () => void;
  onSelecionarOutroDoc: (id: string) => void;
}

export const ConferenciaScreen: React.FC<ConferenciaScreenProps> = ({
  documentoId,
  onVoltarParaDocumentos,
  onSelecionarOutroDoc,
}) => {
  const {
    documentos,
    produtos,
    atualizarDocumento,
    confirmarDocumento,
    rejeitarDocumento,
    estornarDocumento,
  } = useFiscal();
  const { adicionarToast } = useToast();
  const {
    user: googleUser,
    sincronizarDocumento,
    sincronizarEstoque,
    lancarEntradasPendentes,
    retirarDoEstoqueDrive,
    isSincronizando: isSincronizandoDrive,
  } = useGoogleDrive();

  // Fixa o documento aberto: depois de confirmar, a tela não pula para outra nota
  const idFixoRef = React.useRef<string | null>(null);
  if (documentoId) idFixoRef.current = documentoId;
  const docAtivo =
    documentos.find((d) => d.id === (documentoId || idFixoRef.current)) ||
    documentos.find((d) => d.statusConferencia === 'PENDENTE') ||
    documentos[0];

  const [docLocal, setDocLocal] = useState<DocumentoFiscal | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);
  const [modalEstornoAberto, setModalEstornoAberto] = useState(false);
  const [motivoEstorno, setMotivoEstorno] = useState('');
  const [modoEdicaoAtivo, setModoEdicaoAtivo] = useState(true);

  useEffect(() => {
    if (docAtivo) {
      idFixoRef.current = docAtivo.id;
      const d: any = JSON.parse(JSON.stringify(docAtivo));
      d.emitente = { cnpjCpf: '', razaoSocial: '', ...(d.emitente || {}) };
      d.destinatario = { cnpjCpf: '', razaoSocial: '', ...(d.destinatario || {}) };
      d.totais = { valorProdutos: 0, valorFrete: 0, valorSeguro: 0, valorDesconto: 0, outrasDespesas: 0, valorTotal: 0, ...(d.totais || {}) };
      d.cobranca = { formaPagamento: '', condicao: 'A_VISTA', ...(d.cobranca || {}), parcelas: (d.cobranca && d.cobranca.parcelas) || [] };
      d.itens = (d.itens || []).map((it: any) => ({ quantidade: 0, valorUnitario: 0, valorTotal: 0, unidade: 'UN', descricao: '', ...it }));
      d.inconsistencias = d.inconsistencias || [];
      setDocLocal(d);
      setFeedbackMsg(null);
    }
  }, [docAtivo?.id]);

  if (!docLocal) {
    return (
      <div className="text-center py-20 bg-white border border-slate-200 rounded-2xl p-8">
        <Package className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">Nenhum documento selecionado</h3>
        <p className="text-sm text-slate-500 mt-1">Selecione ou capture um documento fiscal para conferência.</p>
        <button
          onClick={onVoltarParaDocumentos}
          className="mt-4 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold transition"
        >
          Ver Todos os Documentos
        </button>
      </div>
    );
  }

  // Cálculos dinâmicos de consistência
  const validacaoEmitente = validarCpfCnpj(docLocal.emitente.cnpjCpf);
  const validacaoChave = docLocal.chaveAcesso ? validarChaveAcesso(docLocal.chaveAcesso) : null;

  const somaItens = docLocal.itens.reduce((acc, it) => acc + (it.valorTotal || 0), 0);
  const totalEsperado =
    somaItens +
    (docLocal.totais.valorFrete || 0) +
    (docLocal.totais.valorSeguro || 0) +
    (docLocal.totais.outrasDespesas || 0) -
    (docLocal.totais.valorDesconto || 0);

  const diferencaAritmetica = Math.abs((docLocal.totais.valorTotal || 0) - totalEsperado);
  const temDivergenciaMatematica = diferencaAritmetica > 0.05;

  const itensSemVinculo = docLocal.itens.filter(
    (i) => i.statusVinculo === 'pendente' || (!i.produtoCadastradoId && i.statusVinculo !== 'novo_produto' && i.statusVinculo !== 'ignorado')
  );

  const semCondicaoFinanceira =
    !docLocal.cobranca.parcelas || docLocal.cobranca.parcelas.length === 0;

  // Total de bloqueios ativos
  // Nada bloqueia a confirmação: tudo vira aviso claro (produtos novos são cadastrados e pagamento sem parcelas vira à vista)
  const bloqueiosAtivos = 0;

  const handleItemCampo = (idx: number, campo: string, valor: any) => {
    const itens = [...docLocal.itens];
    const it: any = { ...itens[idx], [campo]: valor };
    if (campo === 'quantidade' || campo === 'valorUnitario') {
      it.valorTotal = Math.round((Number(it.quantidade) || 0) * (Number(it.valorUnitario) || 0) * 100) / 100;
    }
    itens[idx] = it;
    setDocLocal({ ...docLocal, itens });
    atualizarDocumento(docLocal.id, { itens });
  };
  const handleAdicionarItem = () => {
    const itens = [...docLocal.itens, { id: `item-${Date.now()}`, codigo: '', descricao: 'Novo item', quantidade: 1, unidade: 'UN', valorUnitario: 0, valorTotal: 0, desconto: 0, statusVinculo: 'novo_produto', controlarEstoque: true } as any];
    setDocLocal({ ...docLocal, itens });
    atualizarDocumento(docLocal.id, { itens });
  };
  const handleRemoverItem = (idx: number) => {
    const itens = docLocal.itens.filter((_, i) => i !== idx);
    setDocLocal({ ...docLocal, itens });
    atualizarDocumento(docLocal.id, { itens });
  };
  const handleTotalNota = (valor: number) => {
    const totais = { ...docLocal.totais, valorTotal: valor };
    setDocLocal({ ...docLocal, totais });
    atualizarDocumento(docLocal.id, { totais });
  };

  const handleChangeDoc = (campo: string, valor: any) => {
    const atualizado = { ...docLocal, [campo]: valor };
    setDocLocal(atualizado);
    atualizarDocumento(docLocal.id, { [campo]: valor });
  };

  const handleEmitenteChange = (campo: string, valor: string) => {
    const emitente = { ...docLocal.emitente, [campo]: valor };
    const atualizado = { ...docLocal, emitente };
    setDocLocal(atualizado);
    atualizarDocumento(docLocal.id, { emitente });
  };

  const handleItemChange = (itemIndex: number, campo: keyof ItemFiscal, valor: any) => {
    const novosItens = [...docLocal.itens];
    const itemAtual = { ...novosItens[itemIndex], [campo]: valor };

    if (campo === 'quantidade' || campo === 'valorUnitario') {
      const q = campo === 'quantidade' ? Number(valor) : itemAtual.quantidade;
      const v = campo === 'valorUnitario' ? Number(valor) : itemAtual.valorUnitario;
      itemAtual.valorTotal = parseFloat((q * v).toFixed(2));
    }

    novosItens[itemIndex] = itemAtual;
    const atualizado = { ...docLocal, itens: novosItens };
    setDocLocal(atualizado);
    atualizarDocumento(docLocal.id, { itens: novosItens });
  };

  const handleItemVinculoChange = (itemIndex: number, produtoId: string) => {
    const novosItens = [...docLocal.itens];
    const itemAtual = { ...novosItens[itemIndex] };

    if (produtoId === 'novo') {
      itemAtual.statusVinculo = 'novo_produto';
      itemAtual.produtoCadastradoId = undefined;
      itemAtual.produtoCadastradoNome = `(Criar novo: ${itemAtual.descricao})`;
      itemAtual.controlarEstoque = true;
    } else if (produtoId === 'ignorar') {
      itemAtual.statusVinculo = 'ignorado';
      itemAtual.produtoCadastradoId = undefined;
      itemAtual.produtoCadastradoNome = undefined;
      itemAtual.controlarEstoque = false;
    } else {
      const prod = produtos.find((p) => p.id === produtoId);
      itemAtual.statusVinculo = 'vinculado';
      itemAtual.produtoCadastradoId = produtoId;
      itemAtual.produtoCadastradoNome = prod ? prod.nome : undefined;
      itemAtual.controlarEstoque = prod ? prod.controlarEstoque : true;
    }

    novosItens[itemIndex] = itemAtual;
    setDocLocal({ ...docLocal, itens: novosItens });
    atualizarDocumento(docLocal.id, { itens: novosItens });
  };

  const sugestoesPendentes = docLocal.itens
    .map((it, idx) => ({ idx, p: !['vinculado', 'novo_produto', 'ignorado'].includes(it.statusVinculo as any) ? sugerirProduto(it, produtos) : undefined }))
    .filter((x) => x.p);
  const aplicarVinculos = (f: (it: any, idx: number) => any) => {
    const itens = docLocal.itens.map((it, idx) => f({ ...it }, idx));
    setDocLocal({ ...docLocal, itens });
    atualizarDocumento(docLocal.id, { itens });
  };
  const aceitarSugestoes = () => {
    const mapa = new Map(sugestoesPendentes.map((x) => [x.idx, x.p!]));
    aplicarVinculos((it, idx) => {
      const p = mapa.get(idx);
      return p ? { ...it, statusVinculo: 'vinculado', produtoCadastradoId: p.id, produtoCadastradoNome: p.nome, controlarEstoque: p.controlarEstoque } : it;
    });
    adicionarToast({ tipo: 'sucesso', titulo: 'Sugestões aceitas', mensagem: `${mapa.size} item(ns) vinculado(s) a produtos já cadastrados.` });
  };
  const todosComoNovos = () =>
    aplicarVinculos((it) => (it.statusVinculo === 'vinculado' || it.statusVinculo === 'ignorado' ? it : { ...it, statusVinculo: 'novo_produto', produtoCadastradoId: undefined, controlarEstoque: true }));

  const handleTotaisChange = (campo: string, valor: number) => {
    const totais = { ...docLocal.totais, [campo]: valor };
    setDocLocal({ ...docLocal, totais });
    atualizarDocumento(docLocal.id, { totais });
  };

  const handleDefinirParcelaPadrao = () => {
    const parcelas = [
      {
        numero: 1,
        vencimento: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        valor: docLocal.totais.valorTotal,
      },
    ];
    const cobranca = { ...docLocal.cobranca, parcelas, condicao: 'A_PRAZO' as const };
    setDocLocal({ ...docLocal, cobranca });
    atualizarDocumento(docLocal.id, { cobranca });
    adicionarToast({
      tipo: 'sucesso',
      titulo: 'Condição Financeira Definida',
      mensagem: `Parcela única gerada no valor de ${formatarMoeda(docLocal.totais.valorTotal)}.`,
    });
  };

  const handleAdicionarParcela = () => {
    const parcelas = [...(docLocal.cobranca.parcelas || [])];
    const novoNum = parcelas.length + 1;
    parcelas.push({
      numero: novoNum,
      vencimento: new Date(Date.now() + novoNum * 30 * 86400000).toISOString().split('T')[0],
      valor: parseFloat(((docLocal.totais.valorTotal || 0) / novoNum).toFixed(2)),
    });
    const cobranca = { ...docLocal.cobranca, parcelas, condicao: 'A_PRAZO' as const };
    setDocLocal({ ...docLocal, cobranca });
    atualizarDocumento(docLocal.id, { cobranca });
  };

  const handleRemoverParcela = (index: number) => {
    const parcelas = docLocal.cobranca.parcelas.filter((_, i) => i !== index);
    const cobranca = { ...docLocal.cobranca, parcelas };
    setDocLocal({ ...docLocal, cobranca });
    atualizarDocumento(docLocal.id, { cobranca });
  };

  const handleParcelaChange = (index: number, campo: 'vencimento' | 'valor', valor: any) => {
    const parcelas = [...docLocal.cobranca.parcelas];
    parcelas[index] = {
      ...parcelas[index],
      [campo]: campo === 'valor' ? Number(valor) : valor,
    };
    const cobranca = { ...docLocal.cobranca, parcelas };
    setDocLocal({ ...docLocal, cobranca });
    atualizarDocumento(docLocal.id, { cobranca });
  };

  const ajustarDiferencaAritmetica = () => {
    // Alinha total com a soma dos itens
    handleTotaisChange('valorTotal', somaItens);
    adicionarToast({
      tipo: 'sucesso',
      titulo: 'Total Ajustado',
      mensagem: `Valor total alinhado com a soma dos itens (${formatarMoeda(somaItens)}).`,
    });
  };

  const executarConfirmacao = () => {
    const resultado = confirmarDocumento(docLocal.id);
    if (resultado.sucesso) {
      setFeedbackMsg({ tipo: 'sucesso', texto: resultado.mensagem });
      adicionarToast({
        tipo: 'sucesso',
        titulo: 'Lançamento Confirmado',
        mensagem: `A NF-e nº ${docLocal.numero} foi lançada no estoque e financeiro com total rastreabilidade.`,
      });

      // Salvar automaticamente na pasta F-NOTAS do Google Drive se logado
      if (googleUser) {
        (async () => {
          const conf = resultado.doc || docLocal;
          if (!docLocal.driveSincronizado) await sincronizarDocumento(conf);
          await sincronizarEstoque(conf, resultado.movimentos || []);
        })();
      }
    } else {
      setFeedbackMsg({ tipo: 'erro', texto: resultado.mensagem });
      adicionarToast({
        tipo: 'erro',
        titulo: 'Falha na Confirmação',
        mensagem: resultado.mensagem,
      });
    }
  };

  const executarEstorno = () => {
    if (!motivoEstorno.trim()) {
      alert('Informe a justificativa para o estorno.');
      return;
    }
    const res = estornarDocumento(docLocal.id, motivoEstorno);
    setModalEstornoAberto(false);
    setMotivoEstorno('');
    if (res.sucesso) {
      if (googleUser) retirarDoEstoqueDrive(docLocal, 'CANCELADO');
      setFeedbackMsg({ tipo: 'sucesso', texto: res.mensagem });
      adicionarToast({
        tipo: 'aviso',
        titulo: 'Documento Estornado',
        mensagem: `Lançamentos do documento nº ${docLocal.numero} foram estornados.`,
      });
    } else {
      setFeedbackMsg({ tipo: 'erro', texto: res.mensagem });
    }
  };

  const editavel = docLocal.statusConferencia === 'PENDENTE';
  const diagAtual = diagnosticarDocumento(docLocal);
  const temErros = diagAtual.erros.length > 0;
  const TIPOS: Record<string, string> = { NFE: 'NF-e', NFCE: 'NFC-e', NFSE: 'NFS-e', CUPOM: 'Cupom', BOLETO: 'Boleto', RECIBO: 'Recibo', CONTA: 'Conta', OUTRO: 'Documento' };
  const tipoLabel = TIPOS[docLocal.tipo] || docLocal.tipo;
  const dataBr = (() => { const d = new Date(String(docLocal.dataEmissao || '').slice(0, 10) + 'T12:00:00'); return isNaN(d.getTime()) ? 'data não lida' : d.toLocaleDateString('pt-BR'); })();
  const dataSuspeita = diagAtual.erros.some((e) => e.mensagem.startsWith('Data de emissão'));
  const statusInfo: Record<string, [string, string]> = {
    PENDENTE: ['Aguardando conferência', 'bg-amber-100 text-amber-900 border-amber-300'],
    CONFIRMADO: ['Conferida e lançada', 'bg-emerald-100 text-emerald-900 border-emerald-300'],
    REJEITADO: ['Rejeitada', 'bg-rose-100 text-rose-900 border-rose-300'],
    CANCELADO: ['Estornada', 'bg-slate-100 text-slate-700 border-slate-300'],
  };
  const [stLabel, stCls] = statusInfo[docLocal.statusConferencia] || ['', ''];
  const inp = 'w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-900 focus:outline-none focus:border-teal-500 disabled:bg-slate-50';

  return (
    <div className="max-w-6xl mx-auto space-y-4 pb-28 lg:pb-8">
      {/* RESUMO: quem, quando, quanto, situação */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0">
            <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${stCls}`}>{stLabel}</span>
            <h1 className="mt-2 text-lg sm:text-xl font-bold text-slate-900 truncate">{docLocal.emitente.razaoSocial || 'Fornecedor não identificado'}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {tipoLabel} nº {docLocal.numero || '—'} · {dataBr} · {docLocal.itens.length} item(ns)
              {docLocal.driveFileUrl && (
                <> · <a href={docLocal.driveFileUrl} target="_blank" rel="noopener noreferrer" className="text-teal-700 font-semibold hover:underline inline-flex items-center gap-0.5"><HardDrive className="w-3 h-3" /> foto no Drive</a></>
              )}
            </p>
          </div>
          <div className="sm:text-right shrink-0">
            <div className="text-[11px] text-slate-500 font-medium">Total da nota</div>
            <div className="text-2xl font-extrabold text-slate-900">{formatarMoeda(diagAtual.totalEfetivo)}</div>
          </div>
        </div>
      </div>

      {/* O QUE PRECISA DE ATENÇÃO, com correção em um toque */}
      <DiagnosticoBox
        doc={{ ...docLocal, erroSincronizacao: (documentos.find((d) => d.id === docLocal.id) as any)?.erroSincronizacao } as any}
        documentos={documentos}
        onTentarDrive={async () => {
          if (!docLocal.driveSincronizado) await sincronizarDocumento(docLocal);
          if (docLocal.statusConferencia === 'PENDENTE') await lancarEntradasPendentes(docLocal);
        }}
      />
      {editavel && (temDivergenciaMatematica || dataSuspeita) && (
        <div className="flex flex-wrap gap-2 -mt-1">
          {temDivergenciaMatematica && (
            <>
              <button type="button" onClick={ajustarDiferencaAritmetica} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:border-teal-500">
                Usar soma dos itens ({formatarMoeda(totalEsperado)})
              </button>
              <span className="px-3 py-2 text-xs text-slate-500">ou mantenha o total impresso ({formatarMoeda(docLocal.totais.valorTotal || 0)}): é o que vale no financeiro</span>
            </>
          )}
          {dataSuspeita && (
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800">
              Corrigir data:
              <input type="date" value={String(docLocal.dataEmissao || '').slice(0, 10)} onChange={(e) => handleChangeDoc('dataEmissao', e.target.value)} className="border border-slate-200 rounded-md px-1.5 py-0.5" />
            </label>
          )}
        </div>
      )}

      {feedbackMsg && (
        <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${feedbackMsg.tipo === 'sucesso' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
          <span>{feedbackMsg.texto}</span>
          <button onClick={() => setFeedbackMsg(null)} className="font-bold underline ml-2">Fechar</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* FOTO DA NOTA */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <FotoNota doc={docLocal} />
        </div>

        <div className="lg:col-span-7 space-y-4">
          {/* PRODUTOS */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2"><Package className="w-4 h-4 text-teal-700" /> Produtos ({docLocal.itens.length})</h3>
              {editavel && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {sugestoesPendentes.length > 0 && (
                    <button type="button" onClick={aceitarSugestoes} className="px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 font-semibold border border-amber-300">Aceitar sugestões ({sugestoesPendentes.length})</button>
                  )}
                  <button type="button" onClick={todosComoNovos} className="px-2.5 py-1.5 rounded-lg text-slate-600 font-semibold hover:bg-slate-100">Todos como novos</button>
                </div>
              )}
            </div>

            <ul className="divide-y divide-slate-100">
              {docLocal.itens.map((item, idx) => (
                <ItemLinha
                  key={item.id || idx}
                  item={item}
                  produtos={produtos}
                  editavel={editavel}
                  erros={diagAtual.erros.filter((e) => e.itemIndex === idx).map((e) => e.mensagem)}
                  onCampo={(campo, valor) => handleItemCampo(idx, campo, valor)}
                  onVinculo={(v) => handleItemVinculoChange(idx, v)}
                  onRemover={() => handleRemoverItem(idx)}
                />
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-slate-100 text-xs">
              {editavel ? (
                <button type="button" onClick={handleAdicionarItem} className="inline-flex items-center gap-1 text-teal-700 font-semibold hover:underline"><Plus className="w-3.5 h-3.5" /> Adicionar item que faltou</button>
              ) : <span />}
              <span className="text-slate-500">Soma dos itens: <strong className="text-slate-900">{formatarMoeda(somaItens)}</strong></span>
            </div>
          </div>

          {/* PAGAMENTO */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2"><CreditCard className="w-4 h-4 text-teal-700" /> Pagamento</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-[11px] text-slate-500 font-medium">Forma
                <select disabled={!editavel} value={docLocal.cobranca.formaPagamento || 'OUTROS'} onChange={(e) => handleChangeDoc('cobranca', { ...docLocal.cobranca, formaPagamento: e.target.value })} className={inp + ' mt-1'}>
                  {[['PIX', 'PIX'], ['DINHEIRO', 'Dinheiro'], ['CARTAO_CREDITO', 'Cartão de crédito'], ['CARTAO_DEBITO', 'Cartão de débito'], ['BOLETO', 'Boleto'], ['TRANSFERENCIA', 'Transferência'], ['DUPLICATA', 'Duplicata'], ['OUTROS', 'Outro']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <div className="text-[11px] text-slate-500 font-medium">Condição
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(['A_VISTA', 'A_PRAZO'] as const).map((c) => (
                    <button key={c} type="button" disabled={!editavel}
                      onClick={() => (c === 'A_PRAZO' && !(docLocal.cobranca.parcelas || []).length ? handleDefinirParcelaPadrao() : handleChangeDoc('cobranca', { ...docLocal.cobranca, condicao: c, parcelas: c === 'A_VISTA' ? [] : docLocal.cobranca.parcelas }))}
                      className={`py-1.5 rounded-lg border text-xs font-semibold ${(docLocal.cobranca.condicao || 'A_VISTA') === c ? 'bg-teal-600 border-teal-600 text-white' : 'bg-white border-slate-200 text-slate-700'}`}>
                      {c === 'A_VISTA' ? 'À vista' : 'A prazo'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {docLocal.cobranca.condicao === 'A_PRAZO' && (
              <div className="space-y-2">
                {(docLocal.cobranca.parcelas || []).map((pc, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-8 text-slate-500">{i + 1}ª</span>
                    <input type="date" disabled={!editavel} value={pc.vencimento} onChange={(e) => handleParcelaChange(i, 'vencimento', e.target.value)} className={inp + ' flex-1'} />
                    <input type="number" step="0.01" disabled={!editavel} value={pc.valor} onChange={(e) => handleParcelaChange(i, 'valor', e.target.value)} className={inp + ' w-28'} />
                    {editavel && <button type="button" onClick={() => handleRemoverParcela(i)} aria-label="Remover parcela"><Trash2 className="w-4 h-4 text-rose-500" /></button>}
                  </div>
                ))}
                {editavel && <button type="button" onClick={handleAdicionarParcela} className="text-xs text-teal-700 font-semibold inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Adicionar parcela</button>}
              </div>
            )}
            {(docLocal.cobranca.condicao || 'A_VISTA') === 'A_VISTA' && <p className="text-xs text-slate-500">Será registrado como pago à vista em {dataBr}, no valor de {formatarMoeda(diagAtual.totalEfetivo)}.</p>}
          </div>

          {/* MAIS DADOS (fechado por padrão) */}
          <details className="bg-white border border-slate-200 rounded-2xl shadow-xs group">
            <summary className="cursor-pointer list-none px-4 sm:px-5 py-3 flex items-center justify-between text-sm font-bold text-slate-900">
              <span className="flex items-center gap-2"><Building className="w-4 h-4 text-teal-700" /> Mais dados da nota</span>
              <span className="text-xs font-semibold text-teal-700 group-open:hidden">Mostrar</span>
              <span className="text-xs font-semibold text-teal-700 hidden group-open:inline">Esconder</span>
            </summary>
            <div className="px-4 sm:px-5 pb-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] text-slate-500 font-medium">
              <label className="col-span-2 sm:col-span-1">Tipo
                <select disabled={!editavel} value={docLocal.tipo} onChange={(e) => handleChangeDoc('tipo', e.target.value)} className={inp + ' mt-1'}>
                  {Object.entries(TIPOS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <label>Número<input disabled={!editavel} value={docLocal.numero} onChange={(e) => handleChangeDoc('numero', e.target.value)} className={inp + ' mt-1'} /></label>
              <label>Série<input disabled={!editavel} value={docLocal.serie} onChange={(e) => handleChangeDoc('serie', e.target.value)} className={inp + ' mt-1'} /></label>
              <label>Emissão<input type="date" disabled={!editavel} value={String(docLocal.dataEmissao || '').slice(0, 10)} onChange={(e) => handleChangeDoc('dataEmissao', e.target.value)} className={inp + ' mt-1'} /></label>
              <label className="col-span-2">Fornecedor<input disabled={!editavel} value={docLocal.emitente.razaoSocial} onChange={(e) => handleEmitenteChange('razaoSocial', e.target.value)} className={inp + ' mt-1'} /></label>
              <label className="col-span-2">CNPJ do fornecedor<input disabled={!editavel} value={docLocal.emitente.cnpjCpf} onChange={(e) => handleEmitenteChange('cnpjCpf', e.target.value)} className={inp + ' mt-1 font-mono text-xs'} /></label>
              <label className="col-span-2 sm:col-span-4">Chave de acesso (44 dígitos)<input disabled={!editavel} value={docLocal.chaveAcesso || ''} placeholder="Não identificada" onChange={(e) => handleChangeDoc('chaveAcesso', e.target.value.replace(/\D/g, ''))} className={inp + ' mt-1 font-mono text-xs'} /></label>
              <label>Frete<input type="number" step="0.01" disabled={!editavel} value={docLocal.totais.valorFrete || 0} onChange={(e) => handleTotaisChange('valorFrete', parseFloat(e.target.value) || 0)} className={inp + ' mt-1'} /></label>
              <label>Desconto<input type="number" step="0.01" disabled={!editavel} value={docLocal.totais.valorDesconto || 0} onChange={(e) => handleTotaisChange('valorDesconto', parseFloat(e.target.value) || 0)} className={inp + ' mt-1'} /></label>
              <label className="col-span-2">Total impresso na nota<input type="number" step="0.01" disabled={!editavel} value={docLocal.totais.valorTotal || 0} onChange={(e) => handleTotalNota(parseFloat(e.target.value) || 0)} className={inp + ' mt-1 font-bold'} /></label>
            </div>
          </details>
        </div>
      </div>

      {/* AÇÕES: fixas no rodapé no celular */}
      <div className="fixed lg:sticky bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t lg:border border-slate-200 lg:rounded-2xl lg:shadow-md px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          {editavel ? (
            <>
              <button type="button" onClick={() => { const motivo = prompt('Por que rejeitar esta nota?'); if (motivo) { rejeitarDocumento(docLocal.id, motivo); if (googleUser) retirarDoEstoqueDrive(docLocal, 'REJEITADO'); } }}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">Rejeitar</button>
              <button type="button" onClick={executarConfirmacao}
                className={`flex-1 lg:flex-none lg:ml-auto px-6 py-3 rounded-xl text-sm font-bold text-white shadow-sm ${temErros ? 'bg-amber-600 hover:bg-amber-700' : 'bg-teal-600 hover:bg-teal-700'}`}>
                {temErros ? '✓ Aprovar mesmo assim' : '✓ Conferido — lançar no estoque'}
                <span className="block text-[10px] font-medium opacity-90">{temErros ? `usa o total de ${formatarMoeda(diagAtual.totalEfetivo)}` : `${docLocal.itens.length} produto(s) · ${formatarMoeda(diagAtual.totalEfetivo)}`}</span>
              </button>
            </>
          ) : docLocal.statusConferencia === 'CONFIRMADO' ? (
            modalEstornoAberto ? (
              <>
                <input autoFocus value={motivoEstorno} onChange={(e) => setMotivoEstorno(e.target.value)} placeholder="Motivo do estorno" className={inp + ' flex-1'} />
                <button type="button" onClick={() => setModalEstornoAberto(false)} className="px-3 py-3 rounded-xl bg-slate-100 text-xs font-semibold">Cancelar</button>
                <button type="button" onClick={executarEstorno} className="px-4 py-3 rounded-xl bg-rose-600 text-white text-xs font-bold">Estornar</button>
              </>
            ) : (
              <>
                <span className="flex-1 text-xs text-emerald-800 font-semibold flex items-center gap-1.5"><CheckCircle className="w-4 h-4" /> Nota conferida e lançada no estoque.</span>
                <button type="button" onClick={() => setModalEstornoAberto(true)} className="px-4 py-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"><Undo2 className="w-3.5 h-3.5" /> Desfazer lançamento</button>
              </>
            )
          ) : (
            <span className="text-xs text-slate-500">Esta nota está {stLabel.toLowerCase()}.</span>
          )}
        </div>
      </div>
    </div>
  );
};

/** Foto da nota: imagem local, ou pré-visualização do Drive quando a nota veio de outro aparelho. */
function FotoNota({ doc }: { doc: DocumentoFiscal }) {
  const [aberta, setAberta] = useState(false);
  const [ampliada, setAmpliada] = useState(false);
  const url = doc.metadadosCaptura?.previewUrl || '';
  const temImagem = url.startsWith('data:image') || url.startsWith('http');
  const driveId = (doc as any).driveFileId;
  const conteudo = temImagem ? (
    <img src={url} alt="Foto da nota" onClick={() => setAmpliada(true)} className="w-full h-auto rounded-xl border border-slate-200 cursor-zoom-in" />
  ) : driveId ? (
    <iframe title="Foto da nota no Drive" src={`https://drive.google.com/file/d/${driveId}/preview`} className="w-full h-[480px] rounded-xl border border-slate-200 bg-slate-50" />
  ) : (
    <div className="text-xs text-slate-500 text-center py-10">A foto não está disponível neste aparelho.</div>
  );
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-3">
      <button type="button" onClick={() => setAberta((a) => !a)} className="lg:hidden w-full flex items-center justify-between text-sm font-bold text-slate-900 px-1 py-1">
        <span>Foto da nota</span><span className="text-xs text-teal-700 font-semibold">{aberta ? 'Esconder' : 'Ver foto'}</span>
      </button>
      <div className={`${aberta ? 'block mt-2' : 'hidden'} lg:block`}>{conteudo}</div>
      {ampliada && temImagem && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3" onClick={() => setAmpliada(false)}>
          <img src={url} alt="Foto da nota ampliada" className="max-h-full max-w-full object-contain" />
        </div>
      )}
    </div>
  );
}

/** Uma linha por produto: resumo sempre visível, edição ao tocar. */
function ItemLinha({ item, produtos, editavel, erros, onCampo, onVinculo, onRemover }: {
  item: ItemFiscal; produtos: any[]; editavel: boolean; erros: string[];
  onCampo: (campo: string, valor: any) => void; onVinculo: (v: string) => void; onRemover: () => void;
}) {
  const it: any = item;
  const [aberto, setAberto] = useState(false);
  const sugestao = !['vinculado', 'novo_produto', 'ignorado'].includes(it.statusVinculo) ? sugerirProduto(it, produtos) : undefined;
  const vinculado = it.statusVinculo === 'vinculado' ? produtos.find((p) => p.id === it.produtoCadastradoId) : undefined;
  const pill = sugestao
    ? ['Sugestão', 'bg-amber-100 text-amber-900']
    : vinculado
    ? ['Já cadastrado', 'bg-emerald-100 text-emerald-900']
    : it.statusVinculo === 'ignorado'
    ? ['Sem estoque', 'bg-slate-100 text-slate-600']
    : ['Novo', 'bg-teal-50 text-teal-800'];
  const nome = vinculado?.nome || it.descricaoPadronizada || it.descricao || 'Item sem nome';
  const n = 'bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm';
  return (
    <li className={`px-4 sm:px-5 py-3 ${sugestao || erros.length ? 'bg-amber-50/40' : ''}`}>
      <button type="button" onClick={() => setAberto((a) => !a)} className="w-full flex items-start justify-between gap-3 text-left">
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-slate-900 truncate">{nome}</span>
          <span className="block text-[11px] text-slate-500 truncate">{it.quantidade} {it.unidade} × {formatarMoeda(it.valorUnitario || 0)}{it.descricao && it.descricao !== nome ? ` · "${it.descricao}"` : ''}</span>
          {erros.map((e, i) => <span key={i} className="block text-[11px] text-amber-800 font-medium mt-0.5">⚠ {e}</span>)}
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-sm font-bold text-slate-900">{formatarMoeda(it.valorTotal || 0)}</span>
          <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${pill[1]}`}>{pill[0]}</span>
        </span>
      </button>

      {(aberto || sugestao) && (
        <div className="mt-2">
          {aberto && editavel && (
            <div className="grid grid-cols-6 gap-2 text-[11px] text-slate-500 font-medium">
              <label className="col-span-6">Como está na nota<input value={it.descricao || ''} onChange={(e) => onCampo('descricao', e.target.value)} className={n + ' w-full mt-0.5'} /></label>
              <label className="col-span-2">Qtd<input type="number" step="any" value={it.quantidade} onChange={(e) => onCampo('quantidade', parseFloat(e.target.value) || 0)} className={n + ' w-full mt-0.5'} /></label>
              <label className="col-span-1">Un.<input value={it.unidade || ''} onChange={(e) => onCampo('unidade', e.target.value)} className={n + ' w-full mt-0.5'} /></label>
              <label className="col-span-3">Preço unitário (R$)<input type="number" step="0.01" value={it.valorUnitario} onChange={(e) => onCampo('valorUnitario', parseFloat(e.target.value) || 0)} className={n + ' w-full mt-0.5'} /></label>
            </div>
          )}
          <VinculoProduto item={item} produtos={produtos} disabled={!editavel} onEscolher={onVinculo} onNomeNovo={(nome) => onCampo('descricaoPadronizada', nome)} />
          {aberto && editavel && (
            <button type="button" onClick={onRemover} className="mt-2 text-[11px] text-rose-600 font-semibold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remover este item</button>
          )}
        </div>
      )}
    </li>
  );
}
