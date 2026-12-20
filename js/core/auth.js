/**
 * auth.js — 🔐 PLAY ON 3D 간편 실시간 대결 로그인 (playon-academy Firebase Auth)
 *
 * · 우리 생태계(플레이온·영고·말문클릭·PLAY ON 3D)가 이미 쓰는 playon-academy Firebase 프로젝트의
 *   Authentication 을 그대로 씁니다. (새 계정 체계를 만들지 않음)
 * · 이메일/비밀번호 로그인·회원가입은 Firebase Auth REST(identitytoolkit)로 가볍게 처리합니다(추가 용량 0KB).
 *   → 방 만들기·입장·점수 쓰기는 Firestore 보안 규칙(signedIn())을 통과해야 하므로 진짜 로그인 토큰이 필요합니다.
 * · Google 로그인 버튼은 필요할 때만 Firebase Auth SDK(firebase-auth 10.x)를 동적 로드해서 팝업(막히면 리다이렉트)으로 처리합니다.
 * · 로그인 상태는 localStorage(p3d.auth.v1)에 보관하고, 토큰이 만료되면 refreshToken(securetoken)으로 자동 갱신합니다.
 * · 실패해도 앱이 죽지 않습니다(모든 함수가 안전하게 에러 코드를 던지거나 null 반환).
 */

export const FB_CONFIG = {
  apiKey: 'AIzaSyC9HzfiqS21HlJfK31lkr7YpIV4HLUTMqQ',
  authDomain: 'playon-academy.firebaseapp.com',
  projectId: 'playon-academy',
  storageBucket: 'playon-academy.firebasestorage.app',
  messagingSenderId: '380699138761',
  appId: '1:380699138761:web:09850d04335521b1648b18',
};

const IDT = 'https://identitytoolkit.googleapis.com/v1/accounts';
const SECURE_TOKEN = 'https://securetoken.googleapis.com/v1/token';
const STORE_KEY = 'p3d.auth.v1';
const REDIRECT_KEY = 'p3d.auth.google.redirect';
const SDK_VERSION = '10.12.2';
const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

const listeners = new Set();
let state = loadState();
let googleSdk = null; // { app, auth, mods }
let googleSdkPromise = null;
let authInitPromise = null;

export class AuthError extends Error {
  constructor(code, message) {
    super(message || code);
    this.name = 'AuthError';
    this.code = code || 'auth-failed';
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    if (!v || !v.uid || !v.idToken) return null;
    return v;
  } catch (_) {
    return null;
  }
}

function saveState(next) {
  state = next || null;
  try {
    if (state) localStorage.setItem(STORE_KEY, JSON.stringify(state));
    else localStorage.removeItem(STORE_KEY);
  } catch (_) {}
  listeners.forEach((fn) => { try { fn(getAuthUser()); } catch (_) {} });
}

/** 화면·다른 모듈이 쓰는 안전한 공개 정보(토큰 제외) */
export function getAuthUser() {
  if (!state) return null;
  return {
    uid: state.uid,
    email: state.email || '',
    displayName: state.displayName || '',
    photoURL: state.photoURL || '',
  };
}

export function isLoggedIn() { return !!state; }

export function subscribeAuth(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  const u = getAuthUser();
  listeners.forEach((fn) => { try { fn(u); } catch (_) {} });
}

function defaultNameFromEmail(email) {
  const s = String(email || '').split('@')[0] || '';
  return s.replace(/[._-]+/g, ' ').trim().slice(0, 20) || 'Player';
}

function codeOfMessage(msg) {
  const m = String(msg || '').split(':')[0].trim();
  return m || 'auth-failed';
}

async function idt(path, body) {
  let res;
  try {
    res = await fetch(`${IDT}:${path}?key=${FB_CONFIG.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (_) {
    throw new AuthError('network');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = codeOfMessage(json && json.error && json.error.message);
    throw new AuthError(code === 'INVALID_PASSWORD' || code === 'EMAIL_NOT_FOUND' ? 'INVALID_LOGIN_CREDENTIALS' : code);
  }
  return json;
}

function adoptTokenResponse(json, extra = {}) {
  const uid = json.localId || json.user_id || (extra && extra.uid) || (state && state.uid) || '';
  const expiresIn = Number(json.expiresIn || json.expires_in || 3600) || 3600;
  if (!uid || !json.idToken && !json.id_token) throw new AuthError('auth-failed');
  const idToken = json.idToken || json.id_token;
  const refreshToken = json.refreshToken || json.refresh_token || (extra && extra.refreshToken) || (state && state.refreshToken) || '';
  const displayName = (extra && extra.displayName) || json.displayName || (state && state.displayName) || defaultNameFromEmail(json.email || (state && state.email));
  const next = {
    uid,
    email: json.email || (state && state.email) || (extra && extra.email) || '',
    displayName,
    photoURL: (extra && extra.photoURL) || json.photoUrl || (state && state.photoURL) || '',
    idToken,
    refreshToken,
    expiresAt: Date.now() + expiresIn * 1000,
  };
  saveState(next);
  return next;
}

// ---------------- 이메일 / 비밀번호 ----------------
export async function signUpEmail(email, password, displayName) {
  const mail = String(email || '').trim().toLowerCase();
  const pw = String(password || '');
  const name = String(displayName || '').trim().slice(0, 24) || defaultNameFromEmail(mail);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw new AuthError('INVALID_EMAIL');
  if (pw.length < 6) throw new AuthError('WEAK_PASSWORD');
  const json = await idt('signUp', { email: mail, password: pw, returnSecureToken: true });
  // 표시 이름을 Firebase 프로필에도 저장(기기·앱 간 동일)
  try {
    await idt('update', { idToken: json.idToken, displayName: name, returnSecureToken: false });
  } catch (_) {}
  return adoptTokenResponse(json, { displayName: name, email: mail, uid: json.localId });
}

export async function signInEmail(email, password) {
  const mail = String(email || '').trim().toLowerCase();
  const pw = String(password || '');
  if (!mail || !pw) throw new AuthError('MISSING_PASSWORD');
  const json = await idt('signInWithPassword', { email: mail, password: pw, returnSecureToken: true });
  return adoptTokenResponse(json, { email: mail, uid: json.localId });
}

/** 만료된 토큰을 refreshToken 으로 조용히 갱신 */
export async function refreshSession() {
  if (!state || !state.refreshToken) return null;
  let res;
  try {
    res = await fetch(`${SECURE_TOKEN}?key=${FB_CONFIG.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: state.refreshToken }),
    });
  } catch (_) {
    throw new AuthError('network');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    // refreshToken 까지 만료 → 로그아웃 처리
    saveState(null);
    throw new AuthError('auth-required');
  }
  return adoptTokenResponse(json, { email: state.email, displayName: state.displayName, photoURL: state.photoURL, uid: json.user_id });
}

/** 쓰기 직전에 유효한 idToken 확보(없으면 '' 반환) */
export async function ensureFreshToken() {
  if (!state) return '';
  if (state.expiresAt && state.expiresAt - 60000 > Date.now()) return state.idToken;
  try {
    const next = await refreshSession();
    return next ? next.idToken : '';
  } catch (_) {
    return '';
  }
}

export async function authHeaders() {
  const token = await ensureFreshToken();
  if (!token) throw new AuthError('auth-requires-login');
  return { Authorization: `Bearer ${token}` };
}

export async function signOutAuth() {
  try {
    if (googleSdk && googleSdk.auth && googleSdk.auth.currentUser) {
      await googleSdk.mods.signOut(googleSdk.auth);
    }
  } catch (_) {}
  saveState(null);
}

// ---------------- Google 로그인 (Firebase Auth SDK 동적 로드) ----------------
async function loadGoogleSdk() {
  if (googleSdk) return googleSdk;
  if (!googleSdkPromise) {
    googleSdkPromise = (async () => {
      const [appMod, authMod] = await Promise.all([
        import(`${SDK_BASE}/firebase-app.js`),
        import(`${SDK_BASE}/firebase-auth.js`),
      ]);
      const app = appMod.getApps && appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(FB_CONFIG);
      const auth = authMod.getAuth(app);
      googleSdk = { app, auth, mods: authMod };
      return googleSdk;
    })().catch((e) => {
      googleSdkPromise = null;
      throw e;
    });
  }
  return googleSdkPromise;
}

/** 로그인 패널이 열릴 때 미리 불러 두어 팝업 차단을 줄입니다 */
export function preloadGoogleSdk() {
  return loadGoogleSdk().catch(() => null);
}

async function adoptFirebaseUser(fbUser) {
  if (!fbUser) throw new AuthError('auth-failed');
  const idToken = await fbUser.getIdToken();
  const displayName = fbUser.displayName || defaultNameFromEmail(fbUser.email);
  const next = {
    uid: fbUser.uid,
    email: fbUser.email || '',
    displayName,
    photoURL: fbUser.photoURL || '',
    idToken,
    refreshToken: fbUser.refreshToken || '',
    expiresAt: Date.now() + 55 * 60 * 1000,
  };
  saveState(next);
  return next;
}

export async function signInGoogle() {
  let sdk;
  try {
    sdk = await loadGoogleSdk();
  } catch (_) {
    throw new AuthError('google-unavailable');
  }
  const { auth, mods } = sdk;
  const provider = new mods.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await mods.signInWithPopup(auth, provider);
    return adoptFirebaseUser(cred.user);
  } catch (e) {
    const code = (e && e.code) || '';
    // 팝업이 막히거나 지원되지 않는 환경 → 같은 탭 리다이렉트로 이어서 로그인
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment' || code === 'auth/cancelled-popup-request') {
      try {
        sessionStorage.setItem(REDIRECT_KEY, '1');
      } catch (_) {}
      try {
        await mods.signInWithRedirect(auth, provider);
        return { redirecting: true };
      } catch (e2) {
        throw new AuthError((e2 && e2.code) || 'google-failed');
      }
    }
    throw new AuthError(code.replace(/^auth\//, '') || 'google-failed');
  }
}

/** Google 리다이렉트로 돌아온 경우 결과를 받아 우리 세션으로 저장 */
export async function handleGoogleRedirect() {
  let pending = false;
  try { pending = sessionStorage.getItem(REDIRECT_KEY) === '1'; } catch (_) {}
  if (!pending) return false;
  try { sessionStorage.removeItem(REDIRECT_KEY); } catch (_) {}
  try {
    const { auth, mods } = await loadGoogleSdk();
    const res = await mods.getRedirectResult(auth);
    if (res && res.user) {
      await adoptFirebaseUser(res.user);
      return true;
    }
  } catch (_) {}
  return false;
}

export function initAuth() {
  if (!authInitPromise) {
    authInitPromise = handleGoogleRedirect().catch(() => false);
  }
  return authInitPromise;
}

// ---------------- 사용자에게 보여 줄 친절한 오류 문구 ----------------
const ERROR_TEXT = {
  INVALID_LOGIN_CREDENTIALS: '이메일 또는 비밀번호가 올바르지 않아요. 다시 확인해 주세요.',
  EMAIL_EXISTS: '이미 가입된 이메일이에요. 로그인 탭에서 로그인해 주세요.',
  INVALID_EMAIL: '이메일 주소 형식을 확인해 주세요. (예: name@example.com)',
  WEAK_PASSWORD: '비밀번호는 6자 이상으로 만들어 주세요.',
  MISSING_PASSWORD: '이메일과 비밀번호를 모두 입력해 주세요.',
  MISSING_EMAIL: '이메일을 입력해 주세요.',
  TOO_MANY_ATTEMPTS_TRY_LATER: '시도가 많았어요. 잠시 후 다시 시도해 주세요.',
  OPERATION_NOT_ALLOWED: '이 로그인 방법을 지금은 사용할 수 없어요. Google 로그인을 이용해 주세요.',
  PASSWORD_LOGIN_DISABLED: '이메일 로그인이 잠시 꺼져 있어요. Google 로그인을 이용해 주세요.',
  popup_closed_by_user: 'Google 로그인 창을 닫았어요. 다시 시도해 주세요.',
  popup_closed: 'Google 로그인 창을 닫았어요. 다시 시도해 주세요.',
  'google-unavailable': 'Google 로그인을 불러오지 못했어요. 잠시 후 다시 시도하거나 이메일로 로그인해 주세요.',
  'google-failed': 'Google 로그인에 실패했어요. 다시 시도해 주세요.',
  'unauthorized-domain': '이 주소에서는 Google 로그인을 쓸 수 없어요. 이메일로 로그인해 주세요.',
  network: '인터넷 연결을 확인한 뒤 다시 시도해 주세요.',
  'auth-required': '로그인이 필요해요. 다시 로그인해 주세요.',
  'auth-requires-login': '로그인이 필요해요. 다시 로그인해 주세요.',
  'auth-failed': '로그인에 실패했어요. 다시 시도해 주세요.',
};

export function authErrorMessage(err) {
  const code = typeof err === 'string' ? err : (err && err.code) || '';
  if (ERROR_TEXT[code]) return ERROR_TEXT[code];
  // auth/popup-... 처럼 접두사가 남은 경우
  const bare = String(code).replace(/^auth\//, '');
  return ERROR_TEXT[bare] || ERROR_TEXT['auth-failed'];
}
