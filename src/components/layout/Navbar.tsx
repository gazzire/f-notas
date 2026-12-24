import React, { useState, useRef, useEffect } from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { useToast } from '../../context/ToastContext';
import {
  LayoutDashboard,
  ScanLine,
  CheckSquare,
  FileText,
  Boxes,
  BadgeDollarSign,
  Settings,
  ShieldCheck,
  Bell,
  X,
  ArrowRight,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Sparkles,
  Trash2
} from 'lucide-react';

interface NavbarProps {
  telaAtiva: string;
  onSelecionarTela: (tela: string, docId?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ telaAtiva, onSelecionarTela }) => {
  const { documentos, empresa, produtos } = useFiscal();
  const { historicoNotificacoes, limparTodos, marcarComoLida } = useToast();
  const [painelNotificacoesAberto, setPainelNotificacoesAberto] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const pendentesCount = documentos.filter((d) => d.statusConferencia === 'PENDENTE').length;
  const alertaEstoqueCount = produtos.filter((p) => p.controlarEstoque && p.estoqueAtual <= p.estoqueMinimo).length;
  const notificacoesNaoLidas = historicoNotificacoes.filter((n) => !n.lida).length;

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    const handleClickFora = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setPainelNotificacoesAberto(false);
      }
    };
    document.addEventListener('mousedown', handleClickFora);
    return () => document.removeEventListener('mousedown', handleClickFora);
  }, []);

  const itensNav = [
    { id: 'painel', label: 'Painel', icon: LayoutDashboard },
    { id: 'captura', label: 'Captura Fiscal', icon: ScanLine },
    {
      id: 'conferencia',
      label: 'Conferência',
      icon: CheckSquare,
      badge: pendentesCount > 0 ? pendentesCount : undefined,
      badgeColor: 'bg-amber-500 text-slate-950 font-bold',
    },
    { id: 'documentos', label: 'Documentos', icon: FileText },
    {
      id: 'produtos',
      label: 'Produtos & Estoque',
      icon: Boxes,
      badge: alertaEstoqueCount > 0 ? alertaEstoqueCount : undefined,
      badgeColor: 'bg-rose-500 text-white',
    },
    { id: 'financeiro', label: 'Financeiro', icon: BadgeDollarSign },
    { id: 'configuracoes', label: 'Configurações', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo e Nome da Aplicação */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-white tracking-tight text-base">FiscalFlow</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  ERP Fiscal
                </span>
              </div>
              <div className="text-[10px] text-slate-400 truncate max-w-[150px] sm:max-w-xs">
                {empresa.nomeFantasia || empresa.razaoSocial}
              </div>
            </div>
          </div>

          {/* Menus Desktop & Sino de Notificações */}
          <div className="flex items-center gap-2">
            <nav className="hidden lg:flex items-center gap-1">
              {itensNav.map((item) => {
                const Icon = item.icon;
                const ativo = telaAtiva === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelecionarTela(item.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition relative ${
                      ativo
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${ativo ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-0.5 ${item.badgeColor}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Central de Notificações Toast / Alertas */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setPainelNotificacoesAberto((prev) => !prev)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 transition relative"
                title="Central de Notificações & Alertas de IA"
              >
                <Bell className="w-5 h-5" />
                {(notificacoesNaoLidas > 0 || pendentesCount > 0) && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-slate-950 animate-pulse" />
                )}
              </button>

              {/* Dropdown de Notificações */}
              {painelNotificacoesAberto && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-fade-in">
                  <div className="p-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-emerald-400" />
                      <h4 className="font-bold text-white text-xs">Alertas de IA & Conferência</h4>
                    </div>
                    {historicoNotificacoes.length > 0 && (
                      <button
                        onClick={limparTodos}
                        className="text-[10px] text-slate-400 hover:text-rose-400 transition flex items-center gap-1"
                        title="Limpar histórico"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Limpar</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60 p-1">
                    {historicoNotificacoes.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        <Sparkles className="w-6 h-6 text-slate-600 mx-auto mb-1.5" />
                        <span>Nenhuma notificação recente.</span>
                      </div>
                    ) : (
                      historicoNotificacoes.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3 rounded-xl transition flex flex-col gap-1.5 ${
                            item.lida ? 'opacity-70 hover:opacity-100' : 'bg-slate-950/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {item.tipo === 'erro' && <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                              {item.tipo === 'aviso' && <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                              {item.tipo === 'sucesso' && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                              {item.tipo === 'info' && <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                              <span className="font-bold text-white text-xs">{item.titulo}</span>
                            </div>
                            <span className="text-[9px] text-slate-500 font-mono">
                              {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>

                          <p className="text-xs text-slate-300 leading-snug pl-5">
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
                                className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300"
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
          </div>
        </div>

        {/* Barra de Menus Mobile com Rolagem Horizontal */}
        <div className="flex lg:hidden items-center gap-1 overflow-x-auto py-2.5 border-t border-slate-900 scrollbar-none">
          {itensNav.map((item) => {
            const Icon = item.icon;
            const ativo = telaAtiva === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelecionarTela(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                  ativo
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white bg-slate-900/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`text-[9px] px-1 rounded-full font-bold ml-0.5 ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
