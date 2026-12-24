import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { apagar, listar, salvar, type Nota } from './banco';
import { placar } from './conquistas';
import { lerNota } from './lerNota';
import './estilo.css';

type Tela = 'foto' | 'conferir' | 'notas' | 'conquistas';
const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function Foto({ foto }: { foto: Blob }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(foto);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [foto]);
  return url ? <img src={url} alt="Foto da nota" /> : null;
}

function Conferir({ nota, faltam, aoSalvar, aoApagar }: { nota: Nota; faltam: number; aoSalvar: (n: Nota) => void; aoApagar: () => void }) {
  const [loja, setLoja] = useState('');
  const [valor, setValor] = useState('');
  const [data, setData] = useState(new Date().toLocaleDateString('sv-SE'));
  const [estado, setEstado] = useState('🤖 Lendo a nota…');

  // A IA só preenche o que está vazio; quem confirma é a pessoa.
  useEffect(() => {
    let ativo = true;
    lerNota(nota.foto).then((l) => {
      if (!ativo) return;
      if (l.loja) setLoja((v) => v || l.loja!);
      if (l.valor && l.valor > 0) setValor((v) => v || l.valor!.toFixed(2).replace('.', ','));
      if (l.data && /^\d{4}-\d{2}-\d{2}$/.test(l.data)) setData(l.data);
      setEstado(l.loja && l.valor && l.data ? '🤖 Preenchido pela IA. Confira com a foto.' : '🤖 Não consegui ler tudo. Complete o que falta.');
    }).catch((e: Error) => ativo && setEstado(e.message));
    return () => { ativo = false; };
  }, [nota.id]);

  const numero = Number(valor.replace(/\./g, '').replace(',', '.'));
  const pronto = loja.trim() !== '' && numero > 0 && data !== '';

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (pronto) aoSalvar({ ...nota, loja: loja.trim(), valor: numero, data, conferidaEm: new Date().toISOString() }); }}>
      <p className="dica">Só esta nota agora. {faltam > 1 ? `Depois dela, mais ${faltam - 1}.` : 'É a última!'}</p>
      <Foto foto={nota.foto} />
      <p className="dica" role="status">{estado}</p>
      <label>Loja<input value={loja} onChange={(e) => setLoja(e.target.value)} /></label>
      <label>Valor total (R$)<input inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} /></label>
      <label>Data<input type="date" value={data} onChange={(e) => setData(e.target.value)} /></label>
      <button className="grande" disabled={!pronto}>Conferido ✓</button>
      <button type="button" className="fraco" onClick={() => confirm('Apagar esta foto?') && aoApagar()}>Apagar foto</button>
    </form>
  );
}

function App() {
  const [notas, setNotas] = useState<Nota[]>([]);
  const [tela, setTela] = useState<Tela>('foto');
  const [aviso, setAviso] = useState('');
  const carregar = () => listar().then(setNotas).catch(() => setAviso('Não consegui abrir as notas guardadas.'));
  useEffect(() => { carregar(); }, []);

  const p = useMemo(() => placar(notas), [notas]);
  const fila = notas.filter((n) => !n.conferidaEm).sort((a, b) => a.criadaEm.localeCompare(b.criadaEm));
  const prontas = notas.filter((n) => n.conferidaEm).sort((a, b) => b.data!.localeCompare(a.data!));

  async function gravar(n: Nota, frase: string) {
    try {
      await salvar(n);
    } catch {
      setAviso('Não consegui salvar. Verifique o espaço do aparelho.');
      return;
    }
    const depois = placar([...notas.filter((x) => x.id !== n.id), n]);
    const nova = depois.medalhas.find((m, i) => m.feito && !p.medalhas[i].feito);
    setAviso(nova ? `🏆 Conquista: ${nova.nome}` : frase);
    await carregar();
  }

  function fotografar(e: React.ChangeEvent<HTMLInputElement>) {
    const foto = e.target.files?.[0];
    e.target.value = '';
    if (foto) gravar({ id: crypto.randomUUID(), foto, criadaEm: new Date().toISOString() }, 'Foto guardada. Boa!');
  }

  const abas: [Tela, string][] = [['foto', 'Fotografar'], ['conferir', `Conferir${p.pendentes ? ` (${p.pendentes})` : ''}`], ['notas', 'Notas'], ['conquistas', '🏆']];

  return (
    <main>
      <header>
        <strong>F-NOTAS</strong>
        <span>Hoje: {p.hoje} ✓ · Total: {p.total}</span>
      </header>
      {aviso && <div className="aviso" role="status" onClick={() => setAviso('')}>{aviso}</div>}

      {tela === 'foto' && (
        <section>
          <label className="grande camera">
            📷 Fotografar nota
            <input type="file" accept="image/*" capture="environment" onChange={fotografar} />
          </label>
          {p.pendentes > 0 && <button className="fraco" onClick={() => setTela('conferir')}>Conferir {p.pendentes} pendente(s)</button>}
        </section>
      )}

      {tela === 'conferir' && (fila[0]
        ? <Conferir key={fila[0].id} nota={fila[0]} faltam={fila.length}
            aoSalvar={(n) => gravar(n, 'Uma a menos. 👏')}
            aoApagar={() => apagar(fila[0].id).then(carregar)} />
        : <p className="dica">Nada pendente. Mesa limpa! 🎉</p>)}

      {tela === 'notas' && (prontas.length
        ? <ul>{prontas.map((n) => <li key={n.id}><span>{n.loja}<small>{n.data!.split('-').reverse().join('/')}</small></span><b>{reais(n.valor!)}</b></li>)}</ul>
        : <p className="dica">Suas notas conferidas aparecem aqui.</p>)}

      {tela === 'conquistas' && (
        <ul>{p.medalhas.map((m) => <li key={m.nome} className={m.feito ? 'ganha' : 'falta'}><span>{m.nome}<small>{m.como}</small></span><b>{m.feito ? '🏆' : '○'}</b></li>)}</ul>
      )}

      <nav>{abas.map(([id, nome]) => <button key={id} aria-current={tela === id} onClick={() => { setTela(id); setAviso(''); }}>{nome}</button>)}</nav>
    </main>
  );
}

// Só na versão publicada, para não guardar cópias velhas durante o desenvolvimento.
if (import.meta.env.PROD) navigator.serviceWorker?.register('./sw.js');
// Pede ao celular para não apagar as fotos quando faltar espaço.
navigator.storage?.persist?.();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
