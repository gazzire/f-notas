import { DocumentoFiscal } from '../types';

export interface ErroDiag {
  nivel: 'erro' | 'aviso';
  mensagem: string;
  itemIndex?: number;
}

export interface Diagnostico {
  /** Motivo de o documento ainda não estar no estoque (null = já lançado). */
  motivoEstoque: string | null;
  erros: ErroDiag[];
  /** Valor que será usado como total caso o impresso esteja ilegível. */
  totalEfetivo: number;
}

const R = (n: number) => 'R$ ' + (Number(n) || 0).toFixed(2).replace('.', ',');
const num = (x: any) => (typeof x === 'number' && isFinite(x) ? x : Number(String(x ?? '').replace(',', '.')) || 0);
const TOL = 0.05;

export function diagnosticarDocumento(doc: DocumentoFiscal, duplicadoDe?: DocumentoFiscal): Diagnostico {
  const d: any = doc;
  const erros: ErroDiag[] = [];
  const itens = doc.itens || [];

  // Itens: ilegíveis e conta qtd × unitário
  let somaItens = 0;
  itens.forEach((it: any, i) => {
    const q = num(it.quantidade), u = num(it.valorUnitario), t = num(it.valorTotal), desc = num(it.desconto);
    const nome = it.descricaoPadronizada || it.descricao || `Item ${i + 1}`;
    if (!q || (!u && !t)) {
      erros.push({ nivel: 'aviso', itemIndex: i, mensagem: `${nome}: quantidade ou preço ilegível` });
    } else if (u && t && Math.abs(q * u - desc - t) > TOL) {
      erros.push({ nivel: 'aviso', itemIndex: i, mensagem: `${nome}: ${q} × ${R(u)} = ${R(q * u - desc)}, mas a nota mostra ${R(t)} · diferença ${R(Math.abs(q * u - desc - t))}` });
    } else if (it.conferir) {
      erros.push({ nivel: 'aviso', itemIndex: i, mensagem: `${nome}: leitura incerta, confira na imagem` });
    }
    somaItens += t || q * u - desc;
  });

  // Total da nota
  const tot = doc.totais || ({} as any);
  const totalImpresso = num(tot.valorTotal);
  const esperado = somaItens - num(tot.valorDesconto) + num(tot.valorFrete) + num(tot.outrasDespesas) + num((tot as any).valorSeguro);
  let totalEfetivo = totalImpresso;
  if (!totalImpresso) {
    totalEfetivo = esperado;
    erros.push({ nivel: 'aviso', mensagem: `Valor total ilegível · será usada a soma dos itens ${R(esperado)}` });
  } else if (itens.length && Math.abs(esperado - totalImpresso) > TOL) {
    erros.push({ nivel: 'aviso', mensagem: `Total impresso ${R(totalImpresso)} · soma dos itens ${R(esperado)} · diferença ${R(Math.abs(esperado - totalImpresso))}` });
  }

  // Parcelas
  const parcelas = doc.cobranca?.parcelas || [];
  const somaParc = parcelas.reduce((a, p) => a + num(p.valor), 0);
  if (parcelas.length && somaParc > 0 && Math.abs(somaParc - totalEfetivo) > TOL) {
    const dif = totalEfetivo - somaParc;
    erros.push({ nivel: 'aviso', mensagem: `Parcelas somam ${R(somaParc)} · total ${R(totalEfetivo)} · ${dif > 0 ? 'faltam' : 'sobram'} ${R(Math.abs(dif))}` });
  }

  // Data de emissão
  const dt = new Date(String(doc.dataEmissao || '').slice(0, 10) + 'T12:00:00');
  if (isNaN(dt.getTime())) {
    erros.push({ nivel: 'aviso', mensagem: 'Data de emissão ilegível' });
  } else {
    const dias = (Date.now() - dt.getTime()) / 86400000;
    if (dias > 180 || dias < -1) erros.push({ nivel: 'aviso', mensagem: `Data de emissão suspeita (${dt.toLocaleDateString('pt-BR')})` });
  }

  if (duplicadoDe) erros.unshift({ nivel: 'erro', mensagem: `Nota duplicada: já registrada em ${new Date(duplicadoDe.dataCriacao).toLocaleDateString('pt-BR')}` });

  // Motivo de não estar no estoque
  let motivoEstoque: string | null = null;
  const st = doc.statusConferencia;
  if (d.movimentaEstoque === false) motivoEstoque = 'Conta ou serviço: não movimenta estoque';
  else if (duplicadoDe) motivoEstoque = 'Nota duplicada: não será lançada de novo';
  else if (st === 'PENDENTE') motivoEstoque = 'Aguardando conferência';
  else if (st === 'REJEITADO') motivoEstoque = 'Documento rejeitado';
  else if (st === 'CANCELADO') motivoEstoque = 'Documento estornado';

  return { motivoEstoque, erros, totalEfetivo };
}

/** Texto curto de erros de um item (ou do documento quando itemIndex indefinido) para planilha. */
export function textoErrosItem(diag: Diagnostico, itemIndex: number): string {
  const doItem = diag.erros.filter((e) => e.itemIndex === itemIndex).map((e) => e.mensagem);
  const doDoc = diag.erros.filter((e) => e.itemIndex === undefined).map((e) => e.mensagem);
  return [...doItem, ...doDoc].join(' | ') || 'OK';
}

/** Traduz erros técnicos do Google para mensagem com ação. */
export function explicarErroGoogle(err: any): string {
  const m = String(err?.message || err || '');
  if (/401|UNAUTHENTICATED|invalid_token|Invalid Credentials/i.test(m)) return 'A conexão com o Google expirou. Toque em Conectar e tente de novo.';
  if (/403|PERMISSION_DENIED|insufficient/i.test(m)) return 'O Google negou permissão. Saia e entre de novo autorizando o Drive.';
  if (/404|NOT_FOUND|Requested entity was not found/i.test(m)) return 'Planilha ou pasta não encontrada no Drive. Ela será recriada na próxima tentativa.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sem internet no momento. Os dados ficaram salvos no aparelho; tente sincronizar depois.';
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(m)) return 'Limite do Google atingido. Aguarde um minuto e tente de novo.';
  return m.slice(0, 200) || 'Falha desconhecida ao gravar no Drive.';
}

/** Outra nota já CONFIRMADA com a mesma chave ou número+série+CNPJ. */
export function duplicadoConfirmado(doc: DocumentoFiscal, docs: DocumentoFiscal[]): DocumentoFiscal | undefined {
  const so = (v?: string) => (v || '').replace(/\D/g, '');
  const chave = so(doc.chaveAcesso), cnpj = so(doc.emitente?.cnpjCpf);
  return docs.find((x) => x.id !== doc.id && x.statusConferencia === 'CONFIRMADO' && (
    (chave.length === 44 && so(x.chaveAcesso) === chave) ||
    (!!doc.numero && x.numero === doc.numero && (x.serie || '1') === (doc.serie || '1') && cnpj !== '' && so(x.emitente?.cnpjCpf) === cnpj)
  ));
}
