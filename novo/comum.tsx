export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const qtd = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
/** Aceita "1.234,5", "1234.5" e "12". */
export const numero = (t: string) => Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
export const emTexto = (v?: number) => (v === undefined ? '' : String(v).replace('.', ','));
export const UNIDADES = ['un', 'kg', 'g', 'L', 'ml', 'cx', 'pct'];
