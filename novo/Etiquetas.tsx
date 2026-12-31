import { qrSvg } from './qr';
import type { Produto } from './estoque';

/** Folha para imprimir: cada QR abre a contagem daquele produto. */
export function Etiquetas({ produtos, aoFechar }: { produtos: Produto[]; aoFechar: () => void }) {
  const endereco = location.origin + location.pathname;
  return (
    <div>
      <div className="sem-papel">
        <button className="x" onClick={aoFechar}>← Voltar</button>
        <p className="dica">Imprima, recorte e cole na prateleira. A câmera do celular lê o código e abre a contagem do produto.</p>
        <button className="grande" onClick={() => window.print()}>Imprimir</button>
      </div>
      <div className="etiquetas">{produtos.map((p) => {
        const { lado, caminho } = qrSvg(`${endereco}?contar=${encodeURIComponent(p.id)}`);
        return (
          <figure key={p.id}>
            <svg viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label={`QR de ${p.nome}`} shapeRendering="crispEdges"><path d={caminho} fill="#000" /></svg>
            <figcaption>{p.nome}<small>{p.unidade}</small></figcaption>
          </figure>
        );
      })}</div>
    </div>
  );
}
