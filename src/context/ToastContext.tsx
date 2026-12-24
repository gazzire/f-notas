import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

export type TipoToast = 'info' | 'aviso' | 'erro' | 'sucesso';

export interface ToastItem {
  id: string;
  tipo: TipoToast;
  titulo: string;
  mensagem: string;
  documentoId?: string;
  acaoTexto?: string;
  onAcao?: () => void;
  duracao?: number; // ms (0 para persistente até fechar)
  timestamp: string;
  lida?: boolean;
}

interface ToastContextType {
  toasts: ToastItem[];
  historicoNotificacoes: ToastItem[];
  adicionarToast: (toast: Omit<ToastItem, 'id' | 'timestamp'>) => string;
  removerToast: (id: string) => void;
  limparTodos: () => void;
  marcarComoLida: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [historicoNotificacoes, setHistoricoNotificacoes] = useState<ToastItem[]>(() => {
    const salvo = localStorage.getItem('fiscalflow_notificacoes_v1');
    return salvo ? JSON.parse(salvo) : [];
  });

  useEffect(() => {
    localStorage.setItem('fiscalflow_notificacoes_v1', JSON.stringify(historicoNotificacoes.slice(0, 30)));
  }, [historicoNotificacoes]);

  const removerToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const adicionarToast = useCallback(
    (novo: Omit<ToastItem, 'id' | 'timestamp'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const timestamp = new Date().toISOString();
      const item: ToastItem = {
        ...novo,
        id,
        timestamp,
        duracao: novo.duracao ?? (novo.tipo === 'erro' || novo.tipo === 'aviso' ? 8000 : 5000),
      };

      setToasts((prev) => [item, ...prev]);
      setHistoricoNotificacoes((prev) => [item, ...prev]);

      if (item.duracao && item.duracao > 0) {
        setTimeout(() => {
          removerToast(id);
        }, item.duracao);
      }

      return id;
    },
    [removerToast]
  );

  const limparTodos = useCallback(() => {
    setToasts([]);
  }, []);

  const marcarComoLida = useCallback((id: string) => {
    setHistoricoNotificacoes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, lida: true } : n))
    );
  }, []);

  return (
    <ToastContext.Provider
      value={{
        toasts,
        historicoNotificacoes,
        adicionarToast,
        removerToast,
        limparTodos,
        marcarComoLida,
      }}
    >
      {children}
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast deve ser usado dentro de um ToastProvider');
  }
  return ctx;
}
