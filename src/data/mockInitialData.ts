import {
  ConfiguracaoEmpresa,
  DocumentoFiscal,
  LogAuditoria,
  MovimentoEstoque,
  Produto,
  TituloFinanceiro,
  Usuario,
} from '../types';

export const EMPRESA_PADRAO: ConfiguracaoEmpresa = {
  razaoSocial: 'MERCADO CASA AURORA LTDA',
  nomeFantasia: 'Mercado Casa Aurora',
  cnpj: '98.765.432/0001-10',
  inscricaoEstadual: '114.892.403.119',
  regimeTributario: 'SIMPLES_NACIONAL',
  telefone: '(11) 3456-7890',
  email: 'contato@mercadocasaaurora.com.br',
  endereco: 'Rua Augusta, 1420 - Consolação',
  cidade: 'São Paulo',
  uf: 'SP',
  cep: '01304-001',
  bloquearSemConferencia: true,
  exigirChaveValida: true,
  toleranciaArredondamentoCentavos: 0.05,
};

export const USUARIO_PADRAO: Usuario = {
  id: 'usr-1',
  nome: 'Marina Lopes',
  email: 'marina@mercadocasaaurora.com.br',
  cargo: 'Gerente Administrativo',
  perfil: 'ADMIN',
};

export const PRODUTOS_INICIAIS: Produto[] = [
  {
    id: 'prod-1',
    codigo: 'CAF-ARAB',
    codigoBarrasEan: '7891000100012',
    nome: 'Café Especial Grão Arábica 1kg',
    categoria: 'Insumos',
    unidade: 'KG',
    estoqueAtual: 28,
    estoqueMinimo: 15,
    custoMedio: 45.0,
    precoVenda: 75.0,
    controlarEstoque: true,
    ncmPadrao: '09012100',
    ativo: true,
    dataCadastro: '2026-01-15T08:00:00Z',
  },
  {
    id: 'prod-2',
    codigo: 'LEI-INT',
    codigoBarrasEan: '7891000200029',
    nome: 'Leite Integral UHT 1L (Caixa c/ 12)',
    categoria: 'Insumos',
    unidade: 'CX',
    estoqueAtual: 14,
    estoqueMinimo: 10,
    custoMedio: 58.8,
    precoVenda: 96.0,
    controlarEstoque: true,
    ncmPadrao: '04012010',
    ativo: true,
    dataCadastro: '2026-01-15T08:00:00Z',
  },
  {
    id: 'prod-3',
    codigo: 'COP-200',
    codigoBarrasEan: '7891000300036',
    nome: 'Copo Térmico Biodegradável 200ml (Pct 100un)',
    categoria: 'Embalagens',
    unidade: 'PCT',
    estoqueAtual: 6,
    estoqueMinimo: 8, // Em alerta de estoque baixo!
    custoMedio: 22.5,
    precoVenda: 0.0,
    controlarEstoque: true,
    ncmPadrao: '39241000',
    ativo: true,
    dataCadastro: '2026-01-20T08:00:00Z',
  },
  {
    id: 'prod-4',
    codigo: 'ACUC-DEM',
    codigoBarrasEan: '7891000400043',
    nome: 'Açúcar Demerara Orgânico 1kg',
    categoria: 'Insumos',
    unidade: 'KG',
    estoqueAtual: 4, // Em alerta de estoque crítico!
    estoqueMinimo: 10,
    custoMedio: 7.2,
    precoVenda: 12.0,
    controlarEstoque: true,
    ncmPadrao: '17011400',
    ativo: true,
    dataCadastro: '2026-02-01T08:00:00Z',
  },
  {
    id: 'prod-5',
    codigo: 'SER-MANUT',
    nome: 'Serviço de Manutenção Preventiva Cafeteira Espresso',
    categoria: 'Serviços',
    unidade: 'UN',
    estoqueAtual: 0,
    estoqueMinimo: 0,
    custoMedio: 350.0,
    precoVenda: 0.0,
    controlarEstoque: false, // Serviço sem estoque
    ativo: true,
    dataCadastro: '2026-02-10T08:00:00Z',
  },
];

export const DOCUMENTOS_INICIAIS: DocumentoFiscal[] = [
  {
    id: 'doc-seed-1',
    tipo: 'NFE',
    operacao: 'COMPRA',
    numero: '10482',
    serie: '1',
    chaveAcesso: '35261012345678000195550010000104821876543210',
    dataEmissao: '2026-10-10',
    emitente: {
      cnpjCpf: '12.345.678/0001-95',
      razaoSocial: 'DISTRIBUIDORA DE ALIMENTOS PAULISTA LTDA',
      nomeFantasia: 'Paulista Alimentos',
      inscricaoEstadual: '112.334.556.789',
      municipio: 'São Paulo',
      uf: 'SP',
    },
    destinatario: {
      cnpjCpf: '19.876.543/0001-20',
      razaoSocial: 'CAFÉ & BISTRO BOA VISTA LTDA - ME',
      municipio: 'São Paulo',
      uf: 'SP',
    },
    itens: [
      {
        id: 'item-seed-1',
        codigo: 'CAF-001',
        descricao: 'CAFE EM GRAO ESPECIAL ARABICA 1KG',
        ncm: '09012100',
        cfop: '5102',
        unidade: 'KG',
        quantidade: 10,
        valorUnitario: 45.0,
        valorTotal: 450.0,
        desconto: 0,
        produtoCadastradoId: 'prod-1',
        produtoCadastradoNome: 'Café Especial Grão Arábica 1kg',
        controlarEstoque: true,
        statusVinculo: 'vinculado',
      },
      {
        id: 'item-seed-2',
        codigo: 'LEI-002',
        descricao: 'LEITE INTEGRAL UHT 1L TP CX C/ 12 UN',
        ncm: '04012010',
        cfop: '5102',
        unidade: 'CX',
        quantidade: 5,
        valorUnitario: 58.8,
        valorTotal: 294.0,
        desconto: 14.0,
        produtoCadastradoId: 'prod-2',
        produtoCadastradoNome: 'Leite Integral UHT 1L (Caixa c/ 12)',
        controlarEstoque: true,
        statusVinculo: 'vinculado',
      },
      {
        id: 'item-seed-3',
        codigo: 'COP-003',
        descricao: 'COPO DESCARTAVEL TERMICO 200ML C/ 100 UN',
        ncm: '39241000',
        cfop: '5405',
        unidade: 'PCT',
        quantidade: 4,
        valorUnitario: 22.5,
        valorTotal: 90.0,
        desconto: 0,
        produtoCadastradoId: 'prod-3',
        produtoCadastradoNome: 'Copo Térmico Biodegradável 200ml (Pct 100un)',
        controlarEstoque: true,
        statusVinculo: 'vinculado',
      },
    ],
    totais: {
      valorProdutos: 834.0,
      valorFrete: 35.0,
      valorSeguro: 0,
      valorDesconto: 14.0,
      outrasDespesas: 0,
      valorTotal: 855.0,
      impostosTotais: {
        icms: 100.08,
        pis: 13.76,
        cofins: 63.38,
      },
    },
    cobranca: {
      formaPagamento: 'BOLETO',
      condicao: 'A_PRAZO',
      parcelas: [
        {
          numero: 1,
          vencimento: '2026-10-25',
          valor: 427.5,
        },
        {
          numero: 2,
          vencimento: '2026-11-10',
          valor: 427.5,
        },
      ],
    },
    categoriaFinanceiraSugerida: 'Matéria-Prima & Insumos para Produção',
    categoriaFinanceiraDefinida: 'Matéria-Prima & Insumos para Produção',
    statusConferencia: 'CONFIRMADO',
    inconsistencias: [],
    metadadosCaptura: {
      origem: 'XML',
      arquivoNome: 'NFe35261012345678000195550010000104821876543210.xml',
      dataCaptura: '2026-10-10T14:32:00Z',
    },
    lancamentoRealizado: {
      dataLancamento: '2026-10-10T14:40:00Z',
      usuario: 'Mariana Silveira',
      idMovimentosEstoque: ['mov-seed-1', 'mov-seed-2', 'mov-seed-3'],
      idTitulosFinanceiros: ['tit-seed-1', 'tit-seed-2'],
    },
    dataCriacao: '2026-10-10T14:32:00Z',
    dataAtualizacao: '2026-10-10T14:40:00Z',
  },
  {
    id: 'doc-seed-1847',
    tipo: 'NFE',
    operacao: 'COMPRA',
    numero: '1847',
    serie: '',
    chaveAcesso: '',
    dataEmissao: '2026-10-13',
    emitente: {
      cnpjCpf: '12.345.678/0001-90',
      razaoSocial: 'Distribuidora Vila Nova',
      nomeFantasia: 'Vila Nova Distribuidora',
      municipio: 'São Paulo',
      uf: 'SP',
    },
    destinatario: {
      cnpjCpf: '98.765.432/0001-10',
      razaoSocial: 'Mercado Casa Aurora',
      municipio: 'São Paulo',
      uf: 'SP',
    },
    itens: [
      {
        id: 'item-1847-1',
        codigo: 'CAF-001',
        descricao: 'CAFE EM GRAO ESPECIAL 1KG',
        ncm: '09012100',
        cfop: '5102',
        unidade: 'KG',
        quantidade: 10,
        valorUnitario: 45.0,
        valorTotal: 450.0,
        produtoCadastradoId: 'prod-1',
        produtoCadastradoNome: 'Café Especial Grão Arábica 1kg',
        controlarEstoque: true,
        statusVinculo: 'vinculado',
      },
      {
        id: 'item-1847-2',
        codigo: 'LEI-002',
        descricao: 'LEITE INTEGRAL 1L',
        ncm: '04012010',
        cfop: '5102',
        unidade: 'UN',
        quantidade: 12,
        valorUnitario: 4.5,
        valorTotal: 54.0,
        produtoCadastradoId: 'prod-2',
        produtoCadastradoNome: 'Leite Integral UHT 1L (Caixa c/ 12)',
        controlarEstoque: true,
        statusVinculo: 'vinculado',
      },
      {
        id: 'item-1847-3',
        codigo: 'BISC-003',
        descricao: 'BISCOITO ARTESANAL AMANTEIGADO 200G',
        ncm: '19053100',
        cfop: '5102',
        unidade: 'PCT',
        quantidade: 8,
        valorUnitario: 8.5,
        valorTotal: 68.0,
        controlarEstoque: true,
        statusVinculo: 'pendente', // Bloqueio 1: sem produto vinculado!
      },
    ],
    totais: {
      valorProdutos: 572.0,
      valorFrete: 0,
      valorSeguro: 0,
      valorDesconto: 0,
      outrasDespesas: 0,
      valorTotal: 604.0, // Bloqueio 2: diferença de R$ 32,00!
    },
    cobranca: {
      formaPagamento: 'BOLETO',
      condicao: 'A_PRAZO',
      parcelas: [], // Bloqueio 3: condição financeira não identificada / sem parcelas!
    },
    categoriaFinanceiraSugerida: 'Mercadoria para Revenda & Estoque',
    statusConferencia: 'PENDENTE',
    inconsistencias: [
      {
        id: 'inc-item-sem-prod',
        tipo: 'erro',
        campo: 'itens[2].produtoCadastradoId',
        mensagem: 'Item "BISCOITO ARTESANAL AMANTEIGADO 200G" sem produto correspondente vinculado no cadastro.',
      },
      {
        id: 'inc-dif-total',
        tipo: 'erro',
        campo: 'totais.valorTotal',
        mensagem: 'Diferença de R$ 32,00 entre a soma dos itens (R$ 572,00) e o total da nota (R$ 604,00).',
      },
      {
        id: 'inc-cond-financ',
        tipo: 'erro',
        campo: 'cobranca.parcelas',
        mensagem: 'Condição financeira e vencimentos de parcelas não identificados no documento original.',
      },
      {
        id: 'inc-chave-ausente',
        tipo: 'aviso',
        campo: 'chaveAcesso',
        mensagem: 'Chave de acesso de 44 dígitos não identificada na imagem.',
      },
    ],
    metadadosCaptura: {
      origem: 'IMAGEM',
      arquivoNome: 'nota_1847.jpg',
      dataCaptura: '2026-10-13T09:32:00Z',
      confiancaIa: 94,
    },
    dataCriacao: '2026-10-13T09:32:00Z',
    dataAtualizacao: '2026-10-13T09:32:00Z',
  },
];

export const MOVIMENTOS_INICIAIS: MovimentoEstoque[] = [
  {
    id: 'mov-seed-1',
    data: '2026-10-10T14:40:00Z',
    produtoId: 'prod-1',
    produtoNome: 'Café Especial Grão Arábica 1kg',
    tipo: 'ENTRADA',
    quantidade: 10,
    saldoAnterior: 18,
    saldoResultante: 28,
    custoUnitario: 45.0,
    valorTotal: 450.0,
    documentoOrigemId: 'doc-seed-1',
    documentoNumero: '10482',
    motivo: 'Compra fornecedor - NF-e 10482',
    usuario: 'Mariana Silveira',
  },
  {
    id: 'mov-seed-2',
    data: '2026-10-10T14:40:00Z',
    produtoId: 'prod-2',
    produtoNome: 'Leite Integral UHT 1L (Caixa c/ 12)',
    tipo: 'ENTRADA',
    quantidade: 5,
    saldoAnterior: 9,
    saldoResultante: 14,
    custoUnitario: 58.8,
    valorTotal: 294.0,
    documentoOrigemId: 'doc-seed-1',
    documentoNumero: '10482',
    motivo: 'Compra fornecedor - NF-e 10482',
    usuario: 'Mariana Silveira',
  },
  {
    id: 'mov-seed-3',
    data: '2026-10-10T14:40:00Z',
    produtoId: 'prod-3',
    produtoNome: 'Copo Térmico Biodegradável 200ml (Pct 100un)',
    tipo: 'ENTRADA',
    quantidade: 4,
    saldoAnterior: 2,
    saldoResultante: 6,
    custoUnitario: 22.5,
    valorTotal: 90.0,
    documentoOrigemId: 'doc-seed-1',
    documentoNumero: '10482',
    motivo: 'Compra fornecedor - NF-e 10482',
    usuario: 'Mariana Silveira',
  },
];

export const TITULOS_INICIAIS: TituloFinanceiro[] = [
  {
    id: 'tit-seed-1',
    tipo: 'PAGAR',
    documentoOrigemId: 'doc-seed-1',
    documentoNumero: '10482',
    parcelaNumero: 1,
    totalParcelas: 2,
    pessoa: 'DISTRIBUIDORA DE ALIMENTOS PAULISTA LTDA',
    cnpjCpf: '12.345.678/0001-95',
    categoria: 'Matéria-Prima & Insumos para Produção',
    dataEmissao: '2026-10-10',
    dataVencimento: '2026-10-25',
    valor: 427.5,
    status: 'PREVISTO',
    formaPagamento: 'BOLETO',
    historico: 'Parcela 1/2 NF-e 10482',
  },
  {
    id: 'tit-seed-2',
    tipo: 'PAGAR',
    documentoOrigemId: 'doc-seed-1',
    documentoNumero: '10482',
    parcelaNumero: 2,
    totalParcelas: 2,
    pessoa: 'DISTRIBUIDORA DE ALIMENTOS PAULISTA LTDA',
    cnpjCpf: '12.345.678/0001-95',
    categoria: 'Matéria-Prima & Insumos para Produção',
    dataEmissao: '2026-10-10',
    dataVencimento: '2026-11-10',
    valor: 427.5,
    status: 'PREVISTO',
    formaPagamento: 'BOLETO',
    historico: 'Parcela 2/2 NF-e 10482',
  },
  {
    id: 'tit-seed-3',
    tipo: 'RECEBER',
    parcelaNumero: 1,
    totalParcelas: 1,
    pessoa: 'CONSUMIDOR FINAL / BALCÃO',
    cnpjCpf: '',
    categoria: 'Receita Operacional de Vendas',
    dataEmissao: '2026-10-11',
    dataVencimento: '2026-10-11',
    dataLiquidacao: '2026-10-11',
    valor: 3420.0,
    valorPago: 3420.0,
    status: 'RECEBIDO',
    formaPagamento: 'PIX',
    historico: 'Faturamento diário de balcão do final de semana',
  },
];

export const LOGS_INICIAIS: LogAuditoria[] = [
  {
    id: 'log-seed-1',
    timestamp: '2026-10-10T14:40:00Z',
    usuario: 'Mariana Silveira',
    perfil: 'ADMIN',
    acao: 'CONFIRMACAO_LANCAMENTO',
    entidade: 'DOCUMENTO',
    entidadeId: 'doc-seed-1',
    detalhes: 'Documento NF-e 10482 auditado e aprovado. 3 entradas de estoque e 2 parcelas financeiras criadas.',
    ipOrigem: '192.168.1.45',
  },
  {
    id: 'log-seed-2',
    timestamp: '2026-10-12T16:15:00Z',
    usuario: 'Mariana Silveira',
    perfil: 'ADMIN',
    acao: 'CAPTURA_OCR_GEMINI',
    entidade: 'DOCUMENTO',
    entidadeId: 'doc-seed-2',
    detalhes: 'Foto de DANFE processada via IA Gemini 3.8 Flash. Gerado registro pendente de conferência.',
    ipOrigem: '192.168.1.45',
  },
];

// Modelos pré-fabricados de demonstração prontos para 1-clique
export const EXEMPLOS_DEMO = {
  xmlSupermercado: `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe35261011223344000155550010000054321234567890" versao="4.00">
      <ide>
        <cUF>35</cUF>
        <cNF>12345678</cNF>
        <natOp>VENDA DE MERCADORIAS</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>5432</nNF>
        <dhEmi>2026-10-13T10:00:00-03:00</dhEmi>
        <tpNF>1</tpNF>
      </ide>
      <emit>
        <CNPJ>11.223.344/0001-55</CNPJ>
        <xNome>ATACADAO DE LATICINIOS E BEBIDAS SP LTDA</xNome>
        <xFant>Atacadão Bebidas</xFant>
        <IE>112233445566</IE>
        <enderEmit>
          <xLgr>Av das Nacoes Unidas</xLgr>
          <nro>8000</nro>
          <xBairro>Pinheiros</xBairro>
          <xMun>São Paulo</xMun>
          <UF>SP</UF>
        </enderEmit>
      </emit>
      <dest>
        <CNPJ>19.876.543/0001-20</CNPJ>
        <xNome>CAFÉ &amp; BISTRO BOA VISTA LTDA - ME</xNome>
        <enderDest>
          <xMun>São Paulo</xMun>
          <UF>SP</UF>
        </enderDest>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>LEI-INT</cProd>
          <cEAN>7891000200029</cEAN>
          <xProd>LEITE INTEGRAL UHT 1L TP CX C/ 12 UN</xProd>
          <NCM>04012010</NCM>
          <CFOP>5102</CFOP>
          <uCom>CX</uCom>
          <qCom>10.0000</qCom>
          <vUnCom>57.5000</vUnCom>
          <vProd>575.00</vProd>
          <vDesc>25.00</vDesc>
        </prod>
        <imposto>
          <ICMS><ICMS00><vICMS>66.00</vICMS></ICMS00></ICMS>
          <PIS><PISAliq><vPIS>9.07</vPIS></PISAliq></PIS>
          <COFINS><COFINSAliq><vCOFINS>41.80</vCOFINS></COFINSAliq></COFINS>
        </imposto>
      </det>
      <det nItem="2">
        <prod>
          <cProd>CHOC-50</cProd>
          <xProd>CHOCOLATE EM PO 50% CACAU PACOTE 1KG</xProd>
          <NCM>18069000</NCM>
          <CFOP>5102</CFOP>
          <uCom>KG</uCom>
          <qCom>6.0000</qCom>
          <vUnCom>32.0000</vUnCom>
          <vProd>192.00</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vProd>767.00</vProd>
          <vFrete>20.00</vFrete>
          <vSeg>0.00</vSeg>
          <vDesc>25.00</vDesc>
          <vOutro>0.00</vOutro>
          <vNF>762.00</vNF>
          <vICMS>66.00</vICMS>
          <vPIS>9.07</vPIS>
          <vCOFINS>41.80</vCOFINS>
        </ICMSTot>
      </total>
      <cobr>
        <dup>
          <nDup>001</nDup>
          <dVenc>2026-10-28</dVenc>
          <vDup>381.00</vDup>
        </dup>
        <dup>
          <nDup>002</nDup>
          <dVenc>2026-11-12</dVenc>
          <vDup>381.00</vDup>
        </dup>
      </cobr>
      <pag>
        <detPag>
          <tPag>15</tPag>
          <vPag>762.00</vPag>
        </detPag>
      </pag>
    </infNFe>
  </NFe>
</nfeProc>`,

  qrCodeNfceUrl:
    'https://www.nfce.fazenda.sp.gov.br/qrcode?p=35261055443322000177650010000098761234567890|2|1|1|D8A9F1E2C3',
};
