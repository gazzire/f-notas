import type { Nota } from './banco';

// Conquista só soma: nada é perdido por ficar um dia sem usar.
export const dia = (iso: string) => new Date(iso).toLocaleDateString('sv-SE');

export function placar(notas: Nota[], listaCompleta = false) {
  const conferidas = notas.filter((n) => n.conferidaEm);
  const porDia = new Map<string, number>();
  for (const n of conferidas) porDia.set(dia(n.conferidaEm!), (porDia.get(dia(n.conferidaEm!)) ?? 0) + 1);
  const hoje = porDia.get(dia(new Date().toISOString())) ?? 0;
  const recorde = Math.max(0, ...porDia.values());
  const dias = porDia.size;
  const total = conferidas.length;
  const pendentes = notas.length - total;

  const medalhas = [
    { nome: 'Primeira foto', como: 'Fotografe 1 nota', feito: notas.length >= 1 },
    { nome: 'Primeira conferida', como: 'Confira 1 nota', feito: total >= 1 },
    { nome: 'Mesa limpa', como: 'Zere os pendentes', feito: total >= 1 && pendentes === 0 },
    { nome: 'Dia turbo', como: '5 notas no mesmo dia', feito: recorde >= 5 },
    { nome: 'Voltei', como: 'Confira em 3 dias diferentes', feito: dias >= 3 },
    { nome: 'Colecionador', como: '25 notas conferidas', feito: total >= 25 },
    { nome: 'Lista 100% comprada', como: 'Encerre uma compra com tudo marcado', feito: listaCompleta },
  ];
  return { hoje, total, pendentes, medalhas };
}
