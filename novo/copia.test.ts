import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

// Nenhuma cópia pode usar o banco de outra pessoa: o endereço não fica no código.
test('não há endereço nem chave de um banco específico no código', () => {
  const arquivos = readdirSync('.', { recursive: true, encoding: 'utf-8' })
    .filter((a) => /\.(ts|tsx|cjs|json|yml|sql|md)$/.test(a) && !/node_modules|dist|android|ios|package-lock|saida/.test(a))
    .concat(readdirSync('.github/workflows').map((a) => `.github/workflows/${a}`));
  const achados = arquivos.filter((a) => /[a-z0-9]{20}\.supabase\.co|sb_(publishable|secret)_[A-Za-z0-9]/.test(readFileSync(a, 'utf-8')));
  assert.deepEqual(achados, []);
});
