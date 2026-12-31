// QR Code feito aqui: texto curto (até 213 letras), correção de erro média, versões 1 a 10.
// Por versão: [bytes de correção por bloco, blocos, total de bytes].
const TABELA = [[10, 1, 26], [16, 1, 44], [26, 1, 70], [18, 2, 100], [24, 2, 134], [16, 4, 172], [18, 4, 196], [22, 4, 242], [22, 5, 292], [26, 5, 346]];
const ALINHAMENTO = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

// Reed-Solomon no corpo GF(256).
const vezes = (a: number, b: number) => {
  let r = 0;
  for (let i = 7; i >= 0; i--) r = ((r << 1) ^ ((r >>> 7) * 0x11d)) ^ (((b >>> i) & 1) * a);
  return r;
};
function correcao(dados: number[], n: number) {
  const g = [...Array<number>(n - 1).fill(0), 1];
  let raiz = 1;
  for (let i = 0; i < n; i++, raiz = vezes(raiz, 2)) {
    for (let j = 0; j < n; j++) g[j] = vezes(g[j], raiz) ^ (g[j + 1] ?? 0);
  }
  const resto = Array<number>(n).fill(0);
  for (const b of dados) {
    const f = b ^ resto.shift()!;
    resto.push(0);
    g.forEach((c, i) => { resto[i] ^= vezes(c, f); });
  }
  return resto;
}

/** Quadradinhos do QR: true é preto. */
export function qr(texto: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(texto)];
  const v = TABELA.findIndex(([e, b, t], i) => bytes.length <= t - e * b - (i < 9 ? 2 : 3)) + 1;
  if (!v) throw new Error('Texto grande demais para o QR');
  const [porBloco, blocos, total] = TABELA[v - 1];
  const cabem = total - porBloco * blocos;

  const bits: number[] = [];
  const por = (valor: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((valor >>> i) & 1); };
  por(4, 4);
  por(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach((b) => por(b, 8));
  por(0, Math.min(4, cabem * 8 - bits.length));
  por(0, (8 - (bits.length % 8)) % 8);
  const dados = Array.from({ length: bits.length / 8 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));
  for (let i = 0; dados.length < cabem; i++) dados.push(i % 2 ? 0x11 : 0xec);

  // Divide em blocos (os últimos levam um byte a mais) e intercala.
  const menor = Math.floor(cabem / blocos);
  let inicio = 0;
  const partes = Array.from({ length: blocos }, (_, i) => dados.slice(inicio, (inicio += menor + (i >= blocos - (cabem % blocos) ? 1 : 0))));
  const extras = partes.map((p) => correcao(p, porBloco));
  const fila: number[] = [];
  for (let i = 0; i <= menor; i++) partes.forEach((p) => { if (i < p.length) fila.push(p[i]); });
  for (let i = 0; i < porBloco; i++) extras.forEach((p) => fila.push(p[i]));

  const lado = 17 + 4 * v;
  const q = Array.from({ length: lado }, () => Array<boolean>(lado).fill(false));
  const fixo = q.map((l) => [...l]);
  const marca = (x: number, y: number, preto: boolean) => { q[y][x] = preto; fixo[y][x] = true; };

  for (let i = 0; i < lado; i++) { marca(6, i, i % 2 === 0); marca(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [lado - 4, 3], [3, lado - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
      if (x >= 0 && x < lado && y >= 0 && y < lado) marca(x, y, d !== 2 && d !== 4);
    }
  }
  const pos = ALINHAMENTO[v - 1];
  const fim = pos.length - 1;
  pos.forEach((cx, i) => pos.forEach((cy, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === fim) || (i === fim && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) marca(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));

  // Formato: correção média (00) e máscara 0.
  const resto = (dado: number, gerador: number, n: number) => {
    let r = dado;
    for (let i = 0; i < n; i++) r = (r << 1) ^ ((r >>> (n - 1)) * gerador);
    return (dado << n) | r;
  };
  const formato = resto(0, 0x537, 10) ^ 0x5412;
  const f = (i: number) => ((formato >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) marca(8, i, f(i));
  marca(8, 7, f(6)); marca(8, 8, f(7)); marca(7, 8, f(8));
  for (let i = 9; i < 15; i++) marca(14 - i, 8, f(i));
  for (let i = 0; i < 8; i++) marca(lado - 1 - i, 8, f(i));
  for (let i = 8; i < 15; i++) marca(8, lado - 15 + i, f(i));
  marca(8, lado - 8, true);
  if (v >= 7) {
    const versao = resto(v, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const a = lado - 11 + (i % 3), b = Math.floor(i / 3), preto = ((versao >>> i) & 1) === 1;
      marca(a, b, preto); marca(b, a, preto);
    }
  }

  // Dados em zigue-zague, de baixo para cima, já com a máscara.
  let n = 0;
  for (let direita = lado - 1; direita >= 1; direita -= 2) {
    if (direita === 6) direita = 5;
    for (let k = 0; k < lado; k++) for (let j = 0; j < 2; j++) {
      const x = direita - j, y = (direita + 1) & 2 ? k : lado - 1 - k;
      if (fixo[y][x]) continue;
      const bit = n < fila.length * 8 ? (fila[n >>> 3] >>> (7 - (n & 7))) & 1 : 0;
      n++;
      q[y][x] = (bit === 1) !== ((x + y) % 2 === 0);
    }
  }
  return q;
}

/** Desenho do QR para SVG, com a margem branca de 4 quadradinhos. */
export function qrSvg(texto: string) {
  const q = qr(texto);
  const caminho = q.flatMap((l, y) => l.map((preto, x) => (preto ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
  return { lado: q.length + 8, caminho };
}
