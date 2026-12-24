import { useState } from 'react';
import { entrarComGoogle, supabase } from './nuvem';

export function Conta({ email, estado, aoSincronizar }: { email?: string; estado: string; aoSincronizar: () => void }) {
  const [aviso, setAviso] = useState('');

  if (email) return (
    <section>
      <p className="dica">Você entrou como <b>{email}</b></p>
      <p className="dica" role="status">{estado}</p>
      <button className="grande" onClick={aoSincronizar}>Sincronizar agora</button>
      <button className="fraco" onClick={() => supabase.auth.signOut()}>Sair</button>
    </section>
  );

  return (
    <section>
      <p className="dica">Entre para ver as mesmas notas no celular e no computador.</p>
      <button className="grande" onClick={() => entrarComGoogle().catch(() => setAviso('Não deu para abrir o Google. Verifique a internet.'))}>Entrar com Google</button>
      {aviso && <p className="dica" role="status">{aviso}</p>}
    </section>
  );
}
