import { useState } from 'react';
import { supabase } from './nuvem';

const traduzir = (m: string) =>
  /invalid login/i.test(m) ? 'E-mail ou senha não conferem.'
  : /not confirmed/i.test(m) ? 'Falta confirmar o e-mail: abra a mensagem que enviamos.'
  : /already registered/i.test(m) ? 'Este e-mail já tem conta. Toque em Entrar.'
  : /at least|weak/i.test(m) ? 'Use uma senha com 8 letras ou números, ou mais.'
  : /rate limit|too many/i.test(m) ? 'Muitas tentativas. Espere alguns minutos.'
  : 'Não deu certo. Verifique a internet e tente de novo.';

export function Conta({ email, estado, aoSincronizar }: { email?: string; estado: string; aoSincronizar: () => void }) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [aviso, setAviso] = useState('');

  if (email) return (
    <section>
      <p className="dica">Você entrou como <b>{email}</b></p>
      <p className="dica" role="status">{estado}</p>
      <button className="grande" onClick={aoSincronizar}>Sincronizar agora</button>
      <button className="fraco" onClick={() => supabase.auth.signOut()}>Sair</button>
    </section>
  );

  async function entrar(criar: boolean) {
    setAviso('Um instante…');
    const dados = { email: usuario.trim(), password: senha };
    const r = criar ? await supabase.auth.signUp(dados) : await supabase.auth.signInWithPassword(dados);
    if (r.error) setAviso(traduzir(r.error.message));
    else setAviso(criar && !r.data.session ? 'Conta criada. Abra o e-mail, confirme e depois toque em Entrar.' : '');
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); entrar(false); }}>
      <p className="dica">Entre para ver as mesmas notas no celular e no computador.</p>
      <label>E-mail<input type="email" autoComplete="email" required value={usuario} onChange={(e) => setUsuario(e.target.value)} /></label>
      <label>Senha<input type="password" autoComplete="current-password" required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} /></label>
      {aviso && <p className="dica" role="status">{aviso}</p>}
      <button className="grande">Entrar</button>
      <button type="button" className="fraco" onClick={(e) => e.currentTarget.form!.reportValidity() && entrar(true)}>Criar minha conta</button>
    </form>
  );
}
