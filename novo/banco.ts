// Guarda as notas neste aparelho (IndexedDB aguenta fotos; localStorage não).
export interface Nota {
  id: string;
  foto: Blob;
  criadaEm: string;
  conferidaEm?: string;
  loja?: string;
  valor?: number;
  data?: string;
  dono?: string; // conta que já recebeu esta nota
  pendente?: boolean; // falta enviar
  apagada?: boolean; // apagada aqui, falta apagar na internet
}

const abrir = () =>
  new Promise<IDBDatabase>((ok, erro) => {
    const p = indexedDB.open('fnotas-novo', 2);
    p.onupgradeneeded = () => {
      const nomes = p.result.objectStoreNames;
      if (!nomes.contains('notas')) p.result.createObjectStore('notas', { keyPath: 'id' });
      if (!nomes.contains('linhas')) p.result.createObjectStore('linhas', { keyPath: ['tabela', 'id'] });
    };
    p.onsuccess = () => ok(p.result);
    p.onerror = () => erro(p.error);
  });

async function operar<T>(modo: IDBTransactionMode, acao: (s: IDBObjectStore) => IDBRequest<T>, loja = 'notas'): Promise<T> {
  const db = await abrir();
  return new Promise<T>((ok, erro) => {
    const t = db.transaction(loja, modo);
    const req = acao(t.objectStore(loja));
    t.oncomplete = () => { db.close(); ok(req.result); };
    t.onerror = t.onabort = () => { db.close(); erro(t.error); };
  });
}

/** Limpa tudo o que o app guardou neste aparelho. */
export async function limparAparelho() {
  await operar('readwrite', (s) => s.clear());
  await operar('readwrite', (s) => s.clear(), 'linhas');
  localStorage.clear();
}

export const listar = () => operar<Nota[]>('readonly', (s) => s.getAll());
export const salvar = (n: Nota) => operar('readwrite', (s) => s.put(n));
export const apagar = (id: string) => operar('readwrite', (s) => s.delete(id));

// Produtos, apelidos, movimentos e lista: mesma forma, sincronizam do mesmo jeito.
export type Tabela = 'produtos' | 'apelidos' | 'movimentos' | 'lista';
export interface Linha { tabela: Tabela; id: string; dados: { id: string }; pendente: boolean; }

export const linhas = () => operar<Linha[]>('readonly', (s) => s.getAll(), 'linhas');
export const gravarLinha = (tabela: Tabela, dados: { id: string }, pendente = true) =>
  operar('readwrite', (s) => s.put({ tabela, id: dados.id, dados, pendente }), 'linhas');
export const tirarLinha = (tabela: Tabela, id: string) => operar('readwrite', (s) => s.delete([tabela, id]), 'linhas');
