import type { DocumentoFiscal } from '../types';

// Regras únicas para saber se dois registros são a MESMA nota fiscal.
// Usadas na captura, na confirmação (estoque) e na limpeza automática.

const digitos = (v?: string) => (v || '').replace(/\D/g, '');
const semZeros = (v?: string) => digitos(v).replace(/^0+/, '') || (v || '').trim();

/** Quantos dígitos diferem entre duas chaves de 44 posições (leitura da IA pode errar 1 ou 2). */
function diferencaChave(a: string, b: string): number {
  if (a.length !== 44 || b.length !== 44) return 99;
  let n = 0;
  for (let i = 0; i < 44; i++) if (a[i] !== b[i]) n++;
  return n;
}

export function mesmoDocumento(a: Partial<DocumentoFiscal>, b: Partial<DocumentoFiscal>): boolean {
  const chaveA = digitos(a.chaveAcesso);
  const chaveB = digitos(b.chaveAcesso);

  // 1. Chave de acesso idêntica: é a mesma nota, ponto.
  if (chaveA.length === 44 && chaveA === chaveB) return true;

  // 2. Mesmo número + mesma série + pelo menos uma evidência extra
  //    (cobre foto ruim em que a IA não leu o CNPJ ou errou um dígito da chave).
  if (!a.numero || !b.numero) return false;
  if (a.tipo && b.tipo && a.tipo !== b.tipo) return false;
  if (semZeros(a.numero) !== semZeros(b.numero)) return false;
  if (semZeros(a.serie || '1') !== semZeros(b.serie || '1')) return false;

  const cnpjA = digitos(a.emitente?.cnpjCpf);
  const cnpjB = digitos(b.emitente?.cnpjCpf);
  if (cnpjA && cnpjB) return cnpjA === cnpjB; // ambos legíveis: decide pelo emitente

  const totalA = Number(a.totais?.valorTotal) || 0;
  const totalB = Number(b.totais?.valorTotal) || 0;
  if (totalA > 0 && Math.abs(totalA - totalB) < 0.01) return true;
  if (diferencaChave(chaveA, chaveB) <= 3) return true;
  if (a.dataEmissao && a.dataEmissao === b.dataEmissao) return true;
  return false;
}

/** Pontua o quanto um registro está completo, para escolher qual manter. */
function pontuar(d: DocumentoFiscal): number {
  let p = 0;
  if (d.statusConferencia === 'CONFIRMADO') p += 1000;
  if (digitos(d.chaveAcesso).length === 44) p += 50;
  if (digitos(d.emitente?.cnpjCpf)) p += 40;
  if (d.emitente?.razaoSocial) p += 10;
  if ((d as any).driveSincronizado) p += 20;
  if (Number(d.totais?.valorTotal) > 0) p += 10;
  p += Math.min((d.itens || []).length, 30);
  return p;
}

/** Completa campos vazios do registro mantido com dados do descartado. */
export function completarDocumento(manter: DocumentoFiscal, outro: Partial<DocumentoFiscal>): DocumentoFiscal {
  const r: any = { ...manter };
  if (digitos(r.chaveAcesso).length !== 44 && digitos(outro.chaveAcesso).length === 44) r.chaveAcesso = outro.chaveAcesso;
  if (!r.dataEmissao && outro.dataEmissao) r.dataEmissao = outro.dataEmissao;
  if (outro.emitente) {
    const e = { ...(r.emitente || {}) };
    for (const [k, v] of Object.entries(outro.emitente)) if (v && !e[k]) e[k] = v;
    r.emitente = e;
  }
  if ((!r.itens || r.itens.length === 0) && outro.itens?.length && r.statusConferencia !== 'CONFIRMADO') r.itens = outro.itens;
  if (!(Number(r.totais?.valorTotal) > 0) && Number(outro.totais?.valorTotal) > 0) r.totais = outro.totais;
  if (!(r as any).driveSincronizado && (outro as any).driveSincronizado) {
    r.driveSincronizado = true;
    r.driveFileId = (outro as any).driveFileId;
    r.driveFileUrl = (outro as any).driveFileUrl;
    r.driveSincronizadoEm = (outro as any).driveSincronizadoEm;
  }
  return r;
}

/**
 * Agrupa registros repetidos. Devolve a lista limpa e os registros descartados
 * (para estornar estoque/financeiro de quem tinha sido confirmado em dobro).
 */
export function deduplicarDocumentos(docs: DocumentoFiscal[]): { lista: DocumentoFiscal[]; descartados: DocumentoFiscal[] } {
  const grupos: DocumentoFiscal[][] = [];
  for (const d of docs) {
    const g = grupos.find((gr) => gr.some((x) => mesmoDocumento(x, d)));
    if (g) g.push(d);
    else grupos.push([d]);
  }
  const lista: DocumentoFiscal[] = [];
  const descartados: DocumentoFiscal[] = [];
  for (const g of grupos) {
    if (g.length === 1) { lista.push(g[0]); continue; }
    const ordenado = [...g].sort((a, b) => pontuar(b) - pontuar(a));
    let manter = ordenado[0];
    for (const o of ordenado.slice(1)) {
      manter = completarDocumento(manter, o);
      descartados.push(o);
    }
    lista.push(manter);
  }
  // Mantém a ordem original
  const ordem = new Map(docs.map((d, i) => [d.id, i]));
  lista.sort((a, b) => (ordem.get(a.id) ?? 0) - (ordem.get(b.id) ?? 0));
  return { lista, descartados };
}
