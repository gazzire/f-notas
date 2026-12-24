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
    const p = indexedDB.open('fnotas-novo', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('notas', { keyPath: 'id' });
    p.onsuccess = () => ok(p.result);
    p.onerror = () => erro(p.error);
  });

async function operar<T>(modo: IDBTransactionMode, acao: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  return new Promise<T>((ok, erro) => {
    const t = db.transaction('notas', modo);
    const req = acao(t.objectStore('notas'));
    t.oncomplete = () => { db.close(); ok(req.result); };
    t.onerror = t.onabort = () => { db.close(); erro(t.error); };
  });
}

export const listar = () => operar<Nota[]>('readonly', (s) => s.getAll());
export const salvar = (n: Nota) => operar('readwrite', (s) => s.put(n));
export const apagar = (id: string) => operar('readwrite', (s) => s.delete(id));
