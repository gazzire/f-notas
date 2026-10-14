import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Inicialização segura do Firebase (evita inicialização duplicada)
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
];

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

// Força prompt de seleção de conta caso o usuário queira trocar de conta
provider.setCustomParameters({
  prompt: 'select_account',
});

// Cache em memória do token de acesso (NUNCA persistido em localStorage por segurança)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Mantém o token do Google Drive entre recarregamentos (válido ~1h, igual ao do Google)
const TOKEN_KEY = 'fnotas_gtoken';
const salvarToken = (t: string | null) => {
  try { t ? localStorage.setItem(TOKEN_KEY, JSON.stringify({ t, exp: Date.now() + 55 * 60 * 1000 })) : localStorage.removeItem(TOKEN_KEY); } catch {}
};
const lerToken = (): string | null => {
  try { const v = JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null'); return v && v.exp > Date.now() ? v.t : null; } catch { return null; }
};

export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (isSigningIn) return;
      // Usuário continua logado após F5; o token do Drive é reaproveitado se ainda válido
      cachedAccessToken = cachedAccessToken || lerToken();
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);

    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter o token de acesso do Google.');
    }

    cachedAccessToken = credential.accessToken;
    salvarToken(cachedAccessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Erro no login do Google:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return lerToken() || null;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
  if (!token) salvarToken(null);
};

export const logoutGoogle = async () => {
  salvarToken(null);
  await signOut(auth);
  cachedAccessToken = null;
};

export { auth };
