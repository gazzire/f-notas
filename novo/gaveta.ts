// A "gaveta" é onde os dados ficam além do aparelho. As telas e as contas não mudam com ela.
// Hoje existe só a da equipe (Supabase); a do Google Drive vai cumprir este mesmo contrato.
import { lerNota, type Leitura } from './lerNota';
import { sincronizar } from './nuvem';

export interface Gaveta {
  /** Envia o que está pendente no aparelho e traz o que mudou. */
  sincronizar(): Promise<void>;
  lerNota(foto: Blob): Promise<Leitura>;
}

const equipe: Gaveta = { sincronizar, lerNota };

export const gaveta: Gaveta = equipe;
