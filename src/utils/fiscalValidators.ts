import { DocumentoFiscal, Inconsistencia, Produto } from '../types';

/**
 * Validação do dígito verificador do CNPJ (módulo 11 oficial)
 */
export function validarCNPJ(cnpj: string): boolean {
  if (!cnpj) return false;
  const limpo = cnpj.replace(/\D/g, '');
  if (limpo.length !== 14) return false;

  // Rejeita sequências repetidas (ex: 00000000000000, 11111111111111)
  if (/^(\d)\1{13}$/.test(limpo)) return false;

  // Primeiro dígito verificador
  let tamanho = 12;
  let numeros = limpo.substring(0, tamanho);
  let digitos = limpo.substring(tamanho);
  let soma = 0;
  let pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }
  let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(0), 10)) return false;

  // Segundo dígito verificador
  tamanho = 13;
  numeros = limpo.substring(0, tamanho);
  soma = 0;
  pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }
  resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  return resultado === parseInt(digitos.charAt(1), 10);
}

/**
 * Validação do dígito verificador do CPF (módulo 11 oficial)
 */
export function validarCPF(cpf: string): boolean {
  if (!cpf) return false;
  const limpo = cpf.replace(/\D/g, '');
  if (limpo.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(limpo)) return false;

  let soma = 0;
  for (let i = 1; i <= 9; i++) {
    soma += parseInt(limpo.substring(i - 1, i), 10) * (11 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(limpo.substring(9, 10), 10)) return false;

  soma = 0;
  for (let i = 1; i <= 10; i++) {
    soma += parseInt(limpo.substring(i - 1, i), 10) * (12 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  return resto === parseInt(limpo.substring(10, 11), 10);
}

/**
 * Validação de CPF ou CNPJ de acordo com a quantidade de caracteres
 */
export function validarCpfCnpj(documento: string): { valido: boolean; tipo: 'CPF' | 'CNPJ' | 'INVALIDO' } {
  if (!documento) return { valido: false, tipo: 'INVALIDO' };
  const limpo = documento.replace(/\D/g, '');
  if (limpo.length === 11) {
    return { valido: validarCPF(limpo), tipo: 'CPF' };
  }
  if (limpo.length === 14) {
    return { valido: validarCNPJ(limpo), tipo: 'CNPJ' };
  }
  return { valido: false, tipo: 'INVALIDO' };
}

/**
 * Validação oficial da Chave de Acesso de NF-e/NFC-e (44 dígitos, módulo 11 ponderado)
 */
export function validarChaveAcesso(chave: string): {
  valida: boolean;
  motivo?: string;
  detalhes?: {
    uf: string;
    anoMes: string;
    cnpj: string;
    modelo: string;
    serie: string;
    numero: string;
    dvCalculado: number;
    dvInformado: number;
  };
} {
  if (!chave) return { valida: false, motivo: 'Chave de acesso não preenchida.' };
  const limpa = chave.replace(/\D/g, '');
  if (limpa.length !== 44) {
    return {
      valida: false,
      motivo: `Chave deve ter exatamente 44 dígitos numéricos (atual: ${limpa.length}).`,
    };
  }

  // Tabela básica de códigos UF do IBGE
  const ufsValidas = ['11', '12', '13', '14', '15', '16', '17', '21', '22', '23', '24', '25', '26', '27', '28', '29', '31', '32', '33', '35', '41', '42', '43', '50', '51', '52', '53'];
  const ufCode = limpa.substring(0, 2);
  if (!ufsValidas.includes(ufCode)) {
    return { valida: false, motivo: `Código de UF inválido (${ufCode}).` };
  }

  // Cálculo do Dígito Verificador (DV) da Chave de Acesso
  // Pesos de 2 a 9 da direita para a esquerda nos primeiros 43 dígitos
  const base43 = limpa.substring(0, 43);
  let soma = 0;
  let peso = 2;
  for (let i = base43.length - 1; i >= 0; i--) {
    soma += parseInt(base43.charAt(i), 10) * peso;
    peso++;
    if (peso > 9) peso = 2;
  }
  const resto = soma % 11;
  const dvCalculado = resto === 0 || resto === 1 ? 0 : 11 - resto;
  const dvInformado = parseInt(limpa.charAt(43), 10);

  const detalhes = {
    uf: ufCode,
    anoMes: limpa.substring(2, 6),
    cnpj: limpa.substring(6, 20),
    modelo: limpa.substring(20, 22),
    serie: limpa.substring(22, 25),
    numero: limpa.substring(25, 34),
    dvCalculado,
    dvInformado,
  };

  if (dvCalculado !== dvInformado) {
    return {
      valida: false,
      motivo: `Dígito verificador inválido. Esperado: ${dvCalculado}, informado: ${dvInformado}.`,
      detalhes,
    };
  }

  return { valida: true, detalhes };
}

/**
 * Formatação visual amigável de chaves de 44 dígitos (grupos de 4)
 */
export function formatarChaveAcesso(chave: string): string {
  const limpa = (chave || '').replace(/\D/g, '');
  return limpa.replace(/(\d{4})/g, '$1 ').trim();
}

/**
 * Formata CPF ou CNPJ
 */
export function formatarCpfCnpj(val: string): string {
  const limpo = (val || '').replace(/\D/g, '');
  if (limpo.length === 11) {
    return limpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  if (limpo.length === 14) {
    return limpo.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  return val || '';
}

/**
 * Formata moeda BRL (R$ 0,00)
 */
export function formatarMoeda(val: number | undefined | null): string {
  if (val === undefined || val === null || isNaN(val)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

/**
 * Validação integral de um documento fiscal na tela de conferência
 */
export function auditarDocumentoFiscal(
  doc: DocumentoFiscal,
  documentosExistentes: DocumentoFiscal[] = [],
  produtosCadastrados: Produto[] = [],
  toleranciaCentavos: number = 0.05
): Inconsistencia[] {
  const inconsistencias: Inconsistencia[] = [];

  // 1. Validação de CPF/CNPJ do Emitente
  if (!doc.emitente.cnpjCpf) {
    inconsistencias.push({
      id: 'emit_doc_vazio',
      tipo: 'aviso',
      campo: 'emitente.cnpjCpf',
      mensagem: 'CPF/CNPJ do emitente é obrigatório.',
    });
  } else {
    const valEmit = validarCpfCnpj(doc.emitente.cnpjCpf);
    if (!valEmit.valido) {
      inconsistencias.push({
        id: 'emit_doc_invalido',
        tipo: 'aviso',
        campo: 'emitente.cnpjCpf',
        mensagem: `Dígito verificador do ${valEmit.tipo === 'INVALIDO' ? 'documento' : valEmit.tipo} do emitente está incorreto.`,
      });
    }
  }

  // 2. Validação da Chave de Acesso (se presente ou exigida para NFe/NFCe)
  if (doc.chaveAcesso) {
    const checkChave = validarChaveAcesso(doc.chaveAcesso);
    if (!checkChave.valida) {
      inconsistencias.push({
        id: 'chave_invalida',
        tipo: 'aviso',
        campo: 'chaveAcesso',
        mensagem: checkChave.motivo || 'Chave de acesso inválida.',
      });
    }
  } else if (doc.tipo === 'NFE' || doc.tipo === 'NFCE') {
    inconsistencias.push({
      id: 'chave_ausente',
      tipo: 'aviso',
      campo: 'chaveAcesso',
      mensagem: 'Chave de acesso de 44 dígitos não identificada no documento.',
    });
  }

  // 3. Verificação de Duplicidade no Sistema
  const chaveLimpa = (doc.chaveAcesso || '').replace(/\D/g, '');
  const duplicado = documentosExistentes.find(
    (d) =>
      d.id !== doc.id &&
      ((chaveLimpa && (d.chaveAcesso || '').replace(/\D/g, '') === chaveLimpa) ||
        (d.numero === doc.numero &&
          d.serie === doc.serie &&
          d.emitente.cnpjCpf.replace(/\D/g, '') === doc.emitente.cnpjCpf.replace(/\D/g, '')))
  );

  if (duplicado) {
    inconsistencias.push({
      id: 'doc_duplicado',
      tipo: 'erro',
      campo: 'numero',
      mensagem: `Possível documento duplicado: já existe documento nº ${duplicado.numero} (série ${duplicado.serie}) lançado em ${duplicado.dataCriacao.slice(0, 10)}.`,
    });
  }

  // 4. Verificação Matemática e Aritmética (Soma dos itens vs Total da Nota)
  const somaItens = doc.itens.reduce((acc, item) => acc + (item.valorTotal || 0), 0);
  const totalEsperado =
    somaItens +
    (doc.totais.valorFrete || 0) +
    (doc.totais.valorSeguro || 0) +
    (doc.totais.outrasDespesas || 0) -
    (doc.totais.valorDesconto || 0);

  const diferenca = Math.abs((doc.totais.valorTotal || 0) - totalEsperado);
  if (diferenca > toleranciaCentavos) {
    inconsistencias.push({
      id: 'divergencia_totais',
      tipo: 'aviso',
      campo: 'totais.valorTotal',
      mensagem: `Divergência matemática: soma dos itens (${formatarMoeda(somaItens)}) + frete/outros - descontos resulta em ${formatarMoeda(totalEsperado)}, mas o total da nota está ${formatarMoeda(doc.totais.valorTotal)} (diferença de ${formatarMoeda(diferenca)}).`,
    });
  }

  // 5. Itens sem vínculo de estoque
  const itensPendentes = doc.itens.filter(
    (item) => item.statusVinculo === 'pendente' || (!item.produtoCadastradoId && item.statusVinculo !== 'novo_produto' && item.statusVinculo !== 'ignorado')
  );

  if (itensPendentes.length > 0) {
    inconsistencias.push({
      id: 'itens_nao_vinculados',
      tipo: 'aviso',
      campo: 'itens',
      mensagem: `${itensPendentes.length} item(ns) ainda sem vínculo definido com o catálogo de produtos.`,
    });
  }

  // 6. Verificação de Condição de Pagamento e Parcelas
  if (doc.cobranca.condicao === 'A_PRAZO') {
    if (!doc.cobranca.parcelas || doc.cobranca.parcelas.length === 0) {
      inconsistencias.push({
        id: 'parcelas_ausentes',
        tipo: 'aviso',
        campo: 'cobranca.parcelas',
        mensagem: 'Nota marcada a prazo, porém nenhuma parcela com vencimento foi definida.',
      });
    } else {
      const somaParcelas = doc.cobranca.parcelas.reduce((acc, p) => acc + (p.valor || 0), 0);
      const difParcelas = Math.abs(somaParcelas - doc.totais.valorTotal);
      if (difParcelas > toleranciaCentavos) {
        inconsistencias.push({
          id: 'soma_parcelas_invalida',
          tipo: 'aviso',
          campo: 'cobranca.parcelas',
          mensagem: `A soma das parcelas (${formatarMoeda(somaParcelas)}) difere do total do documento (${formatarMoeda(doc.totais.valorTotal)}).`,
        });
      }
    }
  }

  return inconsistencias;
}
