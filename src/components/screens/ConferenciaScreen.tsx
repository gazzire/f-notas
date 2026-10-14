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
  const temAvisos = itensSemVinculo.length > 0 || temDivergenciaMatematica || semCondicaoFinanceira;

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
          if (!docLocal.driveSincronizado) await sincronizarDocumento(docLocal);
          if (resultado.movimentos?.length) await sincronizarEstoque(docLocal, resultado.movimentos);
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

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* 1. TOPO DA PÁGINA IDÊNTICO AO FIGMA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Conferência de nota
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            NF-e {docLocal.numero} · {docLocal.operacao === 'COMPRA' ? 'Compra' : 'Venda'} · {docLocal.emitente.razaoSocial} · Capturada em 13/10 às 09:32
          </p>

          {/* Stepper horizontal idêntico ao Figma */}
          <div className="flex items-center gap-2 text-xs mt-3 text-slate-400 font-medium">
            <span className="text-emerald-700 flex items-center gap-1 font-semibold">
              ✓ Captura recebida
            </span>
            <span>→</span>
            <span className="text-slate-900 font-bold flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
              2. Conferência
            </span>
            <span>→</span>
            <span>3. Confirmação e lançamentos</span>
          </div>
        </div>

        {/* Lado direito: Salvar Rascunho + Badge de Pendências/Bloqueios */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              adicionarToast({
                tipo: 'sucesso',
                titulo: 'Rascunho Salvo',
                mensagem: 'Alterações salvas na sessão.',
              });
            }}
            className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-xs transition"
          >
            Salvar rascunho
          </button>

          {/* Indicador Google Drive F-NOTAS */}
          {docLocal.driveSincronizado && docLocal.driveFileUrl ? (
            <a
              href={docLocal.driveFileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 border border-teal-200/90 text-teal-800 rounded-xl text-xs font-semibold hover:bg-teal-100 transition"
              title="Arquivo original arquivado em F-NOTAS/IMAGENS e registrado na planilha"
            >
              <HardDrive className="w-3.5 h-3.5 text-teal-600" />
              <span>Salvo em F-NOTAS</span>
              <ExternalLink className="w-3 h-3 text-teal-500" />
            </a>
          ) : googleUser ? (
            <button
              type="button"
              onClick={() => sincronizarDocumento(docLocal)}
              disabled={isSincronizandoDrive}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-teal-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:text-teal-800 transition"
              title="Arquivar no Google Drive (F-NOTAS)"
            >
              <HardDrive className="w-3.5 h-3.5 text-teal-600" />
              <span>{isSincronizandoDrive ? 'Enviando...' : 'Arquivar no Drive'}</span>
            </button>
          ) : null}

          {bloqueiosAtivos > 0 ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>Com pendências · {bloqueiosAtivos} bloqueios</span>
            </div>
          ) : docLocal.statusConferencia === 'CONFIRMADO' ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold">
              <CheckCircle className="w-3.5 h-3.5 text-slate-500" />
              <span>Já confirmado</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={executarConfirmacao}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Confirmar e lançar</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. ALERTA "Revise antes de confirmar" IDÊNTICO AO FIGMA */}
      {temAvisos && docLocal.statusConferencia !== 'CONFIRMADO' && (
        <div className="bg-[#FFF7ED] border border-[#FDBA74] rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-xs animate-fade-in">
          <div className="p-1 rounded-full text-amber-600 shrink-0 mt-0.5">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-amber-950 text-sm tracking-tight">
              Confira antes de confirmar (nada impede o lançamento)
            </h3>
            <ul className="text-xs text-amber-900 mt-1 leading-relaxed list-disc pl-4 space-y-0.5">
              {itensSemVinculo.length > 0 && <li>{itensSemVinculo.length} produto(s) novo(s) serão cadastrados automaticamente no estoque.</li>}
              {temDivergenciaMatematica && <li>A soma dos itens ({formatarMoeda(somaItens)}) difere do total da nota ({formatarMoeda(docLocal.totais.valorTotal || 0)}) em {formatarMoeda(diferencaAritmetica)}. Corrija um item ou o total abaixo, se necessário.</li>}
              {semCondicaoFinanceira && <li>Sem parcelas identificadas: o pagamento será registrado à vista na data da nota.</li>}
            </ul>
          </div>
        </div>
      )}

      {/* Banner de Feedback quando há mensagens */}
      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
            feedbackMsg.tipo === 'sucesso'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedbackMsg.texto}</span>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="font-bold underline ml-2"
          >
            Fechar
          </button>
        </div>
      )}

      {/* 3. SPLIT-SCREEN GRID (DOCUMENTO ORIGINAL À ESQUERDA | FORMULÁRIOS À DIREITA) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COLUNA ESQUERDA: Documento Original (5 de 12 colunas) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <DocumentViewer documento={docLocal} />
        </div>

        {/* COLUNA DIREITA: Identificação, Itens, Totais e Cobrança (7 de 12 colunas) */}
        <div className="lg:col-span-7 space-y-5">
          {/* CARD 1: Identificação e participantes idêntico ao Figma */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm tracking-tight">
                Identificação e participantes
              </h3>
              <button
                type="button"
                onClick={() => setModoEdicaoAtivo(!modoEdicaoAtivo)}
                className="text-xs text-teal-700 hover:text-teal-800 font-semibold flex items-center gap-1"
              >
                <Edit2 className="w-3 h-3" />
                <span>{modoEdicaoAtivo ? 'Campos editáveis' : 'Editar campos'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 text-xs">
              {/* Linha 1: Tipo / Operação, Número, Série */}
              <div className="sm:col-span-5">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Tipo / operação
                </label>
                <input
                  type="text"
                  value={`${docLocal.tipo === 'NFE' ? 'NF-e' : docLocal.tipo} · ${docLocal.operacao === 'COMPRA' ? 'Compra' : 'Venda'}`}
                  onChange={(e) => {
                    const val = e.target.value.toLowerCase();
                    handleChangeDoc('operacao', val.includes('venda') ? 'VENDA' : 'COMPRA');
                  }}
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Número
                </label>
                <input
                  type="text"
                  value={docLocal.numero}
                  onChange={(e) => handleChangeDoc('numero', e.target.value)}
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Série
                </label>
                {/* Se série estiver vazia, exibe estilo peach exatamente como no Figma */}
                <input
                  type="text"
                  value={docLocal.serie || 'Não identificada'}
                  onChange={(e) => handleChangeDoc('serie', e.target.value === 'Não identificada' ? '' : e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 font-medium focus:outline-none ${
                    !docLocal.serie || docLocal.serie === 'Não identificada'
                      ? 'bg-[#FFF7ED] border border-[#FDBA74] text-[#C2410C]'
                      : 'bg-slate-50/70 border border-slate-200 text-slate-900 focus:bg-white focus:border-teal-500'
                  }`}
                />
              </div>

              {/* Linha 2: Emissão e Chave de Acesso de 44 dígitos */}
              <div className="sm:col-span-4">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Emissão
                </label>
                <input
                  type="date"
                  value={docLocal.dataEmissao}
                  onChange={(e) => handleChangeDoc('dataEmissao', e.target.value)}
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="sm:col-span-8">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Chave de acesso · 44 dígitos
                </label>
                {/* Se não identificada, exibe aviso peach exatamente como no Figma */}
                <input
                  type="text"
                  value={
                    docLocal.chaveAcesso
                      ? docLocal.chaveAcesso
                      : 'Não identificada · não preencher por suposição'
                  }
                  onChange={(e) => {
                    const limpa = e.target.value.replace(/\D/g, '');
                    handleChangeDoc('chaveAcesso', limpa);
                  }}
                  className={`w-full rounded-xl px-3 py-2 font-mono text-[11px] focus:outline-none ${
                    !docLocal.chaveAcesso
                      ? 'bg-[#FFF7ED] border border-[#FDBA74] text-[#C2410C] font-sans'
                      : 'bg-slate-50/70 border border-slate-200 text-slate-900 focus:bg-white focus:border-teal-500'
                  }`}
                />
              </div>

              {/* Linha 3: Emitente e CNPJ do Emitente */}
              <div className="sm:col-span-7">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Emitente
                </label>
                <input
                  type="text"
                  value={docLocal.emitente.razaoSocial}
                  onChange={(e) => handleEmitenteChange('razaoSocial', e.target.value)}
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  CNPJ do emitente
                </label>
                <input
                  type="text"
                  value={docLocal.emitente.cnpjCpf}
                  onChange={(e) => handleEmitenteChange('cnpjCpf', e.target.value)}
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-[11px] focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              {/* Linha 4: Destinatário e CNPJ do Destinatário */}
              <div className="sm:col-span-7">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Destinatário
                </label>
                <input
                  type="text"
                  value={docLocal.destinatario.razaoSocial}
                  onChange={(e) => {
                    const destinatario = { ...docLocal.destinatario, razaoSocial: e.target.value };
                    setDocLocal({ ...docLocal, destinatario });
                    atualizarDocumento(docLocal.id, { destinatario });
                  }}
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  CNPJ do destinatário
                </label>
                <input
                  type="text"
                  value={docLocal.destinatario.cnpjCpf}
                  onChange={(e) => {
                    const destinatario = { ...docLocal.destinatario, cnpjCpf: e.target.value };
                    setDocLocal({ ...docLocal, destinatario });
                    atualizarDocumento(docLocal.id, { destinatario });
                  }}
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-[11px] focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>

          {/* CARD 2: Itens e Amarração de Produtos com o Estoque */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-teal-700" />
                <h3 className="font-bold text-slate-900 text-sm tracking-tight">
                  Itens e amarração de produtos ({docLocal.itens.length})
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>Soma dos itens: <strong className="text-slate-900">{formatarMoeda(somaItens)}</strong></span>
                <span className="flex items-center gap-1">Total da nota: R$
                  <input type="number" step="0.01" value={docLocal.totais.valorTotal || 0} onChange={(e) => handleTotalNota(parseFloat(e.target.value) || 0)} disabled={docLocal.statusConferencia === 'CONFIRMADO'} className="w-24 bg-white border border-slate-200 rounded-md px-1.5 py-0.5 text-slate-900 font-bold" />
                </span>
                {docLocal.statusConferencia !== 'CONFIRMADO' && (
                  <button type="button" onClick={handleAdicionarItem} className="inline-flex items-center gap-1 text-teal-700 font-semibold hover:underline"><Plus className="w-3.5 h-3.5" /> Adicionar item</button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {docLocal.itens.map((item, idx) => {
                const pendenteVinculo =
                  item.statusVinculo === 'pendente' ||
                  (!item.produtoCadastradoId && item.statusVinculo !== 'novo_produto' && item.statusVinculo !== 'ignorado');

                return (
                  <div
                    key={item.id || idx}
                    className={`p-3.5 rounded-xl border transition ${
                      pendenteVinculo
                        ? 'bg-[#FFF7ED]/60 border-[#FDBA74]'
                        : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <input value={item.descricao} onChange={(e) => handleItemCampo(idx, 'descricao', e.target.value)} disabled={docLocal.statusConferencia === 'CONFIRMADO'}
                            className="font-bold text-slate-900 bg-white border border-slate-200 rounded-lg px-2 py-1 w-full min-w-0 sm:min-w-[260px]" />
                          {pendenteVinculo && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FFF7ED] text-[#C2410C] border border-[#FDBA74] text-[10px] font-bold">
                              Produto novo
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                          Qtd <input type="number" step="any" value={item.quantidade} onChange={(e) => handleItemCampo(idx, 'quantidade', parseFloat(e.target.value) || 0)} disabled={docLocal.statusConferencia === 'CONFIRMADO'} className="w-16 bg-white border border-slate-200 rounded-md px-1.5 py-0.5" />
                          <input value={item.unidade || ''} onChange={(e) => handleItemCampo(idx, 'unidade', e.target.value)} disabled={docLocal.statusConferencia === 'CONFIRMADO'} className="w-12 bg-white border border-slate-200 rounded-md px-1.5 py-0.5" />
                          × R$ <input type="number" step="0.01" value={item.valorUnitario} onChange={(e) => handleItemCampo(idx, 'valorUnitario', parseFloat(e.target.value) || 0)} disabled={docLocal.statusConferencia === 'CONFIRMADO'} className="w-20 bg-white border border-slate-200 rounded-md px-1.5 py-0.5" />
                          {docLocal.statusConferencia !== 'CONFIRMADO' && (
                            <button type="button" onClick={() => handleRemoverItem(idx)} className="ml-1 text-rose-600 hover:text-rose-800 inline-flex items-center gap-0.5"><Trash2 className="w-3.5 h-3.5" /> remover</button>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-bold text-slate-900 text-sm">
                          {formatarMoeda(item.valorTotal)}
                        </span>
                      </div>
                    </div>

                    {/* Vínculo de estoque */}
                    <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Link className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        <span className="text-[11px] font-medium">Vincular a:</span>
                      </div>

                      <select
                        value={
                          item.statusVinculo === 'novo_produto'
                            ? 'novo'
                            : item.statusVinculo === 'ignorado'
                            ? 'ignorar'
                            : item.produtoCadastradoId || ''
                        }
                        onChange={(e) => handleItemVinculoChange(idx, e.target.value)}
                        className={`bg-white border rounded-lg px-2.5 py-1 text-xs text-slate-900 focus:outline-none ${
                          pendenteVinculo
                            ? 'border-[#FDBA74] text-[#C2410C] font-semibold'
                            : 'border-slate-300'
                        }`}
                      >
                        <option value="">-- Selecione um produto para resolver --</option>
                        <option value="novo">➕ Cadastrar como NOVO produto no estoque</option>
                        <option value="ignorar">🚫 Não controlar estoque (Consumo/Serviço)</option>
                        <optgroup label="Catálogo Cadastrado">
                          {produtos.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.codigo} - {p.nome} (Saldo atual: {p.estoqueAtual} {p.unidade})
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CARD 3: Totais e Cálculo Aritmético */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm tracking-tight">
                Totais e cálculo
              </h3>
              {temDivergenciaMatematica ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-amber-800 font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    Diferença de {formatarMoeda(diferencaAritmetica)}
                  </span>
                  <button
                    type="button"
                    onClick={ajustarDiferencaAritmetica}
                    className="text-[11px] font-bold text-teal-700 hover:underline"
                  >
                    Ajustar Total
                  </button>
                </div>
              ) : (
                <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Cálculo aritmético consistente
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 block">Soma Itens</span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">{formatarMoeda(somaItens)}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 block">Frete</span>
                <span className="font-medium text-slate-700 text-sm mt-0.5 block">{formatarMoeda(docLocal.totais.valorFrete || 0)}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="text-[10px] text-slate-500 block">Descontos</span>
                <span className="font-medium text-slate-700 text-sm mt-0.5 block">{formatarMoeda(docLocal.totais.valorDesconto || 0)}</span>
              </div>

              <div
                className={`p-2.5 rounded-xl border ${
                  temDivergenciaMatematica
                    ? 'bg-[#FFF7ED] border-[#FDBA74] text-[#C2410C]'
                    : 'bg-teal-50 border-teal-200 text-teal-900'
                }`}
              >
                <span className="text-[10px] font-bold uppercase block">TOTAL DA NOTA</span>
                <span className="font-extrabold text-base mt-0.5 block">{formatarMoeda(docLocal.totais.valorTotal)}</span>
              </div>
            </div>
          </div>

          {/* CARD 4: Cobrança e Condição de Pagamento */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm tracking-tight">
                Cobrança e condição financeira
              </h3>
              {semCondicaoFinanceira && (
                <button
                  type="button"
                  onClick={handleDefinirParcelaPadrao}
                  className="text-xs font-bold text-teal-700 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Definir Vencimento Padrão</span>
                </button>
              )}
            </div>

            {semCondicaoFinanceira ? (
              <div className="p-3 bg-[#FFF7ED] border border-[#FDBA74] rounded-xl text-xs text-amber-900 flex items-center justify-between">
                <span>Condição financeira e parcelas não foram identificadas no documento.</span>
                <button
                  type="button"
                  onClick={handleDefinirParcelaPadrao}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shadow-xs"
                >
                  Gerar Parcela
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {docLocal.cobranca.parcelas.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <span className="font-bold text-slate-800">Parcela {p.numero}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Vencimento:</span>
                      <input
                        type="date"
                        value={p.vencimento}
                        onChange={(e) => handleParcelaChange(idx, 'vencimento', e.target.value)}
                        className="bg-white border border-slate-300 rounded px-2 py-0.5 text-xs text-slate-900 font-medium"
                      />
                    </div>
                    <span className="font-bold text-slate-900 text-sm">{formatarMoeda(p.valor)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. BARRA DE AÇÕES INFERIORES */}
          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                const motivo = prompt('Informe a justificativa para rejeitar este documento:');
                if (motivo) rejeitarDocumento(docLocal.id, motivo);
              }}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
            >
              Rejeitar documento
            </button>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={executarConfirmacao}
                disabled={docLocal.statusConferencia === 'CONFIRMADO' || bloqueiosAtivos > 0}
                className={`px-6 py-3 rounded-xl text-xs font-bold shadow-sm transition ${
                  docLocal.statusConferencia === 'CONFIRMADO'
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : bloqueiosAtivos > 0
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-700/20'
                }`}
              >
                {docLocal.statusConferencia === 'CONFIRMADO'
                  ? 'Documento Já Confirmado'
                  : bloqueiosAtivos > 0
                  ? `Resolva os ${bloqueiosAtivos} Bloqueios para Lançar`
                  : '✓ Conferido — lançar no estoque'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
