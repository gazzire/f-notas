import React, { useEffect, useState } from 'react';
import { Sparkles, KeyRound, Loader2, CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';
import { obterStatusIA, salvarConfigIA, ModeloGemini } from '../../services/geminiClient';
import { useGoogleDrive } from '../../context/GoogleDriveContext';

const SUGERIDOS: ModeloGemini[] = [
  { id: 'gemini-flash-latest', nome: 'Gemini Flash (mais recente) — recomendado' },
  { id: 'gemini-flash-lite-latest', nome: 'Gemini Flash-Lite — mais econômico' },
  { id: 'gemini-pro-latest', nome: 'Gemini Pro — mais preciso' },
];

/** Configuração da IA: visível somente para administradores (validado no servidor). */
export function IaConfigSection() {
  const { user } = useGoogleDrive();
  const [admin, setAdmin] = useState(false);
  const [temChave, setTemChave] = useState(false);
  const [modelo, setModelo] = useState('gemini-flash-latest');
  const [modelos, setModelos] = useState<ModeloGemini[]>(SUGERIDOS);
  const [apiKey, setApiKey] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  useEffect(() => {
    let ativo = true;
    const carregar = (tentativa: number) =>
      obterStatusIA()
        .then((s) => { if (ativo) { setAdmin(s.admin); setTemChave(s.temChave); setModelo(s.modelo); } })
        .catch(() => { if (ativo && tentativa < 3) setTimeout(() => carregar(tentativa + 1), 2000); });
    carregar(1);
    return () => { ativo = false; };
  }, [user]);

  if (!admin) return null;

  const salvar = async (novoModelo?: string) => {
    setSalvando(true); setMsg(null);
    try {
      const r = await salvarConfigIA(apiKey, novoModelo || modelo);
      const ids = new Set(r.modelos.map((m) => m.id));
      setModelos([...SUGERIDOS.filter((s) => ids.has(s.id)), ...r.modelos.filter((m) => !SUGERIDOS.some((s) => s.id === m.id))]);
      setModelo(r.modelo); setTemChave(true); setApiKey('');
      setMsg({ ok: true, texto: 'Configuração salva no servidor. Todos os usuários já usam esta IA.' });
    } catch (e: any) {
      setMsg({ ok: false, texto: e?.message || 'Falha ao salvar.' });
    } finally { setSalvando(false); }
  };

  return (
    <div className="bg-white border border-indigo-200 rounded-2xl p-6 shadow-xs space-y-4">
      <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
        <div className="p-2.5 rounded-2xl bg-indigo-600 text-white shrink-0"><Sparkles className="w-5 h-5" /></div>
        <div>
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            Inteligência Artificial (Google Gemini)
            <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Somente administrador</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">A chave fica guardada no servidor e é usada por todos os usuários. Clientes não veem esta seção.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1"><KeyRound className="w-3.5 h-3.5" /> Chave de API do Google</span>
          <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} autoComplete="off"
            placeholder={temChave ? 'Chave salva no servidor (cole outra para trocar)' : 'AIza...'}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] text-indigo-700 hover:underline">
            Criar ou gerenciar chaves no Google AI Studio <ExternalLink className="w-3 h-3" />
          </a>
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-slate-700">Modelo</span>
          <select value={modelo} onChange={(e) => { setModelo(e.target.value); if (temChave) salvar(e.target.value); }}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            {!modelos.some((m) => m.id === modelo) && <option value={modelo}>{modelo}</option>}
            {modelos.map((m) => <option key={m.id} value={m.id}>{m.nome}{m.nome.includes(m.id) ? '' : ` (${m.id})`}</option>)}
          </select>
          <span className="mt-1 block text-[11px] text-slate-500">Status: {temChave ? 'IA ativa para todos os usuários' : 'IA ainda não configurada'}</span>
        </label>
      </div>

      <button type="button" onClick={() => salvar()} disabled={salvando}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-60">
        {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Validar e salvar
      </button>
      {msg && <p className={`text-xs border rounded-xl px-3 py-2 ${msg.ok ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-rose-700 bg-rose-50 border-rose-200'}`}>{msg.texto}</p>}
    </div>
  );
}
