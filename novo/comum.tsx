export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const qtd = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
/** Aceita "1.234,5", "1234.5" e "12". */
export const numero = (t: string) => Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
export const emTexto = (v?: number) => (v === undefined ? '' : String(v).replace('.', ','));
export const UNIDADES = ['un', 'kg', 'g', 'L', 'ml', 'cx', 'pct'];

export type Papel = 'admin' | 'comprador' | 'cozinha';
export const PAPEIS: Record<Papel, string> = { admin: 'Administrador', comprador: 'Comprador', cozinha: 'Cozinha' };
/** Sem login, o aparelho é de quem está usando: acesso completo aos próprios dados. */
export const papelGuardado = () => (localStorage.getItem('papel') as Papel | null) ?? 'admin';

export const AVISO_SOB_MEDIDA = 'Precisa que o app funcione de outro jeito? Estou disponível para programar de acordo com o seu negócio.';
export const CONTATO = 'gazzire@gmail.com';
