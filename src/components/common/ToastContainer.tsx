import React from 'react';
import { useToast, ToastItem } from '../../context/ToastContext';
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Info,
  X,
  ArrowRight,
  Sparkles,
  FileClock
} from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removerToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full pointer-events-none px-3 sm:px-0">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onFechar={() => removerToast(toast.id)} />
      ))}
    </div>
  );
};

const ToastCard: React.FC<{ toast: ToastItem; onFechar: () => void }> = ({ toast, onFechar }) => {
  const getIcone = () => {
    switch (toast.tipo) {
      case 'erro':
        return <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />;
      case 'aviso':
        return <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />;
      case 'sucesso':
        return <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />;
      case 'info':
      default:
        return <Sparkles className="w-5 h-5 text-blue-400 shrink-0" />;
    }
  };

  const getEstiloBorda = () => {
    switch (toast.tipo) {
      case 'erro':
        return 'border-rose-500/40 bg-slate-900/95 shadow-rose-950/20';
      case 'aviso':
        return 'border-amber-500/40 bg-slate-900/95 shadow-amber-950/20';
      case 'sucesso':
        return 'border-emerald-500/40 bg-slate-900/95 shadow-emerald-950/20';
      case 'info':
      default:
        return 'border-blue-500/40 bg-slate-900/95 shadow-blue-950/20';
    }
  };

  return (
    <div
      className={`pointer-events-auto rounded-2xl border p-4 shadow-2xl backdrop-blur-md transition-all duration-300 transform translate-y-0 opacity-100 flex flex-col gap-2 relative overflow-hidden ${getEstiloBorda()}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5">{getIcone()}</div>
          <div className="space-y-0.5">
            <h4 className="font-bold text-white text-xs sm:text-sm tracking-tight">
              {toast.titulo}
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {toast.mensagem}
            </p>
          </div>
        </div>

        <button
          onClick={onFechar}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition shrink-0"
          title="Fechar notificação"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {toast.acaoTexto && toast.onAcao && (
        <div className="pt-1.5 flex justify-end">
          <button
            onClick={() => {
              toast.onAcao?.();
              onFechar();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-md transition"
          >
            <span>{toast.acaoTexto}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
