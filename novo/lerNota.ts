import { supabase } from './nuvem';

export interface ItemLido { texto: string; quantidade?: number; unidade?: string; total?: number; }
export interface Leitura { loja?: string; valor?: number; data?: string; itens?: ItemLido[]; }

// Reduz a foto: ocupa bem menos espaço, sobe mais rápido e gasta menos IA.
export async function reduzir(foto: Blob) {
  const img = await createImageBitmap(foto);
  const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
  const tela = document.createElement('canvas');
  tela.width = Math.round(img.width * escala);
  tela.height = Math.round(img.height * escala);
  tela.getContext('2d')!.drawImage(img, 0, 0, tela.width, tela.height);
  img.close();
  const menor = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/jpeg', 0.8));
  return menor && menor.size < foto.size ? menor : foto;
}

const base64 = (b: Blob) => new Promise<string>((ok, erro) => {
  const leitor = new FileReader();
  leitor.onload = () => ok(String(leitor.result).split(',')[1]);
  leitor.onerror = () => erro(leitor.error);
  leitor.readAsDataURL(b);
});

export async function lerNota(foto: Blob): Promise<Leitura> {
  const { data: sessao } = await supabase.auth.getSession();
  if (!sessao.session) throw new Error('Entre com o Google para a IA ler. Ou digite os dados.');
  const { data, error } = await supabase.functions.invoke('ler-nota', { body: { imagem: await base64(foto), tipo: foto.type || 'image/jpeg' } });
  if (error) {
    const corpo = await error.context?.json?.().catch(() => null);
    throw new Error(corpo?.erro || 'A leitura por IA não está disponível. Digite os dados.');
  }
  return data;
}
