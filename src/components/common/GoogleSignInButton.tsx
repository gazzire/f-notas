import React from 'react';
import { useGoogleDrive } from '../../context/GoogleDriveContext';
import { Loader2, HardDrive, CheckCircle2, ExternalLink, LogOut } from 'lucide-react';

interface GoogleSignInButtonProps {
  compact?: boolean;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ compact = false }) => {
  const { user, loginComGoogle, desconectarGoogle, isAutenticando, isConfigurandoDrive, estruturaDrive } =
    useGoogleDrive();

  if (user) {
    if (compact) {
      return (
        <div className="flex items-center gap-2">
          <div
            title={`Conectado: ${user.email} (Pasta F-NOTAS ativa)`}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-teal-50 border border-teal-200/80 text-teal-800 text-[11px] font-semibold"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <HardDrive className="w-3.5 h-3.5 text-teal-600" />
            <span className="hidden sm:inline">Drive F-NOTAS</span>
          </div>
          {estruturaDrive?.fNotasUrl && (
            <a
              href={estruturaDrive.fNotasUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1 text-slate-400 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition"
              title="Abrir pasta F-NOTAS no Google Drive"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      );
    }

    return (
      <div className="bg-white border border-teal-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Usuário'}
              className="w-10 h-10 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold text-sm">
              {user.email?.charAt(0).toUpperCase() || 'G'}
            </div>
          )}
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-900">{user.displayName || user.email}</span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3 h-3" /> Conectado ao Drive
              </span>
            </div>
            <p className="text-[11px] text-slate-500">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {estruturaDrive?.fNotasUrl && (
            <a
              href={estruturaDrive.fNotasUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 rounded-xl text-xs font-semibold transition"
            >
              <HardDrive className="w-3.5 h-3.5 text-teal-600" />
              <span>Abrir F-NOTAS</span>
              <ExternalLink className="w-3 h-3 text-teal-500" />
            </a>
          )}
          <button
            onClick={desconectarGoogle}
            className="flex items-center gap-1 px-3 py-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 rounded-xl text-xs font-medium transition"
            title="Desconectar conta Google"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    );
  }

  // Botão oficial Google Sign In
  return (
    <button
      type="button"
      onClick={loginComGoogle}
      disabled={isAutenticando || isConfigurandoDrive}
      className={`group relative inline-flex items-center justify-center gap-2.5 px-4 py-2 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl border border-slate-300 shadow-xs hover:shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
        compact ? 'py-1.5 px-3 text-[11px]' : 'py-2 px-4'
      }`}
    >
      {isAutenticando || isConfigurandoDrive ? (
        <Loader2 className="w-4 h-4 text-teal-600 animate-spin" />
      ) : (
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48">
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
      )}
      <span>{isConfigurandoDrive ? 'Criando pasta F-NOTAS...' : 'Conectar Google Drive'}</span>
    </button>
  );
};
