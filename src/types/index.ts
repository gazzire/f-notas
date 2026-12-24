export type TipoDocumento = 'NFE' | 'NFCE' | 'NFSE' | 'CUPOM';
export type TipoOperacao = 'COMPRA' | 'VENDA';
export type StatusConferencia = 'PENDENTE' | 'CONFIRMADO' | 'REJEITADO' | 'CANCELADO';
export type StatusVinculoItem = 'vinculado' | 'novo_produto' | 'ignorado' | 'pendente';
export type OrigemCaptura = 'XML' | 'IMAGEM' | 'PDF' | 'QR_CODE';

export interface EmitenteDestinatario {
  cnpjCpf: string;
  razaoSocial: string;
  nomeFantasia?: string;
  inscricaoEstadual?: string;
  municipio?: string;
  uf?: string;
  endereco?: string;
}

export interface ImpostosItem {
  icms?: number;
  pis?: number;
  cofins?: number;
  ipi?: number;
}

export interface ItemFiscal {
  id: string;
  codigo: string;
  descricao: string;
  ncm?: string;
  cfop?: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  desconto?: number;
  impostos?: ImpostosItem;
  // Vinculação com o cadastro de produtos
  produtoCadastradoId?: string;
  produtoCadastradoNome?: string;
  controlarEstoque: boolean;
  statusVinculo: StatusVinculoItem;
  sugestaoIa?: string;
  motivoSugestao?: string;
}

export interface TotaisFiscais {
  valorProdutos: number;
  valorFrete: number;
  valorSeguro: number;
  valorDesconto: number;
  outrasDespesas: number;
  valorTotal: number;
  impostosTotais?: {
    icms?: number;
    pis?: number;
    cofins?: number;
  };
}

export interface ParcelaFiscal {
  numero: number;
  vencimento: string; // YYYY-MM-DD
  valor: number;
}

export type FormaPagamento =
  | 'DINHEIRO'
  | 'PIX'
  | 'BOLETO'
  | 'CARTAO_CREDITO'
  | 'CARTAO_DEBITO'
  | 'TRANSFERENCIA'
  | 'DUPLICATA'
  | 'OUTROS';

export interface CobrancaFiscal {
  formaPagamento: FormaPagamento;
  condicao: 'A_VISTA' | 'A_PRAZO';
  parcelas: ParcelaFiscal[];
}

export interface Inconsistencia {
  id: string;
  tipo: 'erro' | 'aviso' | 'info';
  campo: string;
  mensagem: string;
  resolvido?: boolean;
}

export interface MetadadosCaptura {
  origem: OrigemCaptura;
  arquivoNome?: string;
  previewUrl?: string; // Data URL da imagem/PDF ou representação gráfica
  dataCaptura: string;
  confiancaIa?: number;
  conteudoXmlRaw?: string;
  qrCodeUrl?: string;
}

export interface LancamentoRealizado {
  dataLancamento: string;
  usuario: string;
  idMovimentosEstoque: string[];
  idTitulosFinanceiros: string[];
}

export interface DocumentoFiscal {
  id: string;
  tipo: TipoDocumento;
  operacao: TipoOperacao;
  numero: string;
  serie: string;
  chaveAcesso?: string; // 44 dígitos
  dataEmissao: string; // YYYY-MM-DD
  dataEntradaSaida?: string;
  emitente: EmitenteDestinatario;
  destinatario: EmitenteDestinatario;
  itens: ItemFiscal[];
  totais: TotaisFiscais;
  cobranca: CobrancaFiscal;
  categoriaFinanceiraSugerida?: string;
  categoriaFinanceiraDefinida?: string;
  statusConferencia: StatusConferencia;
  inconsistencias: Inconsistencia[];
  metadadosCaptura: MetadadosCaptura;
  lancamentoRealizado?: LancamentoRealizado;
  driveFileId?: string;
  driveFileUrl?: string;
  driveSincronizado?: boolean;
  driveSincronizadoEm?: string;
  observacoes?: string;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface Produto {
  id: string;
  codigo: string;
  codigoBarrasEan?: string;
  nome: string;
  categoria: string;
  unidade: string;
  estoqueAtual: number;
  estoqueMinimo: number;
  custoMedio: number;
  precoVenda: number;
  controlarEstoque: boolean;
  ncmPadrao?: string;
  ativo: boolean;
  dataCadastro: string;
  dataUltimaMovimentacao?: string;
}

export type TipoMovimentoEstoque = 'ENTRADA' | 'SAIDA' | 'AJUSTE' | 'ESTORNO';

export interface MovimentoEstoque {
  id: string;
  data: string;
  produtoId: string;
  produtoNome: string;
  tipo: TipoMovimentoEstoque;
  quantidade: number;
  saldoAnterior: number;
  saldoResultante: number;
  custoUnitario: number;
  valorTotal: number;
  documentoOrigemId?: string;
  documentoNumero?: string;
  motivo: string;
  usuario: string;
}

export type StatusTituloFinanceiro = 'PREVISTO' | 'PAGO' | 'RECEBIDO' | 'VENCIDO' | 'CANCELADO' | 'ESTORNADO';

export interface TituloFinanceiro {
  id: string;
  tipo: 'PAGAR' | 'RECEBER';
  documentoOrigemId?: string;
  documentoNumero?: string;
  parcelaNumero: number;
  totalParcelas: number;
  pessoa: string; // Nome do Fornecedor ou Cliente
  cnpjCpf: string;
  categoria: string;
  dataEmissao: string;
  dataVencimento: string;
  dataLiquidacao?: string;
  valor: number;
  valorPago?: number;
  status: StatusTituloFinanceiro;
  formaPagamento: FormaPagamento;
  historico: string;
  comprovante?: string;
}

export interface LogAuditoria {
  id: string;
  timestamp: string;
  usuario: string;
  perfil: string;
  acao: string;
  entidade: 'DOCUMENTO' | 'ESTOQUE' | 'FINANCEIRO' | 'PRODUTO' | 'CONFIGURACAO';
  entidadeId: string;
  detalhes: string;
  ipOrigem: string;
}

export interface ConfiguracaoEmpresa {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  inscricaoEstadual: string;
  regimeTributario: 'SIMPLES_NACIONAL' | 'LUCRO_PRESUMIDO' | 'LUCRO_REAL' | 'MEI';
  telefone: string;
  email: string;
  endereco: string;
  cidade: string;
  uf: string;
  cep: string;
  // Parâmetros fiscais e de segurança
  bloquearSemConferencia: boolean;
  exigirChaveValida: boolean;
  toleranciaArredondamentoCentavos: number;
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  perfil: 'ADMIN' | 'CONFERENTE' | 'FINANCEIRO' | 'OPERADOR';
}
