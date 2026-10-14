import React, { useState } from 'react';
import { Sparkles, KeyRound, Eye, EyeOff, Loader2, CheckCircle2, ExternalLink, Trash2 } from 'lucide-react';
import { lerIaConfig, salvarIaConfig, limparIaConfig, listarModelos, MODELO_PADRAO, ModeloGemini } from '../../services/geminiClient';

const SUGERIDOS: ModeloGemini[] = [
  { id: 'gemini-flash-latest', nome: 'Gemini Flash (mais recente) — recomendado' },
  { id: 'gemini-flash-lite-latest', nome: 'Gemini Flash-Lite (mais recente) — mais econômico' },
  { id: 'gemini-pro-latest', nome: 'Gemini Pro (mais recente) — mais preciso' },
];

export function IaConfigSection() {
  const inicial = lerIaConfig();
  const [apiKey, setApiKey] = useState(inicial.apiKey);
  const [model, setModel] = useState(inicial.model);
  const [mostrar, setMostrar] = useState(false);
  const [modelos, setModelos] = useState<ModeloGemini[]>(SUGERIDOS);
  const [status, setStatus] = useState<{ tipo: 'ok' | 'erro' | 'info'; msg: string } | null>(
    inicial.apiKey ? { tipo: 'ok', msg: 'Chave configurada neste navegador.' } : null
  );
  const [testando, setTestando] = useState(false);

  const testarESalvar = async () => {
    if (!apiKey.trim()) { setStatus({ tipo: 'erro', msg: 'Informe sua chave de API do Google.' }); return; }
    setTestando(true);
    setStatus({ tipo: 'info', msg: 'Validando chave com o Google...' });
    try {
      const lista = await listarModelos(apiKey);
      const ids = new Set(lista.map(m => m.id));
      setModelos([...SUGERIDOS.filter(s => ids.has(s.id)), ...lista.filter(m => !SUGERIDOS.some(s => s.id === m.id))]);
      const escolhido = ids.has(model) ? model : (ids.has(MODELO_PADRAO) ? MODELO_PADRAO : lista[0]?.id || model);
      setModel(escolhido);
      salvarIaConfig({ apiKey, model: escolhido });
      setStatus({ tipo: 'ok', msg: `Chave válida. ${lista.length} modelos disponíveis. Configuração salva.` });
    } catch (e: any) {
      setStatus({ tipo: 'erro', msg: 'Chave recusada pelo Google: ' + (e?.message || 'erro desconhecido') });
    } finally { setTestando(false); }
  };

  const trocarModelo = (id: string) => {
    setModel(id);
    if (lerIaConfig().apiKey) { salvarIaConfig({ apiKey: lerIaConfig().apiKey, model: id }); setStatus({ tipo: 'ok', msg: 'Modelo atualizado.' }); }
  };

  const remover = () => { limparIaConfig(); setApiKey(''); setModel(MODELO_PADRAO); setModelos(SUGERIDOS); setStatus({ tipo: 'info', msg: 'Chave removida deste navegador.' }); };

  const cor = status?.tipo === 'ok' ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
    : status?.tipo === 'erro' ? 'text-rose-700 bg-rose-50 border-rose-200' : 'text-slate-600 bg-slate-50 border-slate-200';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
      <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
        <div className="p-2.5 rounded-2xl bg-indigo-600 text-white shrink-0"><Sparkles className="w-5 h-5" /></div>
        <div>
          <h3 className="font-bold text-slate-900 text-base">Inteligência Artificial (Google Gemini)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Use sua própria chave do Google para a leitura automática das notas. A chave fica salva somente neste navegador e é enviada direto ao Google.
          </p>
        </div>
      </div>

      <details className="group rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-white overflow-hidden" open={!inicial.apiKey}>
        <summary className="cursor-pointer list-none flex items-center justify-between gap-3 px-4 py-3">
          <span className="flex items-center gap-2 text-sm font-bold text-indigo-900">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">?</span>
            Como obter sua chave do Google
            <span className="hidden sm:inline text-[11px] font-medium text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-full">grátis · 2 minutos</span>
          </span>
          <span className="text-xs text-indigo-700 group-open:hidden">Ver passo a passo</span>
          <span className="text-xs text-indigo-700 hidden group-open:inline">Ocultar</span>
        </summary>

        <div className="px-4 pb-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { t: 'Abra o Google AI Studio', d: 'Entre com sua conta Google. A mesma do Gmail serve.', extra: (
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 rounded-lg">Abrir site <ExternalLink className="w-3 h-3" /></a>
              ) },
              { t: 'Crie a chave', d: 'Aceite os termos, se pedir. Depois clique no botão:', extra: (
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 border border-indigo-300 bg-white px-2.5 py-1 rounded-lg shadow-xs"><KeyRound className="w-3 h-3" /> Criar chave de API</span>
              ) },
              { t: 'Copie a chave', d: 'Se pedir um projeto, use o sugerido. A chave começa assim:', extra: (
                <code className="mt-2 block text-[11px] font-mono bg-slate-900 text-emerald-300 px-2 py-1 rounded-lg">AIzaSy••••••••••••</code>
              ) },
              { t: 'Cole aqui no app', d: 'No campo abaixo, cole a chave e clique em Validar e salvar.', extra: (
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-emerald-600 px-2.5 py-1 rounded-lg"><CheckCircle2 className="w-3 h-3" /> Pronto</span>
              ) },
            ].map((p, n) => (
              <div key={n} className="relative bg-white border border-slate-200 rounded-xl p-3 pt-4">
                <span className="absolute -top-2.5 left-3 w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-xs">{n + 1}</span>
                <p className="text-xs font-bold text-slate-900">{p.t}</p>
                <p className="text-[11px] text-slate-600 mt-1 leading-snug">{p.d}</p>
                {p.extra}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
            <p className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-600"><b className="text-slate-800">Custo:</b> o uso gratuito tem limite diário. Para mais volume, ative o faturamento no Google Cloud e pague só o que usar.</p>
            <p className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-amber-900"><b>Privacidade:</b> no plano gratuito o Google pode usar os dados enviados para melhorar seus produtos. Para dados sensíveis, ative o faturamento.</p>
            <p className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-600"><b className="text-slate-800">Segurança:</b> não compartilhe sua chave. Se vazar, exclua no mesmo site e gere outra.</p>
          </div>
        </div>
      </details>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1"><KeyRound className="w-3.5 h-3.5" /> Chave de API do Google</span>
          <div className="mt-1 flex gap-2">
            <input
              type={mostrar ? 'text' : 'password'}
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
              className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button type="button" onClick={() => setMostrar(!mostrar)} className="px-3 border border-slate-300 rounded-xl text-slate-500" aria-label="Mostrar chave">
              {mostrar ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] text-indigo-700 hover:underline">
            Criar chave gratuita no Google AI Studio <ExternalLink className="w-3 h-3" />
          </a>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-slate-700">Modelo</span>
          <select
            value={model}
            onChange={e => trocarModelo(e.target.value)}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {!modelos.some(m => m.id === model) && <option value={model}>{model}</option>}
            {modelos.map(m => <option key={m.id} value={m.id}>{m.nome}{m.nome.includes(m.id) ? '' : ` (${m.id})`}</option>)}
          </select>
          <span className="mt-1 block text-[11px] text-slate-500">Valide a chave para listar todos os modelos liberados na sua conta.</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={testarESalvar}
          disabled={testando}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-60"
        >
          {testando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          Validar e salvar
        </button>
        {inicial.apiKey || apiKey ? (
          <button type="button" onClick={remover} className="inline-flex items-center gap-1 px-3 py-2 text-xs text-slate-600 border border-slate-300 rounded-xl hover:bg-slate-50">
            <Trash2 className="w-3.5 h-3.5" /> Remover chave
          </button>
        ) : null}
      </div>

      {status && <p className={`text-xs border rounded-xl px-3 py-2 ${cor}`}>{status.msg}</p>}
    </div>
  );
}
