import { useState } from 'react';
import { AVISO_SOB_MEDIDA, CONTATO } from './comum';

// Guia de primeiro uso: uma ideia por tela.
const PASSOS = [
  ['👋 Bem-vindo', 'O F-NOTAS cuida das compras do restaurante. Você só faz uma coisa por vez.'],
  ['📷 1. Fotografe a nota', 'Chegou a compra? Toque em Nota e tire a foto. Nada entra no estoque sem você conferir.'],
  ['🔢 2. Conte o que sobrou', 'Um dia antes da compra, toque em Contar. Um produto por vez. Pode parar e voltar depois.'],
  ['🛒 3. Compre pela lista', 'Em Comprar, a lista já vem montada. No mercado, toque no item para marcar.'],
  ['🔑 Para começar', 'Em Mais, entre com o Google e cole a sua chave da IA. Sem isso o app funciona, mas você digita as notas.'],
  ['🛠️ Do seu jeito', `${AVISO_SOB_MEDIDA} Contato: ${CONTATO}`],
];

export function Guia({ aoFechar }: { aoFechar: () => void }) {
  const [i, setI] = useState(0);
  const [titulo, texto] = PASSOS[i];
  const ultimo = i === PASSOS.length - 1;
  return (
    <section className="guia">
      <h1>{titulo}</h1>
      <p className="dica">{texto}</p>
      <p className="dica" aria-label={`Passo ${i + 1} de ${PASSOS.length}`}>{PASSOS.map((_, n) => (n === i ? '●' : '○')).join(' ')}</p>
      <button className="grande" onClick={() => (ultimo ? aoFechar() : setI(i + 1))}>{ultimo ? 'Começar' : 'Próximo'}</button>
      {!ultimo && <button className="fraco" onClick={aoFechar}>Pular o guia</button>}
    </section>
  );
}
