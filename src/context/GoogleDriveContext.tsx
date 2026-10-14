import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';
import {
  googleSignIn,
  logoutGoogle,
  initAuth,
  getAccessToken,
  setCachedAccessToken,
} from '../services/googleAuth';
import {
  EstruturaFNotas,
  inicializarEstruturaFNotas,
  registrarMovimentosNaPlanilha,
  sincronizarDocumentoComDrive,
} from '../services/googleDriveService';
import { DocumentoFiscal } from '../types';
import { useToast } from './ToastContext';
import { useFiscal } from './FiscalContext';

interface GoogleDriveContextType {
  user: User | null;
  accessToken: string | null;
  estruturaDrive: EstruturaFNotas | null;
  isAutenticando: boolean;
  isConfigurandoDrive: boolean;
  isSincronizando: boolean;
  erroDrive: string | null;
  loginComGoogle: () => Promise<void>;
  desconectarGoogle: () => Promise<void>;
  sincronizarDocumento: (doc: DocumentoFiscal) => Promise<boolean>;
  sincronizarTodos: (docs?: DocumentoFiscal[]) => Promise<number>;
  sincronizarEstoque: (doc: DocumentoFiscal, movimentos: any[]) => Promise<boolean>;
}

const GoogleDriveContext = createContext<GoogleDriveContextType | null>(null);

export const GoogleDriveProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [estruturaDrive, setEstruturaDrive] = useState<EstruturaFNotas | null>(() => {
    const salvo = localStorage.getItem('fiscalflow_fnotas_metadata_v2');
    return salvo ? JSON.parse(salvo) : null;
  });
  const [isAutenticando, setIsAutenticando] = useState(false);
  const [isConfigurandoDrive, setIsConfigurandoDrive] = useState(false);
  const [isSincronizando, setIsSincronizando] = useState(false);
  const [erroDrive, setErroDrive] = useState<string | null>(null);

  const { adicionarToast } = useToast();
  const { atualizarDocumento, documentos } = useFiscal();

  // Salvar metadados da estrutura (IDs e links públicos das pastas, SEM tokens)
  useEffect(() => {
    if (estruturaDrive) {
      localStorage.setItem('fiscalflow_fnotas_metadata_v2', JSON.stringify(estruturaDrive));
    }
  }, [estruturaDrive]);

  // Listener do estado de autenticação do Firebase
  useEffect(() => {
    const unsubscribe = initAuth(
      async (firebaseUser, token) => {
        setUser(firebaseUser);
        setAccessToken(token);
        setCachedAccessToken(token);

        // Se ainda não tiver inicializado a estrutura no Drive, inicializa agora
        if (!estruturaDrive && token) {
          try {
            setIsConfigurandoDrive(true);
            const estrutura = await inicializarEstruturaFNotas(token);
            setEstruturaDrive(estrutura);
            setIsConfigurandoDrive(false);
          } catch (err: any) {
            console.error('Erro ao verificar estrutura F-NOTAS:', err);
            setIsConfigurandoDrive(false);
          }
        }
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setCachedAccessToken(null);
      }
    );

    return () => unsubscribe();
  }, []);

  const loginComGoogle = useCallback(async () => {
    setIsAutenticando(true);
    setErroDrive(null);
    try {
      const authResult = await googleSignIn();
      if (!authResult) throw new Error('Falha no login com o Google.');

      setUser(authResult.user);
      setAccessToken(authResult.accessToken);

      setIsConfigurandoDrive(true);
      adicionarToast({
        tipo: 'info',
        titulo: 'Conectando ao Google Drive',
        mensagem: 'Criando e organizando a estrutura F-NOTAS (IMAGENS e PLANILHAS)...',
      });

      const estrutura = await inicializarEstruturaFNotas(authResult.accessToken);
      setEstruturaDrive(estrutura);
      setIsConfigurandoDrive(false);

      adicionarToast({
        tipo: 'sucesso',
        titulo: 'Google Drive Conectado',
        mensagem: 'Pasta F-NOTAS configurada com subpastas IMAGENS e PLANILHAS prontas para arquivamento!',
        acaoTexto: 'Abrir Pasta',
        onAcao: () => window.open(estrutura.fNotasUrl, '_blank'),
      });
    } catch (err: any) {
      console.error('Erro no fluxo de login Google Drive:', err);
      setErroDrive(err?.message || 'Falha ao conectar com o Google Drive.');
      setIsConfigurandoDrive(false);
      adicionarToast({
        tipo: 'erro',
        titulo: 'Erro no Google Drive',
        mensagem: err?.message || 'Não foi possível autorizar o acesso ao Google Drive.',
      });
    } finally {
      setIsAutenticando(false);
    }
  }, [adicionarToast]);

  const desconectarGoogle = useCallback(async () => {
    try {
      await logoutGoogle();
      setUser(null);
      setAccessToken(null);
      setEstruturaDrive(null);
      localStorage.removeItem('fiscalflow_fnotas_metadata_v2');
      adicionarToast({
        tipo: 'info',
        titulo: 'Google Desconectado',
        mensagem: 'Conta Google e integração com Drive desconectadas com sucesso.',
      });
    } catch (err: any) {
      console.error('Erro ao desconectar Google:', err);
    }
  }, [adicionarToast]);

  const sincronizarDocumento = useCallback(
    async (doc: DocumentoFiscal): Promise<boolean> => {
      // Já arquivada no Drive: não sobe a foto de novo nem repete a linha na planilha
      if (doc.driveSincronizado && doc.driveFileId) return true;
      let token = await getAccessToken();
      if (!token) {
        token = await getAccessToken();
      }

      if (!token || !user) {
        adicionarToast({
          tipo: 'aviso',
          titulo: 'Google Drive Não Conectado',
          mensagem: 'Faça login com sua conta Google para sincronizar os arquivos na pasta F-NOTAS.',
          acaoTexto: 'Conectar',
          onAcao: loginComGoogle,
        });
        return false;
      }

      let estruturaAtual = estruturaDrive;
      if (!estruturaAtual) {
        try {
          estruturaAtual = await inicializarEstruturaFNotas(token);
          setEstruturaDrive(estruturaAtual);
        } catch (err: any) {
          adicionarToast({
            tipo: 'erro',
            titulo: 'Falha no Drive',
            mensagem: 'Não foi possível localizar ou criar a pasta F-NOTAS no Google Drive.',
          });
          return false;
        }
      }

      setIsSincronizando(true);
      try {
        const resultado = await sincronizarDocumentoComDrive(token, estruturaAtual, doc);

        // Atualizar documento local com links do Google Drive
        atualizarDocumento(doc.id, {
          driveFileId: resultado.driveFileId,
          driveFileUrl: resultado.driveFileUrl,
          driveSincronizado: true,
          driveSincronizadoEm: new Date().toISOString(),
        });

        adicionarToast({
          tipo: 'sucesso',
          titulo: 'Documento Salvo no Drive',
          mensagem: `${doc.tipo} nº ${doc.numero} salva em F-NOTAS/IMAGENS e registrada em F-NOTAS/PLANILHAS.`,
          acaoTexto: 'Ver Arquivo',
          onAcao: () => window.open(resultado.driveFileUrl, '_blank'),
        });

        setIsSincronizando(false);
        return true;
      } catch (err: any) {
        console.error('Erro ao sincronizar documento com Google Drive:', err);
        setIsSincronizando(false);
        adicionarToast({
          tipo: 'erro',
          titulo: 'Erro ao Salvar no Drive',
          mensagem: err?.message || 'Falha ao enviar arquivo ou atualizar planilha.',
        });
        return false;
      }
    },
    [accessToken, user, estruturaDrive, atualizarDocumento, adicionarToast, loginComGoogle]
  );

  const sincronizarTodos = useCallback(
    async (docsAlvo?: DocumentoFiscal[]): Promise<number> => {
      const lista = docsAlvo || documentos;
      const pendentesSync = lista.filter((d) => !d.driveSincronizado);

      if (pendentesSync.length === 0) {
        adicionarToast({
          tipo: 'info',
          titulo: 'Tudo Sincronizado',
          mensagem: 'Todos os documentos fiscais já estão arquivados na pasta F-NOTAS do Google Drive.',
        });
        return 0;
      }

      let token = await getAccessToken();
      if (!token) token = await getAccessToken();

      if (!token || !user) {
        adicionarToast({
          tipo: 'aviso',
          titulo: 'Login com Google Necessário',
          mensagem: 'Conecte sua conta Google para iniciar a sincronização em lote.',
          acaoTexto: 'Conectar',
          onAcao: loginComGoogle,
        });
        return 0;
      }

      setIsSincronizando(true);
      let sincronizados = 0;

      for (const doc of pendentesSync) {
        try {
          const sucesso = await sincronizarDocumento(doc);
          if (sucesso) sincronizados++;
        } catch (err) {
          console.error(`Falha ao sincronizar doc ${doc.numero}:`, err);
        }
      }

      setIsSincronizando(false);
      adicionarToast({
        tipo: 'sucesso',
        titulo: 'Sincronização em Lote Concluída',
        mensagem: `${sincronizados} documento(s) arquivado(s) em F-NOTAS/IMAGENS e registrados na planilha.`,
      });

      return sincronizados;
    },
    [documentos, accessToken, user, loginComGoogle, sincronizarDocumento, adicionarToast]
  );

  const sincronizarEstoque = useCallback(
    async (doc: DocumentoFiscal, movimentos: any[]): Promise<boolean> => {
      if (!movimentos.length) return true;
      const token = await getAccessToken();
      if (!token || !user) return false;
      try {
        let estrutura = estruturaDrive;
        if (!estrutura?.estoqueId) {
          estrutura = await inicializarEstruturaFNotas(token);
          setEstruturaDrive(estrutura);
        }
        await registrarMovimentosNaPlanilha(token, estrutura!.estoqueId!, doc, movimentos);
        adicionarToast({ tipo: 'sucesso', titulo: 'Estoque atualizado no Drive', mensagem: `${movimentos.length} movimentação(ões) registradas na planilha de Estoque.` });
        return true;
      } catch (err: any) {
        adicionarToast({ tipo: 'erro', titulo: 'Erro na planilha de Estoque', mensagem: err?.message || 'Falha ao registrar movimentações.' });
        return false;
      }
    },
    [accessToken, user, estruturaDrive, adicionarToast]
  );

  return (
    <GoogleDriveContext.Provider
      value={{
        user,
        accessToken,
        estruturaDrive,
        isAutenticando,
        isConfigurandoDrive,
        isSincronizando,
        erroDrive,
        loginComGoogle,
        desconectarGoogle,
        sincronizarDocumento,
        sincronizarEstoque,
        sincronizarTodos,
      }}
    >
      {children}
    </GoogleDriveContext.Provider>
  );
};

export function useGoogleDrive() {
  const ctx = useContext(GoogleDriveContext);
  if (!ctx) {
    throw new Error('useGoogleDrive deve ser usado dentro de um GoogleDriveProvider');
  }
  return ctx;
}
