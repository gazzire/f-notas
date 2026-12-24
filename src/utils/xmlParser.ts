import { DocumentoFiscal, FormaPagamento, ItemFiscal, TipoDocumento, TipoOperacao } from '../types';

/**
 * Utilitário seguro para extração de texto de nós XML
 */
function getTagText(parent: Element | null, tagName: string): string {
  if (!parent) return '';
  const el = parent.getElementsByTagName(tagName)[0];
  return el ? el.textContent?.trim() || '' : '';
}

function getTagFloat(parent: Element | null, tagName: string, defaultVal = 0): number {
  const text = getTagText(parent, tagName);
  if (!text) return defaultVal;
  const num = parseFloat(text);
  return isNaN(num) ? defaultVal : num;
}

/**
 * Parser de XML de NF-e (Modelo 55) e NFC-e (Modelo 65)
 * Processado via DOMParser do navegador com proteção contra entidades externas (XXE)
 */
export function parseXmlFiscal(xmlString: string, nomeArquivoOriginal = 'documento.xml'): {
  sucesso: boolean;
  documento?: Partial<DocumentoFiscal>;
  erro?: string;
} {
  try {
    if (!xmlString || typeof xmlString !== 'string') {
      return { sucesso: false, erro: 'Conteúdo XML vazio ou inválido.' };
    }

    // Proteção básica contra tentativas de injeção de DTD/entidades externas (XXE)
    if (xmlString.includes('<!DOCTYPE') || xmlString.includes('<!ENTITY')) {
      return {
        sucesso: false,
        erro: 'XML rejeitado por motivos de segurança: declarações DOCTYPE/ENTITY externas não são permitidas.',
      };
    }

    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, 'application/xml');

    // Checagem de erro de sintaxe do DOMParser
    const parserError = xmlDoc.getElementsByTagName('parsererror')[0];
    if (parserError) {
      return {
        sucesso: false,
        erro: `Erro na estrutura do XML: ${parserError.textContent?.slice(0, 150)}`,
      };
    }

    // Localizar nó infNFe ou infNFSe
    const infNFe = xmlDoc.getElementsByTagName('infNFe')[0];
    if (!infNFe) {
      // Tentativa para NFS-e
      const infRps = xmlDoc.getElementsByTagName('InfRps')[0] || xmlDoc.getElementsByTagName('InfNfse')[0];
      if (infRps) {
        return parseXmlNfse(xmlDoc, infRps, xmlString, nomeArquivoOriginal);
      }
      return {
        sucesso: false,
        erro: 'O arquivo não contém uma estrutura reconhecível de NF-e, NFC-e ou NFS-e (<infNFe> não encontrado).',
      };
    }

    // 1. Identificação da Chave de Acesso
    let chaveAcesso = infNFe.getAttribute('Id') || '';
    if (chaveAcesso.startsWith('NFe')) {
      chaveAcesso = chaveAcesso.replace(/^NFe/, '');
    }
    if (!chaveAcesso) {
      chaveAcesso = getTagText(xmlDoc.documentElement, 'chNFe');
    }

    // 2. Dados de Identificação (<ide>)
    const ide = infNFe.getElementsByTagName('ide')[0];
    const mod = getTagText(ide, 'mod');
    const tipo: TipoDocumento = mod === '65' ? 'NFCE' : 'NFE';
    const numero = getTagText(ide, 'nNF') || '0';
    const serie = getTagText(ide, 'serie') || '1';
    const dhEmi = getTagText(ide, 'dhEmi') || getTagText(ide, 'dEmi');
    const dataEmissao = dhEmi ? dhEmi.substring(0, 10) : new Date().toISOString().substring(0, 10);
    const tpNF = getTagText(ide, 'tpNF'); // 0=Entrada, 1=Saída
    const operacao: TipoOperacao = tpNF === '0' ? 'COMPRA' : 'COMPRA'; // Pelo ponto de vista do comprador, a maioria é compra; ajustável

    // 3. Emitente (<emit>)
    const emit = infNFe.getElementsByTagName('emit')[0];
    const emitCnpj = getTagText(emit, 'CNPJ') || getTagText(emit, 'CPF');
    const emitRazao = getTagText(emit, 'xNome');
    const emitFantasia = getTagText(emit, 'xFant');
    const emitIE = getTagText(emit, 'IE');
    const enderEmit = emit ? emit.getElementsByTagName('enderEmit')[0] : null;
    const emitMun = getTagText(enderEmit, 'xMun');
    const emitUF = getTagText(enderEmit, 'UF');
    const emitLogr = `${getTagText(enderEmit, 'xLgr')}, ${getTagText(enderEmit, 'nro')} ${getTagText(enderEmit, 'xBairro')}`.trim();

    // 4. Destinatário (<dest>)
    const dest = infNFe.getElementsByTagName('dest')[0];
    const destCnpj = getTagText(dest, 'CNPJ') || getTagText(dest, 'CPF');
    const destRazao = getTagText(dest, 'xNome');
    const enderDest = dest ? dest.getElementsByTagName('enderDest')[0] : null;
    const destMun = getTagText(enderDest, 'xMun');
    const destUF = getTagText(enderDest, 'UF');

    // 5. Itens e Produtos (<det>)
    const detList = infNFe.getElementsByTagName('det');
    const itens: ItemFiscal[] = [];

    for (let i = 0; i < detList.length; i++) {
      const det = detList[i];
      const prod = det.getElementsByTagName('prod')[0];
      const imposto = det.getElementsByTagName('imposto')[0];

      const cProd = getTagText(prod, 'cProd') || `ITEM-${i + 1}`;
      const xProd = getTagText(prod, 'xProd') || 'Produto sem descrição';
      const ncm = getTagText(prod, 'NCM');
      const cfop = getTagText(prod, 'CFOP');
      const uCom = getTagText(prod, 'uCom') || 'UN';
      const qCom = getTagFloat(prod, 'qCom', 1);
      const vUnCom = getTagFloat(prod, 'vUnCom', 0);
      const vProd = getTagFloat(prod, 'vProd', qCom * vUnCom);
      const vDesc = getTagFloat(prod, 'vDesc', 0);

      // Impostos do item
      let vICMS = 0;
      let vPIS = 0;
      let vCOFINS = 0;
      let vIPI = 0;

      if (imposto) {
        vICMS = getTagFloat(imposto, 'vICMS', 0);
        vPIS = getTagFloat(imposto, 'vPIS', 0);
        vCOFINS = getTagFloat(imposto, 'vCOFINS', 0);
        vIPI = getTagFloat(imposto, 'vIPI', 0);
      }

      itens.push({
        id: `item-${Date.now()}-${i}`,
        codigo: cProd,
        descricao: xProd,
        ncm,
        cfop,
        unidade: uCom,
        quantidade: qCom,
        valorUnitario: vUnCom,
        valorTotal: vProd,
        desconto: vDesc,
        impostos: {
          icms: vICMS,
          pis: vPIS,
          cofins: vCOFINS,
          ipi: vIPI,
        },
        controlarEstoque: true,
        statusVinculo: 'pendente',
      });
    }

    // 6. Totais (<total> -> <ICMSTot>)
    const totalNode = infNFe.getElementsByTagName('total')[0];
    const icmsTot = totalNode ? totalNode.getElementsByTagName('ICMSTot')[0] : null;

    const vProdTot = getTagFloat(icmsTot, 'vProd', 0);
    const vFrete = getTagFloat(icmsTot, 'vFrete', 0);
    const vSeg = getTagFloat(icmsTot, 'vSeg', 0);
    const vDescTot = getTagFloat(icmsTot, 'vDesc', 0);
    const vOutro = getTagFloat(icmsTot, 'vOutro', 0);
    const vNF = getTagFloat(icmsTot, 'vNF', vProdTot - vDescTot + vFrete);

    const totais = {
      valorProdutos: vProdTot,
      valorFrete: vFrete,
      valorSeguro: vSeg,
      valorDesconto: vDescTot,
      outrasDespesas: vOutro,
      valorTotal: vNF,
      impostosTotais: {
        icms: getTagFloat(icmsTot, 'vICMS', 0),
        pis: getTagFloat(icmsTot, 'vPIS', 0),
        cofins: getTagFloat(icmsTot, 'vCOFINS', 0),
      },
    };

    // 7. Cobrança e Parcelas (<cobr>)
    const cobr = infNFe.getElementsByTagName('cobr')[0];
    const dupList = cobr ? cobr.getElementsByTagName('dup') : [];
    const parcelas = [];

    if (dupList.length > 0) {
      for (let i = 0; i < dupList.length; i++) {
        const dup = dupList[i];
        const nDup = parseInt(getTagText(dup, 'nDup') || `${i + 1}`, 10) || (i + 1);
        const dVenc = getTagText(dup, 'dVenc') || dataEmissao;
        const vDup = getTagFloat(dup, 'vDup', vNF / dupList.length);
        parcelas.push({
          numero: nDup,
          vencimento: dVenc,
          valor: vDup,
        });
      }
    }

    // 8. Forma de Pagamento (<pag> / <detPag>)
    const pag = infNFe.getElementsByTagName('pag')[0];
    const tPag = pag ? getTagText(pag, 'tPag') : '';
    let formaPagamento: FormaPagamento = 'BOLETO';
    switch (tPag) {
      case '01':
        formaPagamento = 'DINHEIRO';
        break;
      case '03':
        formaPagamento = 'CARTAO_CREDITO';
        break;
      case '04':
        formaPagamento = 'CARTAO_DEBITO';
        break;
      case '15':
        formaPagamento = 'BOLETO';
        break;
      case '17':
      case '20':
        formaPagamento = 'PIX';
        break;
      default:
        formaPagamento = parcelas.length > 0 ? 'BOLETO' : 'PIX';
    }

    const cobranca = {
      formaPagamento,
      condicao: (parcelas.length > 0 ? 'A_PRAZO' : 'A_VISTA') as 'A_VISTA' | 'A_PRAZO',
      parcelas: parcelas.length > 0 ? parcelas : [
        {
          numero: 1,
          vencimento: dataEmissao,
          valor: vNF,
        },
      ],
    };

    // Documento parcial para compor o registro
    const documento: Partial<DocumentoFiscal> = {
      tipo,
      operacao,
      numero,
      serie,
      chaveAcesso: chaveAcesso || undefined,
      dataEmissao,
      emitente: {
        cnpjCpf: emitCnpj,
        razaoSocial: emitRazao,
        nomeFantasia: emitFantasia,
        inscricaoEstadual: emitIE,
        municipio: emitMun,
        uf: emitUF,
        endereco: emitLogr,
      },
      destinatario: {
        cnpjCpf: destCnpj,
        razaoSocial: destRazao,
        municipio: destMun,
        uf: destUF,
      },
      itens,
      totais,
      cobranca,
      categoriaFinanceiraSugerida: inferirCategoriaFinanceira(itens, emitRazao),
      statusConferencia: 'PENDENTE',
      inconsistencias: [],
      metadadosCaptura: {
        origem: 'XML',
        arquivoNome: nomeArquivoOriginal,
        dataCaptura: new Date().toISOString(),
        conteudoXmlRaw: xmlString,
      },
    };

    return { sucesso: true, documento };
  } catch (error: any) {
    return {
      sucesso: false,
      erro: `Falha ao interpretar arquivo XML fiscal: ${error?.message || 'Formato desconhecido'}`,
    };
  }
}

function parseXmlNfse(xmlDoc: Document, infRps: Element, rawXml: string, nomeArquivo: string) {
  const numero = getTagText(infRps, 'Numero') || getTagText(infRps, 'NumeroRps') || '1';
  const serie = getTagText(infRps, 'Serie') || '1';
  const dataEmissao = (getTagText(infRps, 'DataEmissao') || new Date().toISOString()).slice(0, 10);

  const prestador = xmlDoc.getElementsByTagName('Prestador')[0] || xmlDoc.getElementsByTagName('PrestadorServico')[0];
  const tomador = xmlDoc.getElementsByTagName('Tomador')[0] || xmlDoc.getElementsByTagName('TomadorServico')[0];

  const emitCnpj = getTagText(prestador, 'Cnpj') || getTagText(prestador, 'Cpf');
  const emitRazao = getTagText(prestador, 'RazaoSocial') || 'Prestador de Serviços';

  const destCnpj = getTagText(tomador, 'Cnpj') || getTagText(tomador, 'Cpf');
  const destRazao = getTagText(tomador, 'RazaoSocial') || 'Tomador';

  const vServicos = getTagFloat(infRps, 'ValorServicos', 0);
  const discriminacao = getTagText(infRps, 'Discriminacao') || 'Serviços prestados';

  const item: ItemFiscal = {
    id: `item-${Date.now()}-0`,
    codigo: 'SRV-001',
    descricao: discriminacao,
    unidade: 'UN',
    quantidade: 1,
    valorUnitario: vServicos,
    valorTotal: vServicos,
    controlarEstoque: false, // Serviços geralmente não controlam estoque
    statusVinculo: 'ignorado',
  };

  const documento: Partial<DocumentoFiscal> = {
    tipo: 'NFSE',
    operacao: 'COMPRA',
    numero,
    serie,
    dataEmissao,
    emitente: {
      cnpjCpf: emitCnpj,
      razaoSocial: emitRazao,
    },
    destinatario: {
      cnpjCpf: destCnpj,
      razaoSocial: destRazao,
    },
    itens: [item],
    totais: {
      valorProdutos: vServicos,
      valorFrete: 0,
      valorSeguro: 0,
      valorDesconto: 0,
      outrasDespesas: 0,
      valorTotal: vServicos,
    },
    cobranca: {
      formaPagamento: 'BOLETO',
      condicao: 'A_VISTA',
      parcelas: [{ numero: 1, vencimento: dataEmissao, valor: vServicos }],
    },
    categoriaFinanceiraSugerida: 'Serviços de Terceiros e Manutenção',
    statusConferencia: 'PENDENTE',
    inconsistencias: [],
    metadadosCaptura: {
      origem: 'XML',
      arquivoNome: nomeArquivo,
      dataCaptura: new Date().toISOString(),
      conteudoXmlRaw: rawXml,
    },
  };

  return { sucesso: true, documento };
}

function inferirCategoriaFinanceira(itens: ItemFiscal[], emitRazao: string): string {
  const texto = `${emitRazao} ${itens.map((i) => i.descricao).join(' ')}`.toLowerCase();
  if (texto.includes('cafe') || texto.includes('alimento') || texto.includes('leite') || texto.includes('farinha') || texto.includes('carne')) {
    return 'Matéria-Prima & Insumos para Produção';
  }
  if (texto.includes('embalag') || texto.includes('copo') || texto.includes('sacola') || texto.includes('caixa')) {
    return 'Embalagens & Descartáveis';
  }
  if (texto.includes('limpeza') || texto.includes('deterg') || texto.includes('papel toalha')) {
    return 'Material de Uso, Consumo & Limpeza';
  }
  if (texto.includes('energia') || texto.includes('luz') || texto.includes('eletricidade')) {
    return 'Utilidades (Energia Elétrica)';
  }
  if (texto.includes('servico') || texto.includes('manutencao') || texto.includes('reparo')) {
    return 'Serviços Prestados por Terceiros';
  }
  return 'Mercadoria para Revenda & Estoque';
}
