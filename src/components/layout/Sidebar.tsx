import React from 'react';
import { useFiscal } from '../../context/FiscalContext';
import {
  LayoutGrid,
  Camera,
  FileText,
  Package,
  Wallet,
  Settings,
  X,
  HardDrive,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { useGoogleDrive } from '../../context/GoogleDriveContext';

interface SidebarProps {
  telaAtiva: string;
  onSelecionarTela: (tela: string) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  telaAtiva,
  onSelecionarTela,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  const { empresa, documentos, produtos } = useFiscal();
  const { estruturaDrive, user: googleUser } = useGoogleDrive();

  const pendentesCount = documentos.filter((d) => d.statusConferencia === 'PENDENTE').length;
  const alertaEstoqueCount = produtos.filter((p) => p.controlarEstoque && p.estoqueAtual <= p.estoqueMinimo).length;

  const navItems = [
    {
      id: 'captura',
      label: 'Fotografar nota fiscal',
      icon: Camera,
      destacado: true,
    },
    { id: 'painel', label: 'Painel de gestão', icon: LayoutGrid },
    {
      id: 'documentos',
      label: 'Notas fiscais',
      icon: FileText,
      badge: pendentesCount > 0 ? pendentesCount : undefined,
    },
    {
      id: 'produtos',
      label: 'Produtos e estoque',
      icon: Package,
      badge: alertaEstoqueCount > 0 ? alertaEstoqueCount : undefined,
    },
    { id: 'financeiro', label: 'Financeiro', icon: Wallet },
    { id: 'configuracoes', label: 'Configurações e Drive', icon: Settings },
  ];

  const handleItemClick = (id: string) => {
    onSelecionarTela(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-slate-200/90 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Header com Logo e Nome F-NOTAS */}
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-teal-600 flex items-center justify-center text-white shadow-md shadow-teal-600/20">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900 leading-none block">
                F-NOTAS
              </span>
              <span className="text-[10px] font-semibold text-teal-700 tracking-wider uppercase">
                Gestão Fiscal
              </span>
            </div>
          </div>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Card da Empresa Ativa */}
        <div className="px-4 mb-3">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
            <h4 className="font-bold text-slate-900 text-xs tracking-tight">
              {empresa.nomeFantasia || 'Mercado Casa Aurora'}
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
              Plano Essencial • {empresa.cidade || 'São Paulo'}
            </p>
          </div>
        </div>

        {/* Menu de Navegação Vertical */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isAtivo =
              telaAtiva === item.id ||
              (item.id === 'documentos' && telaAtiva === 'conferencia');

            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                  item.destacado && !isAtivo
                    ? 'bg-teal-50/50 text-teal-800 hover:bg-teal-100/70 font-semibold border border-teal-200/50'
                    : isAtivo
                    ? 'bg-teal-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isAtivo
                        ? 'text-white'
                        : item.destacado
                        ? 'text-teal-700'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      isAtivo
                        ? 'bg-white/20 text-white'
                        : item.id === 'documentos'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Rodapé da Sidebar: Integração Silenciosa do Google Drive */}
        <div className="p-4 border-t border-slate-100 flex flex-col gap-2">
          {googleUser && estruturaDrive?.fNotasUrl ? (
            <a
              href={estruturaDrive.fNotasUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 text-[11px] font-semibold hover:bg-slate-100 transition"
              title="Abrir pasta F-NOTAS no Google Drive"
            >
              <div className="flex items-center gap-1.5 truncate">
                <HardDrive className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span className="truncate">Pasta F-NOTAS no Drive</span>
              </div>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </a>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 p-1">
              <HardDrive className="w-3.5 h-3.5 text-slate-400" />
              <span>Sincronização Drive Ativa</span>
            </div>
          )}

          <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
            <span>F-NOTAS v2.5</span>
            <span className="flex items-center gap-1 text-teal-700 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Online
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
