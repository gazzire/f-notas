// Contas do estoque. Só funções puras, para poderem ser testadas.
export interface Produto { id: string; nome: string; unidade: string; minimo: number; }
export interface Apelido { id: string; produto_id: string; fornecedor: string; texto: string; fator: number; }
export interface Movimento {
  id: string; produto_id: string; tipo: 'compra' | 'contagem' | 'perda';
  quantidade: number; preco?: number | null; fornecedor?: string | null; nota_id?: string | null; quando: string;
}
export interface ItemLista { id: string; produto_id?: string | null; texto?: string | null; quantidade?: number | null; marcado: boolean; removido: boolean; }
export type Sinal = 'vermelho' | 'amarelo' | 'verde';

const DIA = 86_400_000;
const arredondar = (v: number) => Math.round(v * 1000) / 1000;
export const chaveTexto = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

const doProduto = (movs: Movimento[], id: string) => movs.filter((m) => m.produto_id === id).sort((a, b) => Date.parse(a.quando) - Date.parse(b.quando));

/** Última contagem + compras depois dela − perdas depois dela. */
export function saldo(movs: Movimento[], id: string) {
  let s = 0;
  for (const m of doProduto(movs, id)) s = m.tipo === 'contagem' ? m.quantidade : m.tipo === 'compra' ? s + m.quantidade : s - m.quantidade;
  return arredondar(Math.max(0, s));
}

/** Média por semana das últimas 4 contagens fechadas; null enquanto não houver duas contagens. */
export function gastoSemanal(movs: Movimento[], id: string): number | null {
  const semanas: number[] = [];
  let anterior: Movimento | undefined;
  let entrou = 0;
  for (const m of doProduto(movs, id)) {
    if (m.tipo === 'compra') entrou += m.quantidade;
    else if (m.tipo === 'perda') entrou -= m.quantidade;
    else {
      const dias = anterior ? (Date.parse(m.quando) - Date.parse(anterior.quando)) / DIA : 0;
      // Recontagem no mesmo dia corrige a anterior, não vira semana.
      if (anterior && dias >= 1) semanas.push((Math.max(0, anterior.quantidade + entrou - m.quantidade) / dias) * 7);
      anterior = m;
      entrou = 0;
    }
  }
  const ultimas = semanas.slice(-4);
  return ultimas.length ? arredondar(ultimas.reduce((a, b) => a + b, 0) / ultimas.length) : null;
}

/** Quantidade a comprar, fechando em embalagens inteiras. */
export function sugestao(p: Produto, movs: Movimento[], embalagem = 1) {
  const falta = arredondar((gastoSemanal(movs, p.id) ?? 0) + p.minimo - saldo(movs, p.id));
  if (falta <= 0) return 0;
  return arredondar(Math.ceil(falta / embalagem - 1e-9) * embalagem);
}

export function diasAteCompra(diaCompra: number, hoje = new Date()) {
  return (diaCompra - hoje.getDay() + 7) % 7 || 7;
}

export function sinal(p: Produto, movs: Movimento[], dias: number): Sinal {
  if (sugestao(p, movs) === 0) return 'verde';
  const s = saldo(movs, p.id);
  const g = gastoSemanal(movs, p.id);
  return s <= 0 || (g !== null && s < (g * dias) / 7) ? 'vermelho' : 'amarelo';
}

export function ultimaCompra(movs: Movimento[], id: string) {
  return doProduto(movs, id).filter((m) => m.tipo === 'compra').at(-1);
}

/** Alta do preço por unidade na última compra, em %, se for de 5% ou mais. */
export function alta(movs: Movimento[], id: string): number | null {
  const [antes, agora] = doProduto(movs, id).filter((m) => m.tipo === 'compra' && m.preco).slice(-2);
  if (!agora?.preco || !antes?.preco) return null;
  const pct = Math.round((agora.preco / antes.preco - 1) * 1000) / 10;
  return pct >= 5 ? pct : null;
}

export function embalagemDe(apelidos: Apelido[], id: string) {
  return apelidos.filter((a) => a.produto_id === id).at(-1)?.fator ?? 1;
}

/** Procura o que já foi ensinado; primeiro do mesmo fornecedor. */
export function acharApelido(apelidos: Apelido[], fornecedor: string, texto: string) {
  const iguais = apelidos.filter((a) => chaveTexto(a.texto) === chaveTexto(texto));
  return iguais.find((a) => chaveTexto(a.fornecedor) === chaveTexto(fornecedor)) ?? iguais[0];
}
