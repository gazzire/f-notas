export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const qtd = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
/** Aceita "1.234,5", "1234.5" e "12". */
export const numero = (t: string) => Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
export const emTexto = (v?: number) => (v === undefined ? '' : String(v).replace('.', ','));
export const UNIDADES = ['un', 'kg', 'g', 'L', 'ml', 'cx', 'pct'];

export const PERMISSOES = {
  conferir: 'Conferir notas e mudar o estoque',
  contar: 'Contar o estoque',
  comprar: 'Lista de compras',
  estoque: 'Ver a planilha de estoque',
  precos: 'Ver preços',
  equipe: 'Gerenciar usuários',
};
export type Permissao = keyof typeof PERMISSOES;
const TODAS = Object.keys(PERMISSOES) as Permissao[];

// Modelos prontos; cada pessoa pode ser ajustada caixinha por caixinha.
export const MODELOS: Record<string, Permissao[]> = {
  Administrador: TODAS,
  Comprador: ['comprar', 'estoque', 'precos'],
  Cozinha: ['contar'],
};
export const nomeDe = (p: Permissao[]) =>
  Object.keys(MODELOS).find((m) => MODELOS[m].length === p.length && MODELOS[m].every((x) => p.includes(x))) ?? 'Personalizado';

/** Sem login, o aparelho é de quem está usando: acesso completo aos próprios dados. */
export const permissoesGuardadas = (): Permissao[] => JSON.parse(localStorage.getItem('permissoes') ?? 'null') ?? TODAS;

export const AVISO_SOB_MEDIDA = 'Precisa que o app funcione de outro jeito? Estou disponível para programar de acordo com o seu negócio.';
export const CONTATO = 'gazzire@gmail.com';
