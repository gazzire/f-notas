import React from 'react';
import { Camera, FileText, LayoutGrid, CheckSquare } from 'lucide-react';
import { useFiscal } from '../../context/FiscalContext';

interface BottomNavProps {
  telaAtiva: string;
  onSelecionarTela: (tela: string) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ telaAtiva, onSelecionarTela }) => {
  const { documentos } = useFiscal();
  const pendentesCount = documentos.filter((d) => d.statusConferencia === 'PENDENTE').length;

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-3 py-2 flex items-center justify-around shadow-lg">
      {/* Botão: Painel / Gestão */}
      <button
        type="button"
        onClick={() => onSelecionarTela('painel')}
        className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
          telaAtiva === 'painel' ? 'text-teal-700 font-bold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <LayoutGrid className="w-5 h-5" />
        <span className="text-[10px]">Gestão</span>
      </button>

      {/* BOTÃO CENTRAL DESTACADO: FOTOGRAFAR (AO ALCANCE DO POLEGAR) */}
      <button
        type="button"
        onClick={() => onSelecionarTela('captura')}
        className={`flex flex-col items-center -mt-5 transition group`}
      >
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
            telaAtiva === 'captura'
              ? 'bg-teal-600 text-white ring-4 ring-teal-100 shadow-teal-600/30'
              : 'bg-slate-900 text-teal-400 hover:bg-teal-600 hover:text-white shadow-slate-900/30'
          }`}
        >
          <Camera className="w-7 h-7" />
        </div>
        <span
          className={`text-[10px] mt-1 font-bold ${
            telaAtiva === 'captura' ? 'text-teal-700' : 'text-slate-700'
          }`}
        >
          Fotografar
        </span>
      </button>

      {/* Botão: Conferência / Documentos */}
      <button
        type="button"
        onClick={() => onSelecionarTela('documentos')}
        className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition relative ${
          telaAtiva === 'documentos' || telaAtiva === 'conferencia'
            ? 'text-teal-700 font-bold'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div className="relative">
          <FileText className="w-5 h-5" />
          {pendentesCount > 0 && (
            <span className="absolute -top-1 -right-2 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white">
              {pendentesCount}
            </span>
          )}
        </div>
        <span className="text-[10px]">Notas Fiscais</span>
      </button>
    </nav>
  );
};
