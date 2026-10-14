import React, { useState } from 'react';
import { Trash2, RotateCcw, AlertTriangle, Loader2, FolderOpen } from 'lucide-react';
import { useFiscal } from '../../context/FiscalContext';
import { useGoogleDrive } from '../../context/GoogleDriveContext';

type Etapa = 'fechado' | 'aviso1' | 'aviso2' | 'esvaziar1' | 'esvaziar2';

/** Limpeza de dados: dois avisos antes de apagar; tudo vai para a Lixeira (app + F-NOTAS/LIXEIRA). */
export function LimpezaSection() {
  const { documentos, produtos, movimentosEstoque, titulosFinanceiros } = useFiscal();
  const { lixeira, apagarTudo, restaurarLixeira, esvaziarLixeira, driveAtivo, estruturaDrive } = useGoogleDrive();
  const [etapa, setEtapa] = useState<Etapa>('fechado');
  const [texto, setTexto] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const executar = async (fn: () => Promise<{ ok: boolean; mensagem: string }>) => {
    setOcupado(true); setMsg(null);
    const r = await fn();
    setOcupado(false); setEtapa('fechado'); setTexto('');
    setMsg({ ok: r.ok, t: r.mensagem });
  };

  const total = documentos.length + produtos.length + movimentosEstoque.length + titulosFinanceiros.length;
  const lixDocs = lixeira?.dadosApp?.documentos?.length || 0;
  const lixProds = lixeira?.dadosApp?.produtos?.length || 0;

  return (
    <div className="bg-white border border-rose-200 rounded-2xl p-6 shadow-xs space-y-4">
      <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
        <div className="p-2.5 rounded-2xl bg-rose-600 text-white shrink-0"><Trash2 className="w-5 h-5" /></div>
        <div>
          <h3 className="font-bold text-slate-900 text-base">Limpeza de dados</h3>
          <p className="text-xs text-slate-500 mt-0.5">Apaga tudo para recomeçar (ex.: para testes). Nada some na hora: vai para a Lixeira e pode ser restaurado.</p>
        </div>
      </div>

      {/* Apagar tudo */}
      {etapa === 'fechado' && (
        <button type="button" disabled={total === 0 || ocupado} onClick={() => setEtapa('aviso1')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl disabled:opacity-50">
          <Trash2 className="w-4 h-4" /> Apagar todos os dados
        </button>
      )}
      {total === 0 && etapa === 'fechado' && <p className="text-xs text-slate-500">Não há dados para apagar neste aparelho.</p>}

      {etapa === 'aviso1' && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3 text-sm">
          <p className="font-bold text-amber-950 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> 1º aviso: tem certeza?</p>
          <ul className="text-xs text-amber-900 list-disc pl-5 space-y-0.5">
            <li>{documentos.length} nota(s), {produtos.length} produto(s), {movimentosEstoque.length} movimento(s) de estoque e {titulosFinanceiros.length} conta(s) do financeiro</li>
            <li>{driveAtivo ? 'As fotos de F-NOTAS/IMAGENS vão para F-NOTAS/LIXEIRA e as planilhas ficam só com o cabeçalho (com cópia de segurança na LIXEIRA)' : 'O Drive está desconectado: só os dados deste aparelho serão apagados'}</li>
          </ul>
          <div className="flex gap-2">
            <button type="button" onClick={() => setEtapa('fechado')} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold">Cancelar</button>
            <button type="button" onClick={() => setEtapa('aviso2')} className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold">Continuar</button>
          </div>
        </div>
      )}

      {etapa === 'aviso2' && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 space-y-3 text-sm">
          <p className="font-bold text-rose-900 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> 2º aviso: confirme digitando APAGAR</p>
          <input autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="APAGAR"
            className="w-full sm:w-64 px-3 py-2 border border-rose-300 rounded-xl text-sm font-bold tracking-wider uppercase" />
          <div className="flex gap-2">
            <button type="button" onClick={() => { setEtapa('fechado'); setTexto(''); }} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold">Cancelar</button>
            <button type="button" disabled={texto.trim().toUpperCase() !== 'APAGAR' || ocupado} onClick={() => executar(apagarTudo)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold disabled:opacity-40">
              {ocupado ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Mover tudo para a Lixeira
            </button>
          </div>
        </div>
      )}

      {/* Lixeira */}
      <div className="rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-slate-900">Lixeira</p>
          {estruturaDrive?.lixeiraUrl && (
            <a href={estruturaDrive.lixeiraUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-700 font-semibold inline-flex items-center gap-1"><FolderOpen className="w-3.5 h-3.5" /> Abrir F-NOTAS/LIXEIRA</a>
          )}
        </div>
        {!lixeira ? (
          <p className="text-xs text-slate-500">Vazia.</p>
        ) : (
          <>
            <p className="text-xs text-slate-600">
              Apagado em {new Date(lixeira.criadoEm).toLocaleString('pt-BR')}: {lixDocs} nota(s), {lixProds} produto(s), {lixeira.imagens.length} foto(s), {lixeira.linhasDocumentos.length + lixeira.linhasEstoque.length} linha(s) de planilha.
              Esvazia sozinha em 30 dias.
            </p>
            {etapa === 'esvaziar1' || etapa === 'esvaziar2' ? (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 space-y-2 text-xs">
                <p className="font-bold text-rose-900">{etapa === 'esvaziar1' ? '1º aviso: excluir definitivamente? Não dá para restaurar pelo app depois.' : '2º aviso: digite EXCLUIR para confirmar.'}</p>
                {etapa === 'esvaziar2' && <input autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="EXCLUIR" className="w-full sm:w-64 px-3 py-2 border border-rose-300 rounded-xl font-bold uppercase" />}
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setEtapa('fechado'); setTexto(''); }} className="px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold">Cancelar</button>
                  {etapa === 'esvaziar1' ? (
                    <button type="button" onClick={() => setEtapa('esvaziar2')} className="px-3 py-2 rounded-xl bg-rose-600 text-white font-bold">Continuar</button>
                  ) : (
                    <button type="button" disabled={texto.trim().toUpperCase() !== 'EXCLUIR' || ocupado} onClick={() => executar(esvaziarLixeira)} className="px-3 py-2 rounded-xl bg-rose-700 text-white font-bold disabled:opacity-40">Excluir definitivamente</button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={ocupado} onClick={() => executar(restaurarLixeira)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold">
                  {ocupado ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />} Restaurar tudo
                </button>
                <button type="button" onClick={() => setEtapa('esvaziar1')} className="px-4 py-2 rounded-xl bg-white border border-rose-200 text-rose-700 text-xs font-semibold">Excluir definitivamente</button>
              </div>
            )}
          </>
        )}
      </div>

      {msg && <p className={`text-xs border rounded-xl px-3 py-2 ${msg.ok ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-rose-700 bg-rose-50 border-rose-200'}`}>{msg.t}</p>}
    </div>
  );
}
