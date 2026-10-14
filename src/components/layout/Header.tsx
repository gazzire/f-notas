import React, { useState, useRef, useEffect } from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { useToast } from '../../context/ToastContext';
import { useGoogleDrive } from '../../context/GoogleDriveContext';
import {
  Bell,
  ChevronDown,
  Menu,
  Trash2,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Sparkles,
  ArrowRight,
  Camera,
  HardDrive,
  LogOut,
  ExternalLink
} from 'lucide-react';

interface HeaderProps {
  telaAtiva: string;
  onOpenMobileMenu: () => void;
  onSelecionarTela: (tela: string, docId?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  telaAtiva,
  onOpenMobileMenu,
  onSelecionarTela,
}) => {
  const { usuarioAtual, documentos } = useFiscal();
  const { historicoNotificacoes, limparTodos, marcarComoLida } = useToast();
  const { user: googleUser, estruturaDrive, desconectarGoogle, driveAtivo, loginComGoogle } = useGoogleDrive();

  const [painelNotificacoesAberto, setPainelNotificacoesAberto] = useState(false);
  const [menuUsuarioAberto, setMenuUsuarioAberto] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const usuarioRef = useRef<HTMLDivElement>(null);

  const pendentesCount = documentos.filter((d) => d.statusConferencia === 'PENDENTE').length;
  const notificacoesNaoLidas = historicoNotificacoes.filter((n) => !n.lida).length;

  useEffect(() => {
    const handleClickFora = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setPainelNotificacoesAberto(false);
      }
      if (usuarioRef.current && !usuarioRef.current.contains(e.target as Node)) {
        setMenuUsuarioAberto(false);
      }
    };
    document.addEventListener('mousedown', handleClickFora);
    return () => document.removeEventListener('mousedown', handleClickFora);
  }, []);

  const getBreadcrumb = () => {
    switch (telaAtiva) {
      case 'captura':
        return 'Fotografar nota fiscal';
      case 'painel':
        return 'Painel de gestão';
      case 'conferencia':
        return 'Conferência assistida';
      case 'documentos':
        return 'Notas fiscais';
      case 'produtos':
        return 'Produtos e estoque';
      case 'financeiro':
        return 'Financeiro';
      case 'configuracoes':
        return 'Configurações e Drive';
      default:
        return 'Gestão';
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200/90 h-16 px-4 sm:px-6 flex items-center justify-between">
      {/* Lado Esquerdo: Menu Hamburguer Mobile + Identificação da Tela */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <span className="font-bold text-slate-900 hidden sm:inline">F-NOTAS</span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="text-slate-800 font-semibold">{getBreadcrumb()}</span>
        </div>
      </div>

      {/* Lado Direito: Ações rápidas, Notificações e Perfil */}
      <div className="flex items-center gap-2.5">
        {/* Botão Rápido de Fotografar (visível no desktop quando em outras telas) */}
        {telaAtiva !== 'captura' && (
          <button
            type="button"
            onClick={() => onSelecionarTela('captura')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Fotografar Nota</span>
          </button>
        )}

        {/* Status discreto do Google Drive nos bastidores */}
        {googleUser && !driveAtivo && (
          <button
            type="button"
            onClick={() => loginComGoogle()}
            title="A conexão com o Google Drive expira a cada hora por segurança. Toque para reconectar."
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            <HardDrive className="w-3.5 h-3.5" />
            <span>Drive desconectado · Reconectar</span>
          </button>
        )}
        {googleUser && driveAtivo && (
          <div
            title={`Conectado: ${googleUser.email} (F-NOTAS ativo)`}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-600 text-[11px] font-medium"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <HardDrive className="w-3.5 h-3.5 text-teal-600" />
            <span>Drive conectado</span>
          </div>
        )}

        {/* Notificações Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setPainelNotificacoesAberto((prev) => !prev)}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition relative"
            title="Notificações e Alertas"
          >
            <Bell className="w-4 h-4" />
            {(notificacoesNaoLidas > 0 || pendentesCount > 0) && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
            )}
          </button>

          {painelNotificacoesAberto && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50 animate-fade-in">
              <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-teal-600" />
                  <h4 className="font-bold text-slate-900 text-xs">Alertas de Conferência</h4>
                </div>
                {historicoNotificacoes.length > 0 && (
                  <button
                    onClick={limparTodos}
                    className="text-[10px] text-slate-500 hover:text-rose-600 transition flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 p-1">
                {historicoNotificacoes.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    <Sparkles className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                    <span>Nenhum alerta recente.</span>
                  </div>
                ) : (
                  historicoNotificacoes.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl transition flex flex-col gap-1.5 ${
                        item.lida ? 'opacity-60 hover:opacity-100' : 'bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {item.tipo === 'erro' && <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                          {item.tipo === 'aviso' && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                          {item.tipo === 'sucesso' && <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                          {item.tipo === 'info' && <Sparkles className="w-3.5 h-3.5 text-teal-500 shrink-0" />}
                          <span className="font-bold text-slate-900 text-xs">{item.titulo}</span>
                        </div>
                        <span className="text-[9px] text-slate-400 font-mono">
                          {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-snug pl-5">
                        {item.mensagem}
                      </p>

                      {item.acaoTexto && (
                        <div className="pt-1 pl-5">
                          <button
                            onClick={() => {
                              marcarComoLida(item.id);
                              item.onAcao?.();
                              setPainelNotificacoesAberto(false);
                            }}
                            className="flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800"
                          >
                            <span>{item.acaoTexto}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Perfil do Usuário com Dropdown */}
        <div className="relative" ref={usuarioRef}>
          <button
            type="button"
            onClick={() => setMenuUsuarioAberto((prev) => !prev)}
            className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-xl hover:bg-slate-100 transition"
          >
            {googleUser?.photoURL ? (
              <img
                src={googleUser.photoURL}
                alt=""
                className="w-7 h-7 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">
                {googleUser?.email?.charAt(0).toUpperCase() || 'FN'}
              </div>
            )}
            <span className="hidden sm:inline-block text-xs font-semibold text-slate-800">
              {googleUser?.displayName || usuarioAtual.nome || 'Usuário'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {menuUsuarioAberto && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50 animate-fade-in p-1 text-xs">
              <div className="p-3 border-b border-slate-100">
                <p className="font-bold text-slate-900 truncate">
                  {googleUser?.displayName || usuarioAtual.nome || 'F-NOTAS'}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {googleUser?.email || 'gazzire@gmail.com'}
                </p>
              </div>

              {estruturaDrive?.fNotasUrl && (
                <a
                  href={estruturaDrive.fNotasUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 text-slate-700 font-medium"
                >
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-teal-600" />
                    <span>Pasta F-NOTAS</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
              )}

              {googleUser && (
                <button
                  type="button"
                  onClick={() => {
                    desconectarGoogle();
                    setMenuUsuarioAberto(false);
                  }}
                  className="w-full flex items-center gap-2 p-2.5 rounded-xl hover:bg-rose-50 text-rose-600 font-medium transition text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sair da conta Google</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
