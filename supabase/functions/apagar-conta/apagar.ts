// O que some quando alguém apaga a conta. Separado do servidor para poder testar sem banco.
export interface Banco {
  meusRestaurantes(usuario: string): Promise<string[]>;
  fotos(restaurante: string): Promise<string[]>;
  apagarFotos(caminhos: string[]): Promise<void>;
  passarNotas(usuario: string, meus: string[]): Promise<void>;
  apagarConvites(email: string): Promise<void>;
  apagarUsuario(usuario: string): Promise<void>;
}

export async function apagarConta(banco: Banco, usuario: string, email: string) {
  const meus = await banco.meusRestaurantes(usuario);
  // Quem criou o restaurante leva tudo dele junto, inclusive as fotos.
  for (const restaurante of meus) {
    for (let lote = await banco.fotos(restaurante); lote.length; lote = await banco.fotos(restaurante)) {
      await banco.apagarFotos(lote);
    }
  }
  // Quem só fazia parte de uma equipe: as notas ficam com o restaurante.
  await banco.passarNotas(usuario, meus);
  if (email) await banco.apagarConvites(email.toLowerCase());
  // Apagar o usuário leva junto o restaurante dele, a chave e a participação na equipe.
  await banco.apagarUsuario(usuario);
}
