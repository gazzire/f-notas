import assert from 'node:assert/strict';
import { test } from 'node:test';
import jsQR from 'jsqr';
import { qr } from './qr';

/** Desenha o QR como imagem e lê com o mesmo leitor que o app já usa. */
function ler(texto: string) {
  const q = qr(texto), escala = 4, lado = (q.length + 8) * escala;
  const pixels = new Uint8ClampedArray(lado * lado * 4).fill(255);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    if (q[Math.floor(y / escala) - 4]?.[Math.floor(x / escala) - 4]) pixels.fill(0, (y * lado + x) * 4, (y * lado + x) * 4 + 3);
  }
  const lido = jsQR(pixels, lado, lado);
  return lido && new TextDecoder().decode(new Uint8Array(lido.binaryData));
}

test('o endereço de um produto é lido de volta', () => {
  for (let i = 0; i < 30; i++) {
    const texto = `https://exemplo.test/?contar=${crypto.randomUUID()}`;
    assert.equal(ler(texto), texto);
  }
});
test('todos os tamanhos, do menor ao maior', () => {
  for (const n of [1, 14, 15, 26, 27, 42, 43, 62, 63, 84, 85, 106, 107, 122, 123, 152, 153, 180, 181, 213]) {
    const texto = 'abcdefghij'.repeat(22).slice(0, n);
    assert.equal(ler(texto), texto, `${n} letras`);
  }
  assert.equal(ler('Feijão e açúcar'), 'Feijão e açúcar');
  assert.throws(() => qr('a'.repeat(214)));
});
