import assert from 'node:assert/strict';
import test from 'node:test';
import { apagarConta, type Banco } from '../supabase/functions/apagar-conta/apagar.ts';

function falso(meus: string[], fotos: string[]) {
  const feito: string[] = [];
  const banco: Banco = {
    meusRestaurantes: async () => meus,
    fotos: async () => fotos.slice(0, 2),
    apagarFotos: async (c) => { fotos.splice(0, c.length); feito.push(`fotos ${c.length}`); },
    passarNotas: async () => { feito.push('notas'); },
    apagarConvites: async (e) => { feito.push(`convites ${e}`); },
    apagarUsuario: async () => { feito.push('usuario'); },
  };
  return { banco, feito };
}

test('dono: apaga todas as fotos antes de apagar o usuário', async () => {
  const { banco, feito } = falso(['r1'], ['a', 'b', 'c']);
  await apagarConta(banco, 'u1', 'A@x.com');
  assert.deepEqual(feito, ['fotos 2', 'fotos 1', 'notas', 'convites a@x.com', 'usuario']);
});

test('membro da equipe: não apaga fotos do restaurante e passa as notas antes', async () => {
  const { banco, feito } = falso([], ['a']);
  await apagarConta(banco, 'u2', 'b@x.com');
  assert.deepEqual(feito, ['notas', 'convites b@x.com', 'usuario']);
});

test('se uma etapa falha, o usuário não é apagado', async () => {
  const { banco, feito } = falso(['r1'], ['a']);
  banco.apagarFotos = async () => { throw new Error('sem rede'); };
  await assert.rejects(apagarConta(banco, 'u1', 'a@x.com'));
  assert.ok(!feito.includes('usuario'));
});
