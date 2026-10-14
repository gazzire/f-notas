import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  ConfiguracaoEmpresa,
  DocumentoFiscal,
  FormaPagamento,
  LogAuditoria,
  MovimentoEstoque,
  Produto,
  TituloFinanceiro,
  Usuario,
} from '../types';
import {
  DOCUMENTOS_INICIAIS,
  EMPRESA_PADRAO,
  LOGS_INICIAIS,
  MOVIMENTOS_INICIAIS,
  PRODUTOS_INICIAIS,
  TITULOS_INICIAIS,
  USUARIO_PADRAO,
} from '../data/mockInitialData';
import { auditarDocumentoFiscal } from '../utils/fiscalValidators';
import { mesmoDocumento, completarDocumento, deduplicarDocumentos } from '../utils/duplicidade';

interface FiscalContextType {
  empresa: ConfiguracaoEmpresa;
  setEmpresa: React.Dispatch<React.SetStateAction<ConfiguracaoEmpresa>>;
  usuarioAtual: Usuario;
  setUsuarioAtual: React.Dispatch<React.SetStateAction<Usuario>>;
  documentos: DocumentoFiscal[];
  produtos: Produto[];
  movimentosEstoque: MovimentoEstoque[];
  titulosFinanceiros: TituloFinanceiro[];
  logsAuditoria: LogAuditoria[];
  
  // Ações de Documentos e Conferência
  adicionarDocumento: (doc: Partial<DocumentoFiscal>) => DocumentoFiscal;
  atualizarDocumento: (id: string, updates: Partial<DocumentoFiscal>) => void;
  confirmarDocumento: (id: string) => { sucesso: boolean; mensagem: string; movimentos?: MovimentoEstoque[]; doc?: DocumentoFiscal };
  rejeitarDocumento: (id: string, motivo: string) => void;
  estornarDocumento: (id: string, motivo: string) => { sucesso: boolean; mensagem: string };
  
  // Ações de Estoque e Produtos
  cadastrarProduto: (prod: Omit<Produto, 'id' | 'dataCadastro'>) => Produto;
  atualizarProduto: (id: string, updates: Partial<Produto>) => void;
  ajustarEstoqueManual: (produtoId: string, novaQuantidade: number, motivo: string) => void;
  
  // Ações Financeiras
  liquidarTitulo: (tituloId: string, valorPago: number, formaPagamento: FormaPagamento) => void;
  
  // Utilitários
  reexecutarAuditoria: (docId: string) => void;
  registrarLog: (acao: string, entidade: LogAuditoria['entidade'], entidadeId: string, detalhes: string) => void;
  resetarDadosDemo: () => void;
  encontrarDuplicado: (d: Partial<DocumentoFiscal>) => DocumentoFiscal | undefined;
  importarDocumentos: (docs: DocumentoFiscal[]) => void;
  exportarDados: () => any;
  substituirDados: (d: any) => void;
  carregarDemo: () => void;
  limparDemoSeAtivo: () => void;
}

const FiscalContext = createContext<FiscalContextType | null>(null);

const STORAGE_KEYS = {
  EMPRESA: 'fiscalflow_empresa_v2',
  DOCUMENTOS: 'fiscalflow_docs_v2',
  PRODUTOS: 'fiscalflow_prods_v2',
  MOVIMENTOS: 'fiscalflow_movs_v2',
  TITULOS: 'fiscalflow_titulos_v2',
  LOGS: 'fiscalflow_logs_v2',
};

const EMPRESA_VAZIA: ConfiguracaoEmpresa = {
  ...EMPRESA_PADRAO,
  razaoSocial: '', nomeFantasia: 'Minha empresa', cnpj: '', inscricaoEstadual: '',
  telefone: '', email: '', endereco: '', cidade: '', uf: '', cep: '',
};
const DEMO_FLAG = 'fiscalflow_demo_v2';
// Remove dados da versão anterior (v1), que podiam guardar fotos pesadas.
try { ['empresa', 'docs', 'prods', 'movs', 'titulos', 'logs'].forEach((k) => localStorage.removeItem(`fiscalflow_${k}_v1`)); } catch {}

function salvarLocal(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Sem espaço: guarda os documentos sem as imagens (as originais ficam no Google Drive).
    if (Array.isArray(valor)) {
      try {
        localStorage.setItem(chave, JSON.stringify(valor.map((d: any) =>
          d?.metadadosCaptura?.previewUrl ? { ...d, metadadosCaptura: { ...d.metadadosCaptura, previewUrl: undefined } } : d)));
      } catch (e) { console.warn('Armazenamento local cheio:', e); }
    }
  }
}

export const FiscalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [empresa, setEmpresa] = useState<ConfiguracaoEmpresa>(() => {
    const salvo = localStorage.getItem(STORAGE_KEYS.EMPRESA);
    return salvo ? JSON.parse(salvo) : EMPRESA_VAZIA;
  });

  const [usuarioAtual, setUsuarioAtual] = useState<Usuario>(USUARIO_PADRAO);

  const [documentos, setDocumentos] = useState<DocumentoFiscal[]>(() => {
    const salvo = localStorage.getItem(STORAGE_KEYS.DOCUMENTOS);
    return salvo ? JSON.parse(salvo) : [];
  });

  const [produtos, setProdutos] = useState<Produto[]>(() => {
    const salvo = localStorage.getItem(STORAGE_KEYS.PRODUTOS);
    return salvo ? JSON.parse(salvo) : [];
  });

  const [movimentosEstoque, setMovimentosEstoque] = useState<MovimentoEstoque[]>(() => {
    const salvo = localStorage.getItem(STORAGE_KEYS.MOVIMENTOS);
    return salvo ? JSON.parse(salvo) : [];
  });

  const [titulosFinanceiros, setTitulosFinanceiros] = useState<TituloFinanceiro[]>(() => {
    const salvo = localStorage.getItem(STORAGE_KEYS.TITULOS);
    return salvo ? JSON.parse(salvo) : [];
  });

  const [logsAuditoria, setLogsAuditoria] = useState<LogAuditoria[]>(() => {
    const salvo = localStorage.getItem(STORAGE_KEYS.LOGS);
    return salvo ? JSON.parse(salvo) : [];
  });

  // Salvar no localStorage sempre que houver alteração
  useEffect(() => {
    salvarLocal(STORAGE_KEYS.EMPRESA, empresa);
  }, [empresa]);

  useEffect(() => {
    salvarLocal(STORAGE_KEYS.DOCUMENTOS, documentos);
  }, [documentos]);

  useEffect(() => {
    salvarLocal(STORAGE_KEYS.PRODUTOS, produtos);
  }, [produtos]);

  useEffect(() => {
    salvarLocal(STORAGE_KEYS.MOVIMENTOS, movimentosEstoque);
  }, [movimentosEstoque]);

  useEffect(() => {
    salvarLocal(STORAGE_KEYS.TITULOS, titulosFinanceiros);
  }, [titulosFinanceiros]);

  useEffect(() => {
    salvarLocal(STORAGE_KEYS.LOGS, logsAuditoria);
  }, [logsAuditoria]);

  // Espelho síncrono da lista: impede duas fotos simultâneas da mesma nota de virarem dois registros
  const docsRef = useRef<DocumentoFiscal[]>(documentos);
  useEffect(() => { docsRef.current = documentos; }, [documentos]);

  // Limpeza automática de notas repetidas já gravadas (roda ao abrir o app)
  useEffect(() => {
    const { lista, descartados } = deduplicarDocumentos(documentos);
    if (!descartados.length) return;
    const idsFora = new Set(descartados.map((d) => d.id));
    // Estorna estoque de cópias que tinham sido confirmadas em dobro
    const movsFora = movimentosEstoque.filter((m) => m.documentoOrigemId && idsFora.has(m.documentoOrigemId));
    if (movsFora.length) {
      setProdutos((prev) => prev.map((p) => {
        const delta = movsFora.filter((m) => m.produtoId === p.id)
          .reduce((t, m) => t + (m.tipo === 'ENTRADA' ? m.quantidade : m.tipo === 'SAIDA' ? -m.quantidade : 0), 0);
        return delta ? { ...p, estoqueAtual: Math.max(0, p.estoqueAtual - delta) } : p;
      }));
      setMovimentosEstoque((prev) => prev.filter((m) => !(m.documentoOrigemId && idsFora.has(m.documentoOrigemId))));
    }
    setTitulosFinanceiros((prev) => prev.filter((t) => !(t.documentoOrigemId && idsFora.has(t.documentoOrigemId))));
    docsRef.current = lista;
    setDocumentos(lista);
    descartados.forEach((d) => registrarLog('DOCUMENTO_DUPLICADO_REMOVIDO', 'DOCUMENTO', d.id,
      `Registro repetido de ${d.tipo} nº ${d.numero} removido automaticamente${movsFora.length ? ' (estoque estornado)' : ''}.`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const registrarLog = (acao: string, entidade: LogAuditoria['entidade'], entidadeId: string, detalhes: string) => {
    const novoLog: LogAuditoria = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      usuario: usuarioAtual.nome,
      perfil: usuarioAtual.perfil,
      acao,
      entidade,
      entidadeId,
      detalhes,
      ipOrigem: '127.0.0.1 (Sessão Web Segura)',
    };
    setLogsAuditoria((prev) => [novoLog, ...prev]);
  };

  const adicionarDocumento = (docPartial: Partial<DocumentoFiscal>): DocumentoFiscal => {
    // Trava de duplicidade: se a nota já existe, só completa dados faltantes e devolve a existente
    const jaExiste = docsRef.current.find((d) => mesmoDocumento(d, docPartial));
    if (jaExiste) {
      const completo = completarDocumento(jaExiste, docPartial);
      docsRef.current = docsRef.current.map((d) => (d.id === jaExiste.id ? completo : d));
      setDocumentos((prev) => prev.map((d) => (d.id === jaExiste.id ? completo : d)));
      registrarLog('DOCUMENTO_DUPLICADO_BLOQUEADO', 'DOCUMENTO', jaExiste.id, `Nova captura de ${jaExiste.tipo} nº ${jaExiste.numero} ignorada: nota já registrada.`);
      return completo;
    }
    const novoId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const agora = new Date().toISOString();

    const novoDoc: DocumentoFiscal = {
      id: novoId,
      ...({ categoriaDocumento: (docPartial as any).categoriaDocumento, movimentaEstoque: (docPartial as any).movimentaEstoque } as any),
      tipo: docPartial.tipo || 'NFE',
      operacao: docPartial.operacao || 'COMPRA',
      numero: docPartial.numero || '1',
      serie: docPartial.serie || '1',
      chaveAcesso: docPartial.chaveAcesso,
      dataEmissao: docPartial.dataEmissao || agora.split('T')[0],
      emitente: { cnpjCpf: '', razaoSocial: '', ...(docPartial.emitente || {}) } as any,
      destinatario: { cnpjCpf: '', razaoSocial: '', ...(docPartial.destinatario || {}) } as any,
      itens: (docPartial.itens || []).map((item, idx) => ({
        ...item,
        id: item.id || `item-${novoId}-${idx}`,
        ...(() => {
          const sugerido = (item as any).produtoSugeridoId && produtos.find((p) => p.id === (item as any).produtoSugeridoId);
          return {
            controlarEstoque: item.controlarEstoque ?? ((docPartial as any).movimentaEstoque === false ? false : (sugerido ? sugerido.controlarEstoque : true)),
            produtoCadastradoId: item.produtoCadastradoId || (sugerido ? sugerido.id : undefined),
            statusVinculo: item.statusVinculo || (sugerido ? 'vinculado' : 'pendente'),
          };
        })(),
      })),
      totais: docPartial.totais || {
        valorProdutos: 0,
        valorFrete: 0,
        valorSeguro: 0,
        valorDesconto: 0,
        outrasDespesas: 0,
        valorTotal: 0,
      },
      cobranca: docPartial.cobranca ? Object.assign({ formaPagamento: '', condicao: 'A_VISTA' }, docPartial.cobranca, { parcelas: (docPartial.cobranca as any).parcelas || [] }) as any : {
        formaPagamento: 'BOLETO',
        condicao: 'A_VISTA',
        parcelas: [{ numero: 1, vencimento: agora.split('T')[0], valor: 0 }],
      },
      categoriaFinanceiraSugerida: docPartial.categoriaFinanceiraSugerida,
      categoriaFinanceiraDefinida: docPartial.categoriaFinanceiraDefinida || docPartial.categoriaFinanceiraSugerida,
      statusConferencia: 'PENDENTE',
      inconsistencias: [],
      metadadosCaptura: docPartial.metadadosCaptura || {
        origem: 'XML',
        dataCaptura: agora,
      },
      dataCriacao: agora,
      dataAtualizacao: agora,
    };

    // Auditar inconsistências antes de inserir
    const inconsistencias = auditarDocumentoFiscal(
      novoDoc,
      documentos,
      produtos,
      empresa.toleranciaArredondamentoCentavos
    );
    novoDoc.inconsistencias = inconsistencias;

    docsRef.current = [novoDoc, ...docsRef.current];
    setDocumentos((prev) => [novoDoc, ...prev]);
    registrarLog('DOCUMENTO_RECEBIDO', 'DOCUMENTO', novoId, `Documento nº ${novoDoc.numero} (${novoDoc.tipo}) recebido via ${novoDoc.metadadosCaptura.origem}.`);
    return novoDoc;
  };

  const exportarDados = () => ({ documentos, produtos, movimentosEstoque, titulosFinanceiros, logsAuditoria });
  const substituirDados = (d: any) => {
    setDocumentos(d?.documentos || []);
    setProdutos(d?.produtos || []);
    setMovimentosEstoque(d?.movimentosEstoque || []);
    setTitulosFinanceiros(d?.titulosFinanceiros || []);
    setLogsAuditoria(d?.logsAuditoria || []);
  };

  const importarDocumentos = (docs: DocumentoFiscal[]) => {
    setDocumentos((prev) => {
      const ids = new Set(prev.map((d) => d.id));
      return [...prev, ...docs.filter((d) => !ids.has(d.id))];
    });
  };

  const atualizarDocumento = (id: string, updates: Partial<DocumentoFiscal>) => {
    setDocumentos((prev) =>
      prev.map((doc) => {
        if (doc.id !== id) return doc;
        const atualizado = {
          ...doc,
          ...updates,
          dataAtualizacao: new Date().toISOString(),
        };
        // Reauditar automaticamente
        atualizado.inconsistencias = auditarDocumentoFiscal(
          atualizado,
          prev.filter((d) => d.id !== id),
          produtos,
          empresa.toleranciaArredondamentoCentavos
        );
        return atualizado;
      })
    );
  };

  const reexecutarAuditoria = (docId: string) => {
    setDocumentos((prev) =>
      prev.map((doc) => {
        if (doc.id !== docId) return doc;
        return {
          ...doc,
          inconsistencias: auditarDocumentoFiscal(
            doc,
            prev.filter((d) => d.id !== docId),
            produtos,
            empresa.toleranciaArredondamentoCentavos
          ),
        };
      })
    );
  };

  // Confirmação transacional e idempotente
  const confirmarDocumento = (id: string): { sucesso: boolean; mensagem: string; movimentos?: MovimentoEstoque[]; doc?: DocumentoFiscal } => {
    const docOrig = documentos.find((d) => d.id === id);
    if (!docOrig) return { sucesso: false, mensagem: 'Documento não encontrado.' };
    let doc: DocumentoFiscal = docOrig;

    if (doc.statusConferencia === 'CONFIRMADO') {
      return {
        sucesso: false,
        mensagem: 'Operação ignorada: Este documento já foi confirmado e lançado anteriormente (idempotência preservada).',
      };
    }

    const duplicado = documentos.find((d) => d.id !== id && d.statusConferencia === 'CONFIRMADO' && mesmoDocumento(d, doc));
    if (duplicado) {
      return {
        sucesso: false,
        mensagem: `Nota já lançada: ${duplicado.tipo} nº ${duplicado.numero} de ${duplicado.emitente?.razaoSocial || 'mesmo emitente'} foi confirmada antes. O estoque não foi alterado.`,
      };
    }

    // Nunca trava: completa o que estiver ilegível priorizando o valor final da nota (botão master)
    {
      const n = (x: any) => (typeof x === 'number' && isFinite(x) ? x : 0);
      const itens = doc.itens.map((it) => {
        let q = n(it.quantidade), u = n(it.valorUnitario), t = n(it.valorTotal);
        if (!q && u && t) q = Math.round((t / u) * 1000) / 1000;
        if (!q) q = 1;
        if (!u && t) u = t / q;
        if (!t && u) t = q * u;
        return { ...it, quantidade: q, valorUnitario: u, valorTotal: t };
      });
      const soma = itens.reduce((a, it) => a + it.valorTotal, 0);
      const totais = { ...doc.totais, valorTotal: n(doc.totais?.valorTotal) || soma };
      doc = { ...doc, itens, totais };
    }

    const agora = new Date().toISOString();
    const novosMovimentos: MovimentoEstoque[] = [];
    const novosTitulos: TituloFinanceiro[] = [];
    let produtosAtualizados = [...produtos];

    // 1. Processar itens de estoque
    for (const item of doc.itens) {
      if (!item.controlarEstoque) continue;

      let produtoAlvo: Produto | undefined;

      if (item.statusVinculo === 'novo_produto' || (!item.produtoCadastradoId && item.statusVinculo !== 'ignorado')) {
        // Criar novo produto automaticamente
        const novoProd: Produto = {
          id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          codigo: item.codigo || `COD-${Math.floor(1000 + Math.random() * 9000)}`,
          nome: (item as any).descricaoPadronizada || item.descricao,
          codigoBarrasEan: (item as any).codigoBarras || undefined,
          categoria: (item as any).categoriaProduto || doc.categoriaFinanceiraDefinida || 'Insumos',
          unidade: item.unidade || 'UN',
          estoqueAtual: 0,
          estoqueMinimo: 5,
          custoMedio: item.valorUnitario,
          precoVenda: item.valorUnitario * 1.5,
          controlarEstoque: true,
          ncmPadrao: item.ncm,
          ativo: true,
          dataCadastro: agora,
        };
        produtosAtualizados.push(novoProd);
        produtoAlvo = novoProd;
      } else if (item.produtoCadastradoId) {
        produtoAlvo = produtosAtualizados.find((p) => p.id === item.produtoCadastradoId);
      }

      if (produtoAlvo) {
        const saldoAnterior = produtoAlvo.estoqueAtual;
        const tipoMov: 'ENTRADA' | 'SAIDA' = doc.operacao === 'COMPRA' ? 'ENTRADA' : 'SAIDA';
        const qtdMovimento = tipoMov === 'ENTRADA' ? item.quantidade : -item.quantidade;
        const saldoResultante = Math.max(0, saldoAnterior + qtdMovimento);

        // Recalcular custo médio se for compra/entrada
        let novoCustoMedio = produtoAlvo.custoMedio;
        if (tipoMov === 'ENTRADA' && item.valorUnitario > 0) {
          const valorEstoqueAnterior = saldoAnterior * produtoAlvo.custoMedio;
          const valorEntrada = item.quantidade * item.valorUnitario;
          const quantidadeTotal = saldoAnterior + item.quantidade;
          novoCustoMedio = quantidadeTotal > 0 ? (valorEstoqueAnterior + valorEntrada) / quantidadeTotal : item.valorUnitario;
        }

        // Atualizar produto no array
        produtosAtualizados = produtosAtualizados.map((p) =>
          p.id === produtoAlvo!.id
            ? {
                ...p,
                estoqueAtual: saldoResultante,
                custoMedio: parseFloat(novoCustoMedio.toFixed(2)),
                dataUltimaMovimentacao: agora,
              }
            : p
        );

        const movId = `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        novosMovimentos.push({
          id: movId,
          data: agora,
          produtoId: produtoAlvo.id,
          produtoNome: produtoAlvo.nome,
          tipo: tipoMov,
          quantidade: item.quantidade,
          saldoAnterior,
          saldoResultante,
          custoUnitario: item.valorUnitario,
          valorTotal: item.valorTotal,
          documentoOrigemId: doc.id,
          documentoNumero: doc.numero,
          motivo: `${doc.operacao === 'COMPRA' ? 'Compra' : 'Venda'} ${doc.tipo} nº ${doc.numero}`,
          usuario: usuarioAtual.nome,
        });
      }
    }

    // 2. Processar títulos financeiros (Contas a Pagar / Receber)
    const tipoTitulo = doc.operacao === 'COMPRA' ? 'PAGAR' : 'RECEBER';
    const pessoa = doc.operacao === 'COMPRA' ? doc.emitente.razaoSocial : doc.destinatario.razaoSocial;
    const cnpjPessoa = doc.operacao === 'COMPRA' ? doc.emitente.cnpjCpf : doc.destinatario.cnpjCpf;

    if (doc.cobranca.parcelas && doc.cobranca.parcelas.length > 0) {
      doc.cobranca.parcelas.forEach((p, idx) => {
        const titId = `tit-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
        novosTitulos.push({
          id: titId,
          tipo: tipoTitulo,
          documentoOrigemId: doc.id,
          documentoNumero: doc.numero,
          parcelaNumero: p.numero || idx + 1,
          totalParcelas: doc.cobranca.parcelas.length,
          pessoa: pessoa || 'Pessoa não identificada',
          cnpjCpf: cnpjPessoa,
          categoria: doc.categoriaFinanceiraDefinida || 'Despesas Diversas',
          dataEmissao: doc.dataEmissao,
          dataVencimento: p.vencimento || doc.dataEmissao,
          valor: p.valor,
          status: 'PREVISTO',
          formaPagamento: doc.cobranca.formaPagamento,
          historico: `${tipoTitulo === 'PAGAR' ? 'Fornecedor' : 'Cliente'}: ${pessoa} - Parcela ${p.numero || idx + 1}/${doc.cobranca.parcelas.length} da ${doc.tipo} nº ${doc.numero}`,
        });
      });
    } else {
      // Criação de 1 parcela padrão à vista caso não haja parcelas
      const titId = `tit-${Date.now()}-0-${Math.random().toString(36).slice(2, 6)}`;
      novosTitulos.push({
        id: titId,
        tipo: tipoTitulo,
        documentoOrigemId: doc.id,
        documentoNumero: doc.numero,
        parcelaNumero: 1,
        totalParcelas: 1,
        pessoa: pessoa || 'Pessoa não identificada',
        cnpjCpf: cnpjPessoa,
        categoria: doc.categoriaFinanceiraDefinida || 'Despesas Diversas',
        dataEmissao: doc.dataEmissao,
        dataVencimento: doc.dataEmissao,
        valor: doc.totais.valorTotal,
        status: 'PREVISTO',
        formaPagamento: doc.cobranca.formaPagamento,
        historico: `${tipoTitulo === 'PAGAR' ? 'Fornecedor' : 'Cliente'}: ${pessoa} - Pagamento à vista da ${doc.tipo} nº ${doc.numero}`,
      });
    }

    // 3. Atualizar estados de forma síncrona/atômica
    setProdutos(produtosAtualizados);
    setMovimentosEstoque((prev) => [...novosMovimentos, ...prev]);
    setTitulosFinanceiros((prev) => [...novosTitulos, ...prev]);

    // 4. Marcar documento como CONFIRMADO com vínculo rastreável
    setDocumentos((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              statusConferencia: 'CONFIRMADO',
              itens: doc!.itens,
              totais: doc!.totais,
              dataAtualizacao: agora,
              lancamentoRealizado: {
                dataLancamento: agora,
                usuario: usuarioAtual.nome,
                idMovimentosEstoque: novosMovimentos.map((m) => m.id),
                idTitulosFinanceiros: novosTitulos.map((t) => t.id),
              },
            }
          : d
      )
    );

    registrarLog(
      'LANCAMENTO_CONFIRMADO',
      'DOCUMENTO',
      doc.id,
      `Conferência concluída. Gerados ${novosMovimentos.length} movimentos de estoque e ${novosTitulos.length} títulos de ${tipoTitulo.toLowerCase()}.`
    );

    return {
      sucesso: true,
      mensagem: `Documento nº ${doc.numero} confirmado com sucesso! Estoque e financeiro atualizados com total rastreabilidade.`,
      movimentos: novosMovimentos,
      doc: { ...doc, statusConferencia: 'CONFIRMADO' } as DocumentoFiscal,
    };
  };

  const rejeitarDocumento = (id: string, motivo: string) => {
    setDocumentos((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              statusConferencia: 'REJEITADO',
              observacoes: motivo,
              dataAtualizacao: new Date().toISOString(),
            }
          : d
      )
    );
    registrarLog('DOCUMENTO_REJEITADO', 'DOCUMENTO', id, `Documento rejeitado pelo conferente. Motivo: ${motivo}`);
  };

  const estornarDocumento = (id: string, motivo: string): { sucesso: boolean; mensagem: string } => {
    const doc = documentos.find((d) => d.id === id);
    if (!doc) return { sucesso: false, mensagem: 'Documento não encontrado.' };
    if (doc.statusConferencia !== 'CONFIRMADO') {
      return { sucesso: false, mensagem: 'Apenas documentos confirmados podem ser estornados.' };
    }

    const agora = new Date().toISOString();
    let produtosAtualizados = [...produtos];
    const movimentosEstorno: MovimentoEstoque[] = [];

    // Reverter estoque dos itens lançados
    if (doc.lancamentoRealizado?.idMovimentosEstoque) {
      const movimentosOriginais = movimentosEstoque.filter((m) =>
        doc.lancamentoRealizado?.idMovimentosEstoque.includes(m.id)
      );

      for (const mov of movimentosOriginais) {
        const prod = produtosAtualizados.find((p) => p.id === mov.produtoId);
        if (prod) {
          const saldoAnterior = prod.estoqueAtual;
          // Reverter: se foi entrada, agora diminui; se foi saída, agora soma
          const delta = mov.tipo === 'ENTRADA' ? -mov.quantidade : mov.quantidade;
          const saldoResultante = Math.max(0, saldoAnterior + delta);

          produtosAtualizados = produtosAtualizados.map((p) =>
            p.id === prod.id ? { ...p, estoqueAtual: saldoResultante, dataUltimaMovimentacao: agora } : p
          );

          movimentosEstorno.push({
            id: `estorno-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            data: agora,
            produtoId: prod.id,
            produtoNome: prod.nome,
            tipo: 'ESTORNO',
            quantidade: mov.quantidade,
            saldoAnterior,
            saldoResultante,
            custoUnitario: mov.custoUnitario,
            valorTotal: mov.valorTotal,
            documentoOrigemId: doc.id,
            documentoNumero: doc.numero,
            motivo: `ESTORNO de ${mov.motivo}: ${motivo}`,
            usuario: usuarioAtual.nome,
          });
        }
      }
    }

    // Cancelar/estornar títulos financeiros correspondentes
    setTitulosFinanceiros((prev) =>
      prev.map((t) => {
        if (t.documentoOrigemId === doc.id) {
          return {
            ...t,
            status: 'ESTORNADO',
            historico: `${t.historico} [ESTORNADO em ${agora.slice(0, 10)}: ${motivo}]`,
          };
        }
        return t;
      })
    );

    setProdutos(produtosAtualizados);
    setMovimentosEstoque((prev) => [...movimentosEstorno, ...prev]);

    setDocumentos((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              statusConferencia: 'CANCELADO',
              observacoes: `Estornado pelo usuário ${usuarioAtual.nome}. Justificativa: ${motivo}`,
              dataAtualizacao: agora,
            }
          : d
      )
    );

    registrarLog(
      'DOCUMENTO_ESTORNADO',
      'DOCUMENTO',
      doc.id,
      `Lançamentos estornados com sucesso. ${movimentosEstorno.length} movimentações reversas no estoque e títulos cancelados. Motivo: ${motivo}`
    );

    return { sucesso: true, mensagem: `Documento nº ${doc.numero} estornado com sucesso. Auditoria e saldos atualizados.` };
  };

  const liquidarTitulo = (tituloId: string, valorPago: number, formaPagamento: FormaPagamento) => {
    const agora = new Date().toISOString();
    setTitulosFinanceiros((prev) =>
      prev.map((t) => {
        if (t.id !== tituloId) return t;
        const novoStatus = t.tipo === 'PAGAR' ? 'PAGO' : 'RECEBIDO';
        return {
          ...t,
          status: novoStatus,
          valorPago: valorPago || t.valor,
          formaPagamento,
          dataLiquidacao: agora.slice(0, 10),
        };
      })
    );
    registrarLog(
      'TITULO_LIQUIDADO',
      'FINANCEIRO',
      tituloId,
      `Título liquidado no valor de R$ ${valorPago.toFixed(2)} via ${formaPagamento}.`
    );
  };

  const cadastrarProduto = (prodData: Omit<Produto, 'id' | 'dataCadastro'>): Produto => {
    const novoProduto: Produto = {
      ...prodData,
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dataCadastro: new Date().toISOString(),
      ativo: true,
    };
    setProdutos((prev) => [novoProduto, ...prev]);
    registrarLog('PRODUTO_CADASTRADO', 'PRODUTO', novoProduto.id, `Produto "${novoProduto.nome}" (${novoProduto.codigo}) cadastrado.`);
    return novoProduto;
  };

  const atualizarProduto = (id: string, updates: Partial<Produto>) => {
    setProdutos((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        return { ...p, ...updates };
      })
    );
    registrarLog('PRODUTO_ATUALIZADO', 'PRODUTO', id, `Dados do produto ${id} atualizados.`);
  };

  const ajustarEstoqueManual = (produtoId: string, novaQuantidade: number, motivo: string) => {
    const prod = produtos.find((p) => p.id === produtoId);
    if (!prod) return;
    const agora = new Date().toISOString();
    const saldoAnterior = prod.estoqueAtual;
    const diferenca = novaQuantidade - saldoAnterior;
    if (diferenca === 0) return;

    const saldoResultante = Math.max(0, novaQuantidade);

    setProdutos((prev) =>
      prev.map((p) =>
        p.id === produtoId ? { ...p, estoqueAtual: saldoResultante, dataUltimaMovimentacao: agora } : p
      )
    );

    const novoMov: MovimentoEstoque = {
      id: `mov-ajuste-${Date.now()}`,
      data: agora,
      produtoId: prod.id,
      produtoNome: prod.nome,
      tipo: 'AJUSTE',
      quantidade: Math.abs(diferenca),
      saldoAnterior,
      saldoResultante,
      custoUnitario: prod.custoMedio,
      valorTotal: Math.abs(diferenca) * prod.custoMedio,
      motivo: `Ajuste manual de inventário: ${motivo}`,
      usuario: usuarioAtual.nome,
    };

    setMovimentosEstoque((prev) => [novoMov, ...prev]);
    registrarLog(
      'ESTOQUE_AJUSTADO_MANUALMENTE',
      'ESTOQUE',
      produtoId,
      `Saldo ajustado de ${saldoAnterior} para ${saldoResultante} (${prod.unidade}). Motivo: ${motivo}`
    );
  };

  const resetarDadosDemo = () => {
    setEmpresa(EMPRESA_PADRAO);
    setDocumentos(DOCUMENTOS_INICIAIS);
    setProdutos(PRODUTOS_INICIAIS);
    setMovimentosEstoque(MOVIMENTOS_INICIAIS);
    setTitulosFinanceiros(TITULOS_INICIAIS);
    setLogsAuditoria(LOGS_INICIAIS);
    Object.keys(localStorage).filter((k) => k.startsWith('fiscalflow_')).forEach((k) => localStorage.removeItem(k));
    try { localStorage.setItem(DEMO_FLAG, '1'); } catch {}
    registrarLog('SISTEMA_RESTAURADO', 'CONFIGURACAO', 'root', 'Base de dados restaurada para estado de demonstração.');
  };

  const encontrarDuplicado = (d: Partial<DocumentoFiscal>) => docsRef.current.find((x) => mesmoDocumento(x, d));

  const carregarDemo = () => {
    setEmpresa(EMPRESA_PADRAO);
    setDocumentos(DOCUMENTOS_INICIAIS);
    setProdutos(PRODUTOS_INICIAIS);
    setMovimentosEstoque(MOVIMENTOS_INICIAIS);
    setTitulosFinanceiros(TITULOS_INICIAIS);
    setLogsAuditoria(LOGS_INICIAIS);
    try { localStorage.setItem(DEMO_FLAG, '1'); } catch {}
  };

  const limparDemoSeAtivo = () => {
    if (localStorage.getItem(DEMO_FLAG) !== '1') return;
    setEmpresa(EMPRESA_VAZIA);
    setDocumentos([]);
    setProdutos([]);
    setMovimentosEstoque([]);
    setTitulosFinanceiros([]);
    setLogsAuditoria([]);
    try { localStorage.removeItem(DEMO_FLAG); } catch {}
  };

  return (
    <FiscalContext.Provider
      value={{
        empresa,
        setEmpresa,
        usuarioAtual,
        setUsuarioAtual,
        documentos,
        produtos,
        movimentosEstoque,
        titulosFinanceiros,
        logsAuditoria,
        adicionarDocumento,
        atualizarDocumento,
        confirmarDocumento,
        rejeitarDocumento,
        estornarDocumento,
        importarDocumentos,
        exportarDados,
        substituirDados,
        cadastrarProduto,
        atualizarProduto,
        ajustarEstoqueManual,
        liquidarTitulo,
        reexecutarAuditoria,
        registrarLog,
        resetarDadosDemo,
        encontrarDuplicado,
        carregarDemo,
        limparDemoSeAtivo,
      }}
    >
      {children}
    </FiscalContext.Provider>
  );
};

export function useFiscal() {
  const ctx = useContext(FiscalContext);
  if (!ctx) {
    throw new Error('useFiscal deve ser utilizado dentro de um FiscalProvider');
  }
  return ctx;
}
