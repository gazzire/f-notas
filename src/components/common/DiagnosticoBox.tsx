import React from 'react';
import { AlertTriangle, CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { DocumentoFiscal } from '../../types';
import { diagnosticarDocumento, duplicadoConfirmado } from '../../utils/diagnostico';

interface Props {
  doc: DocumentoFiscal;
  documentos: DocumentoFiscal[];
  onTentarDrive?: () => void;
}

/** Mostra por que a nota não está no estoque, os erros identificados (com valores) e falhas do Drive. */
export function DiagnosticoBox({ doc, documentos, onTentarDrive }: Props) {
  const diag = diagnosticarDocumento(doc, duplicadoConfirmado(doc, documentos));
  const erroDrive = (doc as any).erroSincronizacao as string | undefined;
  const ok = !diag.erros.length && !erroDrive;

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${ok ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-300'}`}>
      <div className="flex items-start gap-3">
        {ok ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-sm text-slate-900">
            {diag.motivoEstoque ? `Estoque: ${diag.motivoEstoque}` : 'Lançado no estoque'}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {ok ? 'Nenhum erro identificado nesta nota.' : `${diag.erros.length} ponto(s) identificado(s). Nada impede a aprovação: o valor final da nota é preservado.`}
          </p>
        </div>
      </div>

      {diag.erros.length > 0 && (
        <ul className="space-y-1.5">
          {diag.erros.map((e, i) => (
            <li key={i} className={`text-xs rounded-lg px-3 py-2 border ${e.nivel === 'erro' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-white border-amber-200 text-amber-900'}`}>
              {e.mensagem}
            </li>
          ))}
        </ul>
      )}

      {erroDrive && (
        <div className="flex items-center justify-between gap-3 text-xs rounded-lg px-3 py-2 border bg-rose-50 border-rose-200 text-rose-800">
          <span className="flex items-center gap-2"><CloudOff className="w-4 h-4 shrink-0" /> {erroDrive}</span>
          {onTentarDrive && (
            <button type="button" onClick={onTentarDrive} className="shrink-0 inline-flex items-center gap-1 font-semibold underline">
              <RefreshCw className="w-3.5 h-3.5" /> Tentar de novo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
