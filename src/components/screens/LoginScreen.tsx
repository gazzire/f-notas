import React from 'react';
import { useGoogleDrive } from '../../context/GoogleDriveContext';
import { Camera, HardDrive, Sparkles, CheckCircle2, ShieldCheck, Loader2, ArrowRight } from 'lucide-react';

interface LoginScreenProps {
  onContinuarSemLogin?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onContinuarSemLogin }) => {
  const { loginComGoogle, isAutenticando, isConfigurandoDrive, erroDrive } = useGoogleDrive();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Luz de fundo suave e moderna */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-gradient-to-b from-teal-500/15 via-teal-900/5 to-transparent blur-3xl pointer-events-none" />

      {/* Topo: Logo e Nome F-NOTAS */}
      <header className="relative z-10 p-6 flex items-center justify-between max-w-md mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center text-slate-950 shadow-lg shadow-teal-500/20 font-extrabold">
            <Camera className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-white block leading-none">
              F-NOTAS
            </span>
            <span className="text-[10px] font-semibold text-teal-400 tracking-wider uppercase">
              Gestão Fiscal & Drive
            </span>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
          IA + Drive
        </div>
      </header>

      {/* Conteúdo Principal Centralizado */}
      <main className="relative z-10 px-6 py-8 flex flex-col items-center text-center max-w-md mx-auto w-full my-auto">
        {/* Ícone de Destaque */}
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-3xl bg-slate-900 border border-teal-500/30 flex items-center justify-center text-teal-400 shadow-2xl shadow-teal-500/10">
            <Camera className="w-10 h-10 text-teal-400" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl bg-teal-500 flex items-center justify-center text-slate-950 shadow-md">
            <Sparkles className="w-4 h-4 text-slate-950" />
          </div>
        </div>

        {/* Título e Texto Auxiliar conforme especificação exata */}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
          Suas notas fiscais organizadas em um só lugar
        </h1>

        <p className="text-sm text-slate-400 mt-3 leading-relaxed max-w-xs">
          Fotografe, extraia os dados e organize suas notas fiscais com facilidade.
        </p>

        {/* Mensagem de Erro, se houver */}
        {erroDrive && (
          <div className="mt-5 w-full p-3.5 bg-rose-950/50 border border-rose-800/80 rounded-2xl text-xs text-rose-300 text-left animate-fade-in">
            <span className="font-bold block mb-0.5">Aviso de autenticação:</span>
            {erroDrive}
          </div>
        )}

        {/* Botão Principal: Entrar com Google */}
        <div className="w-full mt-8 space-y-3">
          <button
            type="button"
            onClick={loginComGoogle}
            disabled={isAutenticando || isConfigurandoDrive}
            className="w-full py-4 px-6 bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-900 rounded-2xl font-bold text-sm shadow-xl shadow-slate-950/50 flex items-center justify-center gap-3 transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed group"
          >
            {isAutenticando || isConfigurandoDrive ? (
              <>
                <Loader2 className="w-5 h-5 text-teal-600 animate-spin" />
                <span>
                  {isConfigurandoDrive ? 'Criando pasta F-NOTAS...' : 'Entrando com o Google...'}
                </span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48">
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
                <span className="text-slate-900 group-hover:text-black">
                  Entrar com Google
                </span>
              </>
            )}
          </button>

          {/* Opção Secundária: Modo Demonstração sem login imediato */}
          {onContinuarSemLogin && (
            <button
              type="button"
              onClick={onContinuarSemLogin}
              className="w-full py-3 px-4 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5 hover:bg-slate-900/60"
            >
              <span>Explorar painel de gestão (demonstração)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Selo de Integração Segura e Automática */}
        <div className="mt-8 pt-6 border-t border-slate-900 w-full space-y-2 text-left">
          <div className="flex items-start gap-2.5 text-[11px] text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <span>
              Ao entrar, criamos automaticamente a pasta <strong>F-NOTAS</strong> com subpastas <strong>IMAGENS</strong> e <strong>PLANILHAS</strong> no seu Google Drive.
            </span>
          </div>

          <div className="flex items-start gap-2.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <span>
              Autenticação oficial Google OAuth 2.0. Seus arquivos e dados permanecem 100% no seu próprio Drive.
            </span>
          </div>
        </div>
      </main>

      {/* Rodapé Discreto */}
      <footer className="relative z-10 p-4 text-center text-[11px] text-slate-600 border-t border-slate-900">
        F-NOTAS • Sistema inteligente de captura fiscal e arquivamento automatizado
      </footer>
    </div>
  );
};
