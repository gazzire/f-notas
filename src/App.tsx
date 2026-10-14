/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { FiscalProvider, useFiscal } from './context/FiscalContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { ToastContainer } from './components/common/ToastContainer';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { CapturaScreen } from './components/screens/CapturaScreen';
import { ConferenciaScreen } from './components/screens/ConferenciaScreen';
import { DocumentosScreen } from './components/screens/DocumentosScreen';
import { ProdutosEstoqueScreen } from './components/screens/ProdutosEstoqueScreen';
import { FinanceiroScreen } from './components/screens/FinanceiroScreen';
import { ConfiguracoesScreen } from './components/screens/ConfiguracoesScreen';
import { LoginScreen } from './components/screens/LoginScreen';

import { GoogleDriveProvider, useGoogleDrive } from './context/GoogleDriveContext';

function AppContent() {
  const { user: googleUser, isAutenticando } = useGoogleDrive();
  const [modoDemonstracao, setModoDemonstracao] = useState(false);

  // No mobile, a tela inicial padrão é a de captura/fotografia!
  const [telaAtiva, setTelaAtiva] = useState<string>(() => {
    return window.innerWidth < 768 ? 'captura' : 'captura';
  });
  const [documentoSelecionadoId, setDocumentoSelecionadoId] = useState<string | null>('doc-seed-1847');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { documentos, carregarDemo, limparDemoSeAtivo, setUsuarioAtual } = useFiscal();

  // Ao entrar com Google: remove dados de demonstração e usa o nome real do usuário.
  useEffect(() => {
    if (!googleUser) return;
    limparDemoSeAtivo();
    setModoDemonstracao(false);
    setUsuarioAtual((u) => ({ ...u, id: googleUser.uid, nome: googleUser.displayName || u.nome, email: googleUser.email || u.email, perfil: 'ADMIN', cargo: 'Administrador' }));
  }, [googleUser]);
  const { adicionarToast } = useToast();
  const notificouPendentesRef = useRef(false);

  const navegarParaConferencia = (docId: string) => {
    setDocumentoSelecionadoId(docId);
    setTelaAtiva('conferencia');
  };

  const navegarPara = (tela: string, docId?: string) => {
    if (docId) {
      setDocumentoSelecionadoId(docId);
    }
    setTelaAtiva(tela);
  };

  // Alerta Proativo Inicial de Documentos Pendentes de Conferência
  useEffect(() => {
    if (!googleUser && !modoDemonstracao) return;
    if (notificouPendentesRef.current) return;
    const docsPendentes = documentos.filter((d) => d.statusConferencia === 'PENDENTE');
    if (docsPendentes.length > 0) {
      notificouPendentesRef.current = true;
      const primeiroDoc = docsPendentes.find((d) => d.id === 'doc-seed-1847') || docsPendentes[0];

      adicionarToast({
        tipo: 'aviso',
        titulo: 'Revise antes de confirmar',
        mensagem: `${primeiroDoc.tipo} nº ${primeiroDoc.numero} (${primeiroDoc.emitente.razaoSocial}): Há inconsistências detectadas para conferência.`,
        documentoId: primeiroDoc.id,
        acaoTexto: 'Conferir',
        onAcao: () => navegarParaConferencia(primeiroDoc.id),
        duracao: 10000,
      });
    }
  }, [documentos, adicionarToast, googleUser, modoDemonstracao]);

  // Se o usuário não estiver autenticado e não optou pelo modo demo:
  // Apresenta a Primeira Tela: Login com Google
  if (!googleUser && !modoDemonstracao) {
    return (
      <>
        <LoginScreen onContinuarSemLogin={() => { carregarDemo(); setModoDemonstracao(true); }} />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Sidebar Lateral Esquerda Fixa (Desktop) */}
      <Sidebar
        telaAtiva={telaAtiva}
        onSelecionarTela={(t) => navegarPara(t)}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Área Principal de Conteúdo */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Header
          telaAtiva={telaAtiva}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSelecionarTela={(t, docId) => navegarPara(t, docId)}
        />

        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full mb-16 lg:mb-0">
          {telaAtiva === 'captura' && (
            <CapturaScreen
              onIrParaConferencia={navegarParaConferencia}
              onIrParaGestao={() => setTelaAtiva('painel')}
            />
          )}

          {telaAtiva === 'painel' && <DashboardScreen onNavegarPara={navegarPara} />}

          {telaAtiva === 'conferencia' && (
            <ConferenciaScreen
              documentoId={documentoSelecionadoId}
              onVoltarParaDocumentos={() => setTelaAtiva('documentos')}
              onSelecionarOutroDoc={(id) => setDocumentoSelecionadoId(id)}
            />
          )}

          {telaAtiva === 'documentos' && (
            <DocumentosScreen onAbrirConferencia={navegarParaConferencia} />
          )}

          {telaAtiva === 'produtos' && <ProdutosEstoqueScreen />}

          {telaAtiva === 'financeiro' && <FinanceiroScreen />}

          {telaAtiva === 'configuracoes' && <ConfiguracoesScreen />}
        </main>

        <footer className="border-t border-slate-200/80 bg-white py-4 px-6 text-center text-xs text-slate-400 hidden lg:block">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>
              F-NOTAS • Captura fiscal inteligente e arquivamento automatizado no Google Drive
            </span>
            <span className="text-[11px] text-slate-400">
              Mercado Casa Aurora • Conectado
            </span>
          </div>
        </footer>
      </div>

      {/* Navegação Inferior para Smartphones (Mobile First) */}
      <BottomNav telaAtiva={telaAtiva} onSelecionarTela={(t) => navegarPara(t)} />

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <FiscalProvider>
      <ToastProvider>
        <GoogleDriveProvider>
          <AppContent />
        </GoogleDriveProvider>
      </ToastProvider>
    </FiscalProvider>
  );
}
