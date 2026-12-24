import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acharApelido, alta, diasAteCompra, gastoSemanal, saldo, sinal, sugestao, type Movimento, type Produto } from './estoque';

let n = 0;
const m = (tipo: Movimento['tipo'], quantidade: number, dia: number, preco?: number): Movimento =>
  ({ id: String(++n), produto_id: 'a', tipo, quantidade, preco, quando: new Date(Date.UTC(2027, 0, dia)).toISOString() });
const arroz: Produto = { id: 'a', nome: 'Arroz', unidade: 'kg', minimo: 5 };

test('saldo parte da última contagem', () => {
  assert.equal(saldo([m('compra', 10, 1), m('contagem', 4, 2), m('compra', 6, 3), m('perda', 1, 4)], 'a'), 9);
});
test('gasto é contagem anterior + compras − perdas − atual, por semana', () => {
  const movs = [m('contagem', 10, 1), m('compra', 20, 2), m('perda', 2, 3), m('contagem', 8, 8)];
  assert.equal(gastoSemanal(movs, 'a'), 20);
  assert.equal(gastoSemanal([m('contagem', 10, 1)], 'a'), null);
});
test('usa só as últimas 4 semanas e ignora recontagem no mesmo dia', () => {
  const movs = [m('contagem', 100, 1), m('contagem', 50, 8), m('contagem', 40, 15), m('contagem', 30, 22), m('contagem', 20, 29), m('contagem', 10, 36), m('contagem', 10, 36)];
  assert.equal(gastoSemanal(movs, 'a'), 10);
});
test('sugestão: gasto + mínimo − saldo, em embalagem inteira', () => {
  const movs = [m('contagem', 28, 1), m('contagem', 8, 8)];
  assert.equal(sugestao(arroz, movs), 17);
  assert.equal(sugestao(arroz, movs, 5), 20);
  assert.equal(sugestao(arroz, []), 5);
  assert.equal(sugestao(arroz, [m('contagem', 30, 1)]), 0);
});
test('semáforo', () => {
  const movs = [m('contagem', 28, 1), m('contagem', 8, 8)];
  assert.equal(sinal(arroz, movs, 7), 'vermelho');
  assert.equal(sinal(arroz, movs, 2), 'amarelo');
  assert.equal(sinal(arroz, [m('contagem', 50, 1)], 7), 'verde');
});
test('próxima compra nunca é em zero dias', () => {
  const segunda = new Date(2027, 0, 4);
  assert.equal(diasAteCompra(1, segunda), 7);
  assert.equal(diasAteCompra(3, segunda), 2);
});
test('aviso de preço só a partir de 5%', () => {
  assert.equal(alta([m('compra', 1, 1, 10), m('compra', 1, 8, 10.4)], 'a'), null);
  assert.equal(alta([m('compra', 1, 1, 10), m('compra', 1, 8, 11)], 'a'), 10);
});
test('apelido ignora acento e prefere o mesmo fornecedor', () => {
  const l = [{ id: '1', produto_id: 'x', fornecedor: 'Atacadão', texto: 'ÓLEO SOJA', fator: 1 }, { id: '2', produto_id: 'y', fornecedor: 'Assaí', texto: 'oleo  soja', fator: 20 }];
  assert.equal(acharApelido(l, 'ASSAI', 'Óleo Soja')?.fator, 20);
  assert.equal(acharApelido(l, 'outro', 'oleo soja')?.fator, 1);
});
