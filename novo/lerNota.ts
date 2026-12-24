export interface Leitura { loja?: string; valor?: number; data?: string; }

// Reduz a foto antes de enviar: sobe mais rápido e gasta menos.
async function reduzir(foto: Blob) {
  const img = await createImageBitmap(foto);
  const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
  const tela = document.createElement('canvas');
  tela.width = Math.round(img.width * escala);
  tela.height = Math.round(img.height * escala);
  tela.getContext('2d')!.drawImage(img, 0, 0, tela.width, tela.height);
  img.close();
  return tela.toDataURL('image/jpeg', 0.85).split(',')[1];
}

export async function lerNota(foto: Blob): Promise<Leitura> {
  const res = await fetch('/api/ler', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imagem: await reduzir(foto), tipo: 'image/jpeg' }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.erro || 'A leitura por IA não está disponível.');
  return j;
}
